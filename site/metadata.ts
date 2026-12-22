export const PUBLIC_ORIGIN = 'https://www.2lab.ai';
export type PublicPage = { url: string; title: string };

/** Both direct visits and client-side navigation identify the public, proxied URL. */
export function describePage(path: string, description: string, title: string): PublicPage | null {
  document.title = title;
  const url = `${PUBLIC_ORIGIN}/ui${path === '/' ? '' : path}`;
  const type = path === '/' ? 'WebPage' : path === '/components' ? 'CollectionPage' : 'TechArticle';
  const head = document.head;
  const canonical = head.querySelector('link[rel="canonical"]')!;
  const schema = head.querySelector('script[type="application/ld+json"]')!;
  head.querySelector('meta[data-missing-page]')?.remove();
  if (description) {
    canonical.setAttribute('href', url);
    const data = {
      '@context': 'https://schema.org',
      '@type': type,
      name: title,
      headline: type === 'TechArticle' ? title : undefined,
      url,
      description,
      inLanguage: 'en',
      about: { '@type': 'SoftwareSourceCode', name: '@2lab.ai/ui' },
    };
    schema.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
  } else {
    // Unknown URLs are HTTP 404 in production. Cover the dev server's SPA fallback too.
    canonical.removeAttribute('href');
    schema.textContent = '';
    head.insertAdjacentHTML('beforeend', '<meta name="robots" content="noindex" data-missing-page>');
  }
  head.querySelector('meta[name="description"]')!.setAttribute('content', description);
  head.querySelector('meta[property="og:title"]')!.setAttribute('content', title);
  head.querySelector('meta[property="og:description"]')!.setAttribute('content', description);
  head.querySelector('meta[property="og:url"]')!.setAttribute('content', description ? url : '');
  head
    .querySelector('meta[property="og:type"]')!
    .setAttribute('content', type === 'TechArticle' ? 'article' : 'website');
  return description ? { url, title } : null;
}
