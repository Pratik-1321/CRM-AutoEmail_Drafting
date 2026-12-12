const BASE_URL = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),

  // Contacts
  listContacts: ({ search = '', stage = '' } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (stage && stage !== 'All') params.set('stage', stage);
    const qs = params.toString();
    return request(`/contacts${qs ? `?${qs}` : ''}`);
  },
  createContact: (payload) =>
    request('/contacts', { method: 'POST', body: JSON.stringify(payload) }),
  updateContact: (id, payload) =>
    request(`/contacts/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteContact: (id) => request(`/contacts/${id}`, { method: 'DELETE' }),

  // Templates
  listTemplates: () => request('/templates'),
  createTemplate: (payload) =>
    request('/templates', { method: 'POST', body: JSON.stringify(payload) }),
  updateTemplate: (id, payload) =>
    request(`/templates/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteTemplate: (id) => request(`/templates/${id}`, { method: 'DELETE' }),

  // Drafts
  listDrafts: ({ status = '', contactId = '', search = '' } = {}) => {
    const params = new URLSearchParams();
    if (status && status !== 'All') params.set('status', status);
    if (contactId) params.set('contactId', contactId);
    if (search) params.set('search', search);
    const qs = params.toString();
    return request(`/drafts${qs ? `?${qs}` : ''}`);
  },
  previewDraft: (payload) =>
    request('/drafts/preview', { method: 'POST', body: JSON.stringify(payload) }),
  generateDraft: (payload) =>
    request('/drafts/generate', { method: 'POST', body: JSON.stringify(payload) }),
  bulkGenerateDrafts: (payload) =>
    request('/drafts/bulk-generate', { method: 'POST', body: JSON.stringify(payload) }),
  createDraft: (payload) =>
    request('/drafts', { method: 'POST', body: JSON.stringify(payload) }),
  updateDraft: (id, payload) =>
    request(`/drafts/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  sendDraft: (id, payload = {}) =>
    request(`/drafts/${id}/send`, { method: 'POST', body: JSON.stringify(payload) }),
  sendDraftNow: (payload) =>
    request('/drafts/send-now', { method: 'POST', body: JSON.stringify(payload) }),
  deleteDraft: (id) => request(`/drafts/${id}`, { method: 'DELETE' }),
  getEmlDownloadUrl: (id) => `${BASE_URL}/drafts/${id}/eml`,

  // Settings
  updateSettings: (payload) =>
    request('/settings', { method: 'PATCH', body: JSON.stringify(payload) }),
};
