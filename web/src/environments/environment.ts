/** Default build (GitHub Pages demo): everything runs in the browser on seeded mock data. */
export const environment = {
  production: true,
  /** 'mock' = in-browser data layer persisted to localStorage; 'http' = real Express API. */
  dataSource: 'mock' as 'mock' | 'http',
  apiUrl: '',
};
