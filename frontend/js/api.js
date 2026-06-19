const api = {
  async request(path, options = {}) {
    const response = await fetch(path, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });

    if (response.status === 401 && !location.pathname.endsWith('/index.html') && location.pathname !== '/') {
      location.href = '/index.html';
      return null;
    }

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await response.json() : await response.text();

    if (!response.ok) {
      throw new Error(data.message || 'Request failed');
    }

    return data;
  },

  get(path) {
    return this.request(path);
  },

  post(path, body) {
    return this.request(path, { method: 'POST', body: JSON.stringify(body) });
  },

  put(path, body) {
    return this.request(path, { method: 'PUT', body: JSON.stringify(body) });
  },

  delete(path) {
    return this.request(path, { method: 'DELETE' });
  }
};

function money(value) {
  return Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-IN');
}

async function requireSession() {
  await api.get('/api/auth/me');
}

async function logout() {
  await api.post('/api/auth/logout', {});
  location.href = '/index.html';
}

document.addEventListener('click', (event) => {
  if (event.target.matches('[data-logout]')) {
    logout();
  }
});
