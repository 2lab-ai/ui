import { expect, it } from 'vitest';
import template from './index.html?raw';
import { describePage } from './metadata';

it('clears only the missing-page directive on return to a public guide', () => {
  const page = document.createElement('template');
  page.innerHTML = template;
  document.head.replaceChildren(
    ...page.content.querySelectorAll('title, meta, link[rel="canonical"], script[type="application/ld+json"]'),
  );
  document.head.insertAdjacentHTML('beforeend', '<meta name="robots" content="max-image-preview:large">');
  describePage('/docs/missing', '');
  expect(document.querySelector('meta[name="robots"][content="noindex"]')).not.toBeNull();
  expect(document.querySelector('link[rel="canonical"][href]')).toBeNull();

  document.title = 'Sound — 2lab/ui';
  const summary = 'Include the closing </script> tag.';
  describePage('/docs/sound', summary);
  expect(document.querySelectorAll('meta[name="robots"]')).toHaveLength(1);
  expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('max-image-preview:large');
  expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
    'https://www.2lab.ai/ui/docs/sound',
  );
  const schema = document.querySelector('script[type="application/ld+json"]')!.textContent!;
  expect(schema).not.toContain('</script>');
  expect(JSON.parse(schema).description).toBe(summary);
});
