const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const config = {
    credentials: 'include',
    headers: {
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    ...options,
  };

  if (options.body !== undefined && typeof options.body !== 'string') {
    config.body = JSON.stringify(options.body);
  }

  let response;
  try {
    response = await fetch(url, config);
  } catch {
    throw new ApiError('Unable to reach the server. Please check your connection.', {
      status: 0,
      code: 'NETWORK_ERROR',
    });
  }

  if (response.status === 204) {
    return null;
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.success === false) {
    const message =
      payload?.error?.message || 'Something went wrong. Please try again.';
    const code = payload?.error?.code || 'REQUEST_FAILED';
    throw new ApiError(message, {
      status: response.status,
      code,
      details: payload?.error?.details,
    });
  }

  return payload;
}
