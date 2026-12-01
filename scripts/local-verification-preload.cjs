// Used only by start-local-verification.mjs; never loaded by production.
const localHosts = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);
const originalFetch = globalThis.fetch;
globalThis.fetch = function offlineFetch(input, init) {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
  if (!localHosts.has(url.hostname)) return Promise.reject(new Error('Local verification blocks outbound HTTP'));
  return originalFetch(input, init);
};
