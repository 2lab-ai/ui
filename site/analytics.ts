const DEFAULT_GA_MEASUREMENT_ID = 'G-R7C8CHD45C';

/** The public docs build may override this at compile time, while the checked-in default keeps local builds useful. */
export const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID ?? DEFAULT_GA_MEASUREMENT_ID;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const MARKER = '[data-ga4]';

function removeAnalytics(): void {
  document.head.querySelectorAll(MARKER).forEach((node) => node.remove());
}

function pageView(path: string): void {
  window.gtag?.('event', 'page_view', {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  });
}

/** Install the public-page GA4 snippet once and send SPA page views after the route is known to be indexable. */
export function setAnalyticsEnabled(publicPage: boolean, path: string): void {
  if (!publicPage || !GA_MEASUREMENT_ID) {
    removeAnalytics();
    return;
  }

  let gtag = window.gtag;
  if (!gtag) {
    window.dataLayer = window.dataLayer || [];
    gtag = (...args: unknown[]) => window.dataLayer?.push(args);
    window.gtag = gtag;
  }
  if (!document.head.querySelector('script[data-ga4="loader"]')) {
    const loader = document.createElement('script');
    loader.async = true;
    loader.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
    loader.dataset.ga4 = 'loader';

    const config = document.createElement('script');
    config.dataset.ga4 = 'config';
    config.textContent = `window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${GA_MEASUREMENT_ID}', { send_page_view: false });`;
    document.head.append(loader, config);
  }

  pageView(path);
}
