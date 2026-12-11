const API_BASE = '/api';

export function getStoredToken() {
  return localStorage.getItem('syncsphere_token');
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('syncsphere_token', token);
  } else {
    localStorage.removeItem('syncsphere_token');
  }
}

async function apiRequest(endpoint, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.headers || {}),
  };

  // Only set application/json if not uploading FormData
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const errorMsg = data.message || data.error || `HTTP error ${res.status}`;
    const error = new Error(errorMsg);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  auth: {
    login: (credentials) =>
      apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    register: (userData) =>
      apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
    getMe: () => apiRequest('/auth/me'),
  },
  documents: {
    list: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return apiRequest(`/documents${query ? `?${query}` : ''}`);
    },
    create: (docData) =>
      apiRequest('/documents', { method: 'POST', body: JSON.stringify(docData) }),
    getById: (id) => apiRequest(`/documents/${id}`),
    update: (id, updates) =>
      apiRequest(`/documents/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }),
    delete: (id) => apiRequest(`/documents/${id}`, { method: 'DELETE' }),
    updatePermissions: (id, permData) =>
      apiRequest(`/documents/${id}/permissions`, {
        method: 'PATCH',
        body: JSON.stringify(permData),
      }),
    restore: (id, version) =>
      apiRequest(`/documents/${id}/restore`, {
        method: 'POST',
        body: JSON.stringify({ version }),
      }),
    getExportUrl: (id, format = 'markdown') =>
      `${API_BASE}/documents/${id}/export?format=${format}`,
  },
  snapshots: {
    list: (docId) => apiRequest(`/documents/${docId}/snapshots`),
    create: (docId, label) =>
      apiRequest(`/documents/${docId}/snapshots`, {
        method: 'POST',
        body: JSON.stringify({ label }),
      }),
  },
  comments: {
    list: (docId) => apiRequest(`/documents/${docId}/comments`),
    create: (docId, commentData) =>
      apiRequest(`/documents/${docId}/comments`, {
        method: 'POST',
        body: JSON.stringify(commentData),
      }),
    reply: (docId, commentId, body) =>
      apiRequest(`/documents/${docId}/comments/${commentId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      }),
    toggleResolve: (docId, commentId) =>
      apiRequest(`/documents/${docId}/comments/${commentId}/resolve`, {
        method: 'PATCH',
      }),
    delete: (docId, commentId) =>
      apiRequest(`/documents/${docId}/comments/${commentId}`, {
        method: 'DELETE',
      }),
  },
  workspaces: {
    list: () => apiRequest('/workspaces'),
    create: (name) => apiRequest('/workspaces', { method: 'POST', body: JSON.stringify({ name }) }),
    addFolder: (id, folderName) =>
      apiRequest(`/workspaces/${id}/folders`, {
        method: 'POST',
        body: JSON.stringify({ folderName }),
      }),
  },
  upload: {
    file: (file) => {
      const formData = new FormData();
      formData.append('file', file);
      return apiRequest('/upload', { method: 'POST', body: formData });
    },
  },
};
