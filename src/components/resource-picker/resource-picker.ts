import { define, UiElement } from '../../core/element';
import { attrs, esc } from '../../core/html';
import { rovingIndex } from '../../core/roving';
import { icon } from '../../icons/icons';
import { styles } from './styles';

export interface ResourcePickerOption {
  /** An opaque key, unique across the whole picker. */
  value: string;
  label: string;
  detail?: string;
  group?: string;
  disabled?: boolean;
}

export interface ResourcePickerData {
  label: string;
  value?: string;
  /** Defaults to true. Turn off for small sets such as roles. */
  searchable?: boolean;
  placeholder?: string;
  options: ResourcePickerOption[];
}

export interface ResourcePickerChange {
  value: string;
}

const STRINGS = {
  en: {
    search: 'Search',
    empty: 'No options available.',
    none: 'No matches. Try another search.',
    count: (n: number) => (n === 1 ? '1 option' : `${n} options`),
  },
  ko: {
    search: '검색',
    empty: '선택할 항목이 없습니다.',
    none: '검색 결과가 없습니다. 다른 검색어를 입력하세요.',
    count: (n: number) => `${n}개`,
  },
};

/** Keep the first instance of each key and the order of groups, even as their first rows disappear. */
export function resourcePickerGroups(options: ResourcePickerOption[], query = ''): Map<string, ResourcePickerOption[]> {
  const groups = new Map<string, ResourcePickerOption[]>();
  const seen = new Set<string>();
  const term = query.trim().normalize().toLowerCase();
  for (const o of Array.isArray(options) ? options : []) {
    if (typeof o?.value !== 'string' || typeof o.label !== 'string' || seen.has(o.value)) continue;
    seen.add(o.value);
    const name = o.group || '';
    const rows = groups.get(name) ?? [];
    if (!groups.has(name)) groups.set(name, rows);
    if (!term || [name, o.label, o.detail].some((s) => s?.normalize().toLowerCase().includes(term))) rows.push(o);
  }
  for (const [name, rows] of groups) if (!rows.length) groups.delete(name);
  return groups;
}

/** A single, local choice. The host decides when to apply it. */
export class UiResourcePicker extends UiElement<ResourcePickerData> {
  static override styles = [styles];
  #visible: ResourcePickerOption[] = [];

  get value(): string | undefined {
    return this.data?.value;
  }

