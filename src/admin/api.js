// Admin API client. Every request sends the session cookie and the X-AHW header
// (the server's CSRF guard). Uploads report progress.

const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API}/api${path}`, {
    method,
    credentials: 'include',
    headers: { 'X-AHW': '1', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth')) window.dispatchEvent(new CustomEvent('ahw:signed-out'));
    throw new ApiError(data.error || `Request failed (${res.status}).`, res.status);
  }
  return data;
}

export function upload(file, forKey, onProgress = () => {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API}/api/admin/upload?for=${encodeURIComponent(forKey)}`);
    xhr.withCredentials = true;
    xhr.setRequestHeader('X-AHW', '1');
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* keep {} */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new ApiError(data.error || `Upload failed (${xhr.status}).`, xhr.status));
    };
    xhr.onerror = () => reject(new ApiError('The server could not be reached.', 0));
    const fd = new FormData();
    fd.append('file', file);
    xhr.send(fd);
  });
}

export const assetUrl = (src) => (!src ? '' : /^https?:/.test(src) ? src : src.startsWith('/uploads/') || src.startsWith('/api/') ? API + src : import.meta.env.BASE_URL + src);
export const siteUrl = (page = '') => `${import.meta.env.BASE_URL}${page}`;
