import { PUBLIC_ORIGIN, type PublicPage } from './metadata';

const id = import.meta.env.VITE_GA_MEASUREMENT_ID ?? 'G-R7C8CHD45C';
const disabled = `ga-disable-${id}` as const;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

let initialized = false;
let paused = false;
let lastUrl = '';

function externalReferrer(): string {
  if (!document.referrer) return '';
  try {
    const url = new URL(document.referrer);
    if (url.origin === location.origin || url.origin === 'https://2lab.ai') return '';
    return /^https?:$/.test(url.protocol) ? url.origin : '';
  } catch {
    return '';
  }
}

function noindex(): boolean {
  const directives = document.head.querySelectorAll<HTMLMetaElement>('meta[name="robots" i], meta[name="googlebot" i]');
  return Array.from(directives).some((meta) => /\b(noindex|none)\b/i.test(meta.content));
}

/** Only the registered page's canonical URL and title may reach GA, even during SPA navigation. */
export function trackDocsPage(page: PublicPage | null): void {
  if (
    !page ||
    !/^G-[A-Z0-9]+$/.test(id) ||
    location.origin !== PUBLIC_ORIGIN ||
    PUBLIC_ORIGIN + location.pathname !== page.url ||
    document.head.querySelector('link[rel="canonical"]')?.getAttribute('href') !== page.url ||
    noindex()
  ) {
    lastUrl = '';
    if (initialized && !window[disabled]) {
      paused = true;
      window[disabled] = true;
    }
    return;
  }
  // Honor existing opt-outs. Theme and sound controls also call the router.
  if ((window[disabled] && !paused) || page.url === lastUrl) return;
  paused = false;
  window[disabled] = false;
  lastUrl = page.url;
  const fields = {
    page_location: page.url,
    page_title: page.title,
    page_referrer: initialized ? '' : externalReferrer(),
  };
  window.dataLayer ??= [];
  window.gtag ??= function gtag() {
    // biome-ignore lint/complexity/noArguments: Google tag commands require an Arguments object.
    window.dataLayer?.push(arguments);
  };
  if (!initialized) window.gtag('js', new Date());
  window.gtag('set', fields);
  if (!initialized) {
    initialized = true;
    window.gtag('config', id, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    const loader = document.createElement('script');
    loader.async = true;
    loader.referrerPolicy = 'no-referrer';
    loader.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    loader.dataset.ga4 = 'loader';
    document.head.append(loader);
  }
  window.gtag('event', 'page_view', { ...fields, send_to: id });
}
