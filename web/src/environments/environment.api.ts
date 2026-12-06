/** `ng build --configuration api` — talks to the Express API (see /api). */
export const environment = {
  production: true,
  dataSource: 'http' as 'mock' | 'http',
  apiUrl: (globalThis as { AQAR_API_URL?: string }).AQAR_API_URL ?? 'http://localhost:4000/api',
};
