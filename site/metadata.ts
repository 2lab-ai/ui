/** Both direct visits and client-side navigation identify the public, proxied URL. */
export function describePage(path: string, description: string): void {
  const url = `https://www.2lab.ai/ui${path === '/' ? '' : path}`;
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
      name: document.title,
      headline: type === 'TechArticle' ? document.title : undefined,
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
  head.querySelector('meta[property="og:title"]')!.setAttribute('content', document.title);
  head.querySelector('meta[property="og:description"]')!.setAttribute('content', description);
  head.querySelector('meta[property="og:url"]')!.setAttribute('content', description ? url : '');
  head
    .querySelector('meta[property="og:type"]')!
    .setAttribute('content', type === 'TechArticle' ? 'article' : 'website');
}
