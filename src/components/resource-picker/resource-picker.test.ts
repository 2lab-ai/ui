import { afterEach, describe, expect, it, vi } from 'vitest';
import { soundSpy } from '../../sound/fixtures';
import './resource-picker';
import type { ResourcePickerData, UiResourcePicker } from './resource-picker';

const DATA: ResourcePickerData = {
  label: 'Destination',
  value: 'all',
  options: [
    { value: 'all', label: 'Shared', group: 'Pools', detail: 'Everyone can use this pool' },
    { value: 'mina', label: 'Mina', group: 'People', detail: 'mina@example.com' },
    { value: 'qa', label: 'QA', group: 'Pools', disabled: true },
    { value: 'jo', label: 'Jo', group: 'People' },
  ],
};

function mount(data = DATA, lang = 'en'): UiResourcePicker {
  const el = document.createElement('ui-resource-picker');
  el.lang = lang;
  el.data = data;
  document.body.append(el);
  el.renderNow();
  return el;
}

const radios = (el: UiResourcePicker) =>
  Array.from(el.shadowRoot!.querySelectorAll<HTMLInputElement>('input[type=radio]'));
const search = (el: UiResourcePicker) => el.shadowRoot!.querySelector<HTMLInputElement>('input[type=search]')!;
const checked = (el: UiResourcePicker) =>
  radios(el)
    .filter((r) => r.checked)
    .map((r) => r.value);
const key = (node: HTMLElement, key: string) =>
  node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

