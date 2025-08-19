// src/utils/apiCall.js (refined)
export default async function apiCall(endpoint, options = {}) {
  const baseUrl = process.env.REACT_APP_API_BASE || 'https://25770bzk-5006.inc1.devtunnels.ms/api/employee-timesheet';
 
  const url = endpoint.startsWith('http') ? endpoint : `${baseUrl}${endpoint}`;

  const token = sessionStorage.getItem('token') || localStorage.getItem('token') || null;

  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const fetchOptions = {
    method: options.method || 'GET',
    headers,
  };

  console.log("Mail body:", options.body)
  // Only stringify plain objects; allow strings/FormData to pass through
  if (options.body !== undefined) {
    fetchOptions.body =
      typeof options.body === 'string' || options.body instanceof FormData
        ? options.body
        : JSON.stringify(options.body);
    // If using FormData, the browser will set the boundary; remove JSON header
    if (options.body instanceof FormData) {
      delete fetchOptions.headers['Content-Type'];
    }
  }

  const res = await fetch(url, fetchOptions);

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const err = await res.json();
      detail = err.error || err.message || detail;
    } catch {}
    throw new Error(`${res.status}: ${detail}`);
  }

  if (res.status === 204) return null;

  try {
    return await res.json();
  } catch {
    return null;
  }
}
