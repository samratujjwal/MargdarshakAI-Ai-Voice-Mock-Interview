const TIMEOUT_MS = 10000;
const MESSAGE = 'Server could not be reached. Check that the server is running, then press Retry.';
export async function apiFetch(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const isGet = method === 'GET';
  const canRetryPost = method === 'POST' && Boolean(options.idempotencyKey);
  const maxAttempts = isGet || canRetryPost ? 2 : 1;
  let lastError = null;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const requestOptions = { ...options };
      delete requestOptions.idempotencyKey;
      requestOptions.signal = controller.signal;
      const response = await fetch(url, requestOptions);
      clearTimeout(timer);
      return response;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
    }
  }
  const error = new Error(MESSAGE);
  error.cause = lastError;
  throw error;
}