function filter(el: UiResourcePicker, text: string) {
  const field = search(el);
  field.value = text;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  el.renderNow();
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('<ui-resource-picker>', () => {
  it.each([true, false])('moves focus when an update disables the focused choice (searchable=%s)', (searchable) => {
    const el = mount({ ...DATA, searchable });
    const change = vi.fn();
    el.addEventListener('ui-change', change);
    radios(el)[0].focus();
    el.data = {
      ...DATA,
      searchable,
      options: DATA.options.map((o) => ({ ...o, disabled: o.disabled || o.value === 'all' })),
    };
    el.renderNow();
    expect(el.shadowRoot!.activeElement).toBe(searchable ? search(el) : radios(el)[2]);
    expect(checked(el)).toEqual(['all']);
    expect(change).not.toHaveBeenCalled();
  });

  it('keeps opaque values distinct through HTML parsing, selection and reordered options', () => {
    const keys = ['a\rb', 'a\nb', 'a\r\nb', 'a\0b', 'a\ufffdb', 'a\\rb', 'normal'];
    const options = keys.map((value, i) => ({ value, label: `Choice ${i}` }));
    const el = mount({ label: 'Destination', options });
    const changes: string[] = [];
    el.addEventListener('ui-change', (e) => changes.push((e as CustomEvent).detail.value));
    expect(radios(el).map((r) => r.value)).toEqual(keys);
    for (const [i, value] of keys.entries()) {
      radios(el)[i].click();
      el.renderNow();
      expect(checked(el)).toEqual([value]);
    }
    expect(changes).toEqual(keys);
    radios(el)[0].focus();
    el.data = { ...el.data!, options: [...options].reverse() };
    el.renderNow();
    expect(el.shadowRoot!.activeElement).toBe(radios(el)[keys.length - 1]);
  });

  it('keeps named groups in first-seen order, a single checked value and one enabled tab stop', () => {
    const el = mount();
    const root = el.shadowRoot!;
    expect(root.querySelector('[role=radiogroup]')?.getAttribute('aria-labelledby')).toBeTruthy();
    expect(root.querySelectorAll('[role=group]')).toHaveLength(2);
    expect(radios(el).map((r) => r.value)).toEqual(['all', 'qa', 'mina', 'jo']);
    expect(radios(el).map((r) => r.tabIndex)).toEqual([0, -1, -1, -1]);
    expect(radios(el)[1].disabled).toBe(true);
    expect(checked(el)).toEqual(['all']);
    expect(radios(el)[2].labels?.[0]?.textContent).toContain('Mina');
    expect(root.getElementById(radios(el)[2].getAttribute('aria-describedby')!)?.textContent).toBe('mina@example.com');
  });

  it('escapes every data field and keeps opaque values intact', () => {
    const text = '"><img src=x onerror="bad()">&';
    const el = mount({
      label: text,
      placeholder: text,
      value: text,
      options: [{ value: text, label: text, detail: text, group: text }],
    });
    const root = el.shadowRoot!;
    expect(root.querySelector('img, [onerror]')).toBeNull();
    expect(search(el).placeholder).toBe(text);
    expect(root.querySelector('[part=root]')!.textContent!.split(text)).toHaveLength(5);
    expect(checked(el)).toEqual([text]);
  });

  it('filters label, detail and group locally while preserving the field, caret and choice', () => {
    const el = mount();
    const change = vi.fn();
    el.addEventListener('ui-change', change);
    const field = search(el);
    field.focus();
    filter(el, '  PEOPLE ');
    expect(radios(el).map((r) => r.value)).toEqual(['mina', 'jo']);
    expect(checked(el)).toEqual([]);
    expect(radios(el).map((r) => r.tabIndex)).toEqual([0, -1]);
    filter(el, 'EXAMPLE');
    expect(radios(el).map((r) => r.value)).toEqual(['mina']);
    field.setSelectionRange(2, 3);
    el.data = { ...DATA };
    el.renderNow();
    expect(search(el)).toBe(field);
    expect(el.shadowRoot!.activeElement).toBe(field);
    expect([field.value, field.selectionStart, field.selectionEnd]).toEqual(['EXAMPLE', 2, 3]);
    filter(el, 'Jo');
    expect(radios(el).map((r) => r.value)).toEqual(['jo']);
    key(field, 'ArrowDown');
    expect(el.shadowRoot!.activeElement).toBe(field);
    filter(el, 'missing');
    expect(radios(el)).toHaveLength(0);
    expect(el.shadowRoot!.querySelector('[role=status]')?.textContent).toMatch(/no match/i);
    filter(el, '');
    expect(checked(el)).toEqual(['all']);
    expect(change).not.toHaveBeenCalled();
  });

  it('emits a single cancelable change from a real choice and leaves data supplied by the host intact', () => {
    const el = mount();
    const changes: CustomEvent[] = [];
    el.addEventListener('ui-change', (e) => changes.push(e as CustomEvent));
    radios(el)[1].click();
    radios(el)[0].click();
    radios(el)[2].click();
    el.renderNow();
    radios(el)[2].click();
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ detail: { value: 'mina' }, bubbles: true, composed: true, cancelable: true });
    expect(changes[0].detail).toEqual({ value: 'mina' });
    expect(checked(el)).toEqual(['mina']);
    expect(el.value).toBe('mina');
    expect(DATA.value).toBe('all');
    el.data = DATA;
    el.renderNow();
    expect(checked(el)).toEqual(['all']);
  });

  it('restores native checked state on veto and lets a synchronous host selection win', () => {
    const el = mount();
    el.addEventListener('ui-change', (e) => e.preventDefault(), { once: true });
    radios(el)[2].click();
    el.renderNow();
    expect(checked(el)).toEqual(['all']);
    expect(el.value).toBe('all');
    el.addEventListener('ui-change', () => {
      el.data = { ...DATA, value: 'jo' };
    });
    radios(el)[2].click();
    el.renderNow();
    expect(checked(el)).toEqual(['jo']);
  });

  it('skips disabled rows across groups, wraps, and allows Space to choose after a veto', () => {
    const el = mount();
    const values: string[] = [];
    el.addEventListener('ui-change', (e) => values.push((e as CustomEvent).detail.value));
    const press = (i: number, k: string) => {
      key(radios(el)[i], k);
      el.renderNow();
    };
    radios(el)[0].focus();
    press(0, 'ArrowDown');
    expect(el.shadowRoot!.activeElement).toBe(radios(el)[2]);
    expect(checked(el)).toEqual(['mina']);
    press(2, 'ArrowLeft');
    press(0, 'ArrowUp');
    press(3, 'ArrowRight');
    el.addEventListener('ui-change', (e) => e.preventDefault(), { once: true });
    press(0, 'ArrowDown');
    expect(checked(el)).toEqual(['all']);
    expect(el.shadowRoot!.activeElement).toBe(radios(el)[2]);
    press(2, ' ');
    expect(checked(el)).toEqual(['mina']);
    expect(values).toEqual(['mina', 'all', 'jo', 'all', 'mina', 'mina']);
  });

  it('limits movement to matches and keeps the selected match when the filter is cleared', () => {
    const el = mount();
    filter(el, 'people');
    key(radios(el)[0], ' ');
    el.renderNow();
    key(radios(el)[0], 'ArrowUp');
    el.renderNow();
    expect(checked(el)).toEqual(['jo']);
    filter(el, '');
    expect(checked(el)).toEqual(['jo']);
  });

  it('uses Korean search and status text and removes the filter for short lists', () => {
    const el = mount({ label: '담당자', options: [{ value: 'j', label: '지민' }] }, 'ko');
    expect(search(el).placeholder).toContain('검색');
    filter(el, '없음');
    expect(el.shadowRoot!.querySelector('[role=status]')?.textContent).toContain('없');
    el.data = { ...el.data!, searchable: false };
    el.renderNow();
    expect(search(el)).toBeNull();
    expect(radios(el)).toHaveLength(1);
    expect(checked(el)).toEqual([]);
    el.data = { label: '담당자', options: [] };
    el.renderNow();
    expect(el.shadowRoot!.querySelector('[role=status]')?.textContent).toContain('없');
  });

  it('drops duplicate or malformed choices and skips a disabled current choice when tabbing in', () => {
    const el = mount({
      label: 'Role',
      value: 'a',
      options: [
        { value: 'a', label: 'Reader', disabled: true },
        { value: 'a', label: 'Duplicate' },
        null as never,
        { label: 'Missing value' } as never,
        { value: '', label: 'Unassigned' },
      ],
    });
    expect(radios(el).map((r) => r.tabIndex)).toEqual([-1, 0]);
    expect(checked(el)).toEqual(['a']);
    key(radios(el)[1], ' ');
    el.renderNow();
    expect(checked(el)).toEqual(['']);
  });

  it('plays select once for an accepted choice, silently handles search, vetoes, repeats and app updates', async () => {
    const spy = soundSpy();
    try {
      const el = mount();
      filter(el, 'People');
      el.addEventListener('ui-change', (e) => e.preventDefault(), { once: true });
      radios(el)[0].click();
      el.renderNow();
      filter(el, '');
      radios(el)[0].click();
      el.data = { ...DATA };
      el.renderNow();
      await spy.settle();
      expect(spy.calls).toEqual([]);
      key(radios(el)[0], 'ArrowDown');
      await spy.settle();
      expect(spy.calls).toEqual([['select', { direction: 'forward', input: 'keyboard' }]]);
    } finally {
      spy.restore();
    }
  });
});
