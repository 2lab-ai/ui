import type { ComponentDoc } from '../../docs/types';
import './resource-picker';
import type { ResourcePickerData } from './resource-picker';

function picker(data: ResourcePickerData, lang = 'en'): HTMLElement {
  const el = document.createElement('ui-resource-picker');
  el.lang = lang;
  el.data = data;
  return el;
}

export const doc: ComponentDoc = {
  slug: 'resource-picker',
  name: 'Resource Picker',
  tag: 'ui-resource-picker',
  group: 'Primitives',
  summary: 'Find one destination, person or role in a grouped list.',
  description:
    'Filter a radio group by name, details or group. A choice updates the picker locally. The host can review the pending value before saving it. Searching preserves the selection, even when it disappears from the results.',
  usedIn: 'Assignment dialogs, member selection and role settings.',
  reference: { name: 'WAI-ARIA APG Radio Group', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/radio/' },
  props: [
    {
      name: 'data.label',
      type: 'string',
      required: true,
      description: 'Visible title and accessible name of the group.',
    },
    {
      name: 'data.options',
      type: 'Array<{ value: string; label: string; detail?: string; group?: string; disabled?: boolean }>',
      required: true,
      description:
        'Use a unique key for each option. Only the first occurrence appears. Groups follow their first appearance. Use detail for context or the reason a choice is unavailable.',
    },
    {
      name: 'data.value',
      type: 'string',
      description: 'Current key. A missing or unknown value leaves every radio unchecked.',
    },
    {
      name: 'data.searchable',
      type: 'boolean',
      default: 'true',
      description: 'Show a local search field. Set to false for short lists.',
    },
    { name: 'data.placeholder', type: 'string', description: 'Hint in the search field. Defaults to Search or 검색.' },
    { name: 'value', type: 'string | undefined', description: 'Read-only property with the current key.' },
    {
      name: 'lang',
      type: "'en' | 'ko'",
      default: "'en'",
      description: 'Language of the search and result messages. Supply your own translated labels and details.',
    },
    { name: 'theme', type: "'light' | 'dark'", description: 'Pin a theme or inherit the page tokens.' },
  ],
  events: [
    {
      name: 'ui-change',
      detail: '{ value: string }',
      description:
        'A different enabled option was chosen. Call preventDefault() to keep the previous choice. The picker never submits a form or sends a request.',
    },
  ],
  keyboard: [
    ['Tab', 'Visit search when enabled, then the checked radio or the first enabled match.'],
    ['↑ / ↓', 'Choose the previous or next matching option, wrapping and skipping disabled rows.'],
    ['← / →', 'Move between options in reading order.'],
    ['Space', 'Choose the focused option.'],
  ],
  a11y: [
    'The title names one group of native radios. Each group heading names its section. Details are announced as descriptions.',
    'The whole row is a label. A focus ring surrounds the row, a dot marks the selection and a lock marks disabled choices.',
    'A live status announces result counts and empty states. Search keeps the same field and text selection.',
    'Sound (opt-in, @2lab.ai/ui/sound) plays select for a new, accepted choice.',
  ],
  usage: `<ui-resource-picker id="destination"></ui-resource-picker>
<script type="module">
  import '@2lab.ai/ui/resource-picker';
  const picker = document.getElementById('destination');
  picker.data = {
    label: 'Destination',
    value: 'shared',
    options: [
      { value: 'shared', label: 'Shared', group: 'Pools' },
      { value: 'mina', label: 'Mina', detail: 'mina@example.com', group: 'People' },
    ],
  };
  let pending = picker.value;
  picker.addEventListener('ui-change', (event) => {
    pending = event.detail.value;
  });
</script>`,
  demos: [
    {
      id: 'destination',
      title: 'Destination',
      description: 'Search for a team, a person or an email address. Clear the field to see the choice in context.',
      height: 492,
      create: () =>
        picker({
          label: 'Assign to',
          value: 'shared',
          placeholder: 'Search pools or people',
          options: [
            { value: 'shared', label: 'Shared', group: 'Pools', detail: 'Everyone on the team can use this capacity.' },
            { value: 'design', label: 'Design', group: 'Pools', detail: 'Reserved for design reviews.' },
            { value: 'mina', label: 'Mina Kim', group: 'People', detail: 'mina@example.com' },
            { value: 'luis', label: 'Luis Ramos', group: 'People', detail: 'luis@example.com' },
          ],
        }),
    },
    {
      id: 'roles',
      title: 'Roles',
      description: 'A short list with no search field. The disabled role explains who can grant it.',
      height: 330,
      create: () =>
        picker({
          label: 'Workspace role',
          searchable: false,
          value: 'reader',
          options: [
            { value: 'reader', label: 'Reader', detail: 'Can view shared work.' },
            { value: 'editor', label: 'Editor', detail: 'Can also edit and share projects.' },
            { value: 'owner', label: 'Owner', detail: 'Only an owner can transfer ownership.', disabled: true },
          ],
        }),
    },
    {
      id: 'ko',
      title: '한국어',
      description: '이름, 이메일 또는 팀으로 담당자를 찾으세요.',
      height: 420,
      create: () =>
        picker(
          {
            label: '담당자',
            placeholder: '이름, 이메일 또는 팀 검색',
            options: [
              { value: 'jimin', label: '김지민', group: '서비스 운영팀', detail: 'jimin.kim@example.com' },
              {
                value: 'seoyun',
                label: '한서윤',
                group: '서비스 운영팀',
                detail: 'seoyun.han+service-operations@example.com',
              },
              { value: 'minjun', label: '이민준', group: '플랫폼 개발팀', detail: 'minjun.lee@example.com' },
            ],
          },
          'ko',
        ),
    },
  ],
};
