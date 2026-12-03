const TIMEOUT_MS = 10000;
const MESSAGE = 'Server could not be reached. Check that the server is running, then press Retry.';
export async function apiFetch(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const isGet = method === 'GET';
  const canRetryPost = method === 'POST' && Boolean(options.idempotencyKey);
  const maxAttempts = isGet || canRetryPost ? 2 : 1;
  const timeoutMs = options.timeoutMs || TIMEOUT_MS;
  let lastError = null;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const requestOptions = { ...options };
      delete requestOptions.idempotencyKey;
      delete requestOptions.timeoutMs;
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