  constructor() {
    super();
    this.root.addEventListener('input', (e) => {
      const field = e.target as HTMLInputElement;
      if (field.type !== 'search') return;
      // Hold the list's resting height while filtering, so a centred dialog doesn't move under the cursor.
      const list = this.$('.rp-results');
      if (list && field.value.trim() && !this.content.style.getPropertyValue('--rp-height')) {
        this.content.style.setProperty('--rp-height', `${list.getBoundingClientRect().height}px`);
      }
      if (!field.value.trim()) this.content.style.removeProperty('--rp-height');
      if (list) list.scrollTop = 0;
      this.requestRender();
    });
    this.root.addEventListener('click', (e) => {
      const radio = e.target as HTMLInputElement;
      if (radio.type === 'radio') this.#choose(radio, e);
    });
    this.root.addEventListener('keydown', (e) => this.#onKey(e as KeyboardEvent));
  }

  protected override patchesInPlace(): boolean {
    return true;
  }

  protected override focusFallback(): HTMLElement | null {
    return this.$('input[type=search]') ?? this.$('input[tabindex="0"]');
  }

  protected render(): string {
    const d = this.data;
    if (!d) {
      this.#visible = [];
      return '';
    }
    const s = this.lang === 'ko' ? STRINGS.ko : STRINGS.en;
    const searchable = d.searchable !== false;
    const query = searchable ? (this.$<HTMLInputElement>('input[type=search]')?.value ?? '') : '';
    const groups = resourcePickerGroups(d.options, query);
    const options = Array.from(groups.values()).flat();
    this.#visible = options;
    const stop = options.find((o) => o.value === d.value && !o.disabled) ?? options.find((o) => !o.disabled);
    const search = searchable
      ? `<div class="rp-search">${icon('search')}<input${attrs({
          type: 'search',
          'data-key': 'search',
          placeholder: d.placeholder ?? s.search,
          'aria-label': this.lang === 'ko' ? `${d.label} ${s.search}` : `${s.search} ${d.label}`,
          'aria-controls': 'rp-list',
          autocomplete: 'off',
        })}></div>`
      : '';
    let i = 0;
    const body = Array.from(groups, ([name, rows]) => {
      const group = name ? `rp-g-${i}` : undefined;
      const heading = group ? `<div class="rp-heading" id="${group}">${esc(name)}</div>` : '';
      return `<div${attrs({ class: 'rp-group', role: group && 'group', 'aria-labelledby': group, 'data-mk': JSON.stringify(name) })}>${heading}${rows
        .map((o) => {
          const id = `rp-${i++}`;
          // HTML normalizes CR and CRLF to LF and replaces NUL. Keep keys lossless through parsing.
          const key = JSON.stringify(o.value);
          return `<label${attrs({ class: 'rp-row', 'data-mk': key })}>
          <input${attrs({
            type: 'radio',
            name: 'resource',
            'data-key': o.disabled ? undefined : key,
            checked: o.value === d.value,
            disabled: !!o.disabled,
            tabindex: o === stop ? 0 : -1,
            'aria-labelledby': id,
            'aria-describedby': o.detail ? `${id}-detail` : undefined,
          })}>
          <span class="rp-copy"><span id="${id}">${esc(o.label)}</span>${o.detail ? `<span class="rp-detail" id="${id}-detail">${esc(o.detail)}</span>` : ''}</span>
          ${o.disabled ? icon('lock', { size: 14 }) : ''}
        </label>`;
        })
        .join('')}</div>`;
    }).join('');
    const status = options.length ? s.count(options.length) : query.trim() ? s.none : s.empty;
    return `<div class="rp-title" id="rp-title">${esc(d.label)}</div>
      ${search}
      <div class="rp-results">
        <div id="rp-list" role="radiogroup" aria-labelledby="rp-title">${body}</div>
        <div role="status" class="rp-status ${options.length ? 'sr-only' : 'rp-empty'}">${esc(status)}</div>
      </div>`;
  }

  protected override updated(): void {
    // The browser owns a radio's checked property after its first click. Attribute patches alone won't reset it.
    for (const [i, radio] of this.#radios().entries()) {
      radio.value = this.#visible[i].value;
      radio.checked = radio.value === this.value;
    }
    if (!this.data || this.data.searchable === false) this.content.style.removeProperty('--rp-height');
  }

  #radios(): HTMLInputElement[] {
    return this.$$<HTMLInputElement>('input[type=radio]');
  }

  #choose(radio: HTMLInputElement, e: Event): void {
    const d = this.data;
    const value = radio.value;
    if (!d || radio.disabled || value === d.value) return;
    const radios = this.#radios();
    const from = radios.findIndex((r) => r.value === d.value);
    if (!this.emit<ResourcePickerChange>('ui-change', { value })) {
      e.preventDefault();
      this.requestRender();
      return;
    }
    if (this.data === d) this.data = { ...d, value };
    if (this.value === value) this.sound('select', { direction: radios.indexOf(radio) > from ? 'forward' : 'back' }, e);
  }

  #onKey(e: KeyboardEvent): void {
    const radio = e.target as HTMLInputElement;
    if (radio.type !== 'radio' || radio.disabled || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ') {
      e.preventDefault();
      this.#choose(radio, e);
      return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const rows = this.#radios();
    const rtl = getComputedStyle(this).direction === 'rtl';
    const next = e.key === 'ArrowDown' || e.key === (rtl ? 'ArrowLeft' : 'ArrowRight');
    const i = rovingIndex(
      rows.map((r) => r.disabled),
      rows.indexOf(radio),
      next ? 1 : -1,
    );
    if (i < 0) return;
    rows[i].focus();
    this.#choose(rows[i], e);
  }
}

define('ui-resource-picker', UiResourcePicker);

declare global {
  interface HTMLElementTagNameMap {
    'ui-resource-picker': UiResourcePicker;
  }
}
