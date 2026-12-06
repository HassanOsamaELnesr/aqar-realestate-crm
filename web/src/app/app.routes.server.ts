import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Static output for GitHub Pages: the marketing page and the public listings portal are
 * prerendered (fast first paint, crawlable); the authenticated workspace renders in the browser.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'listings', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
