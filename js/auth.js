// Auth module — email allowlist, no password
const ALLOWED_EMAILS = new Set([
  'scarranza@summit-mgmtx.com',
  'dalvarez@summit-mgmtx.com',
  'dposternak@summit-mgmtx.com',
  'pvalles@summit-mgmtx.com',
  'salvarez@summit-mgmtx.com',
]);

const STORAGE_KEY = 'rs_user';

export function getCurrentUser() {
  const email = localStorage.getItem(STORAGE_KEY);
  return email ? { email, role: 'admin', label: 'Admin', defaultPage: 'research' } : null;
}

export function canAccess() {
  return getCurrentUser() !== null;
}

export function signIn(email) {
  const normalized = email.trim().toLowerCase();
  if (!ALLOWED_EMAILS.has(normalized)) {
    return { error: 'This email is not authorized.' };
  }
  localStorage.setItem(STORAGE_KEY, normalized);
  return { error: null };
}

export function signOut() {
  localStorage.removeItem(STORAGE_KEY);
  window.location.href = '/login.html';
}

export function initAuth() {
  const user = getCurrentUser();

  if (!user) {
    if (!window.location.pathname.endsWith('/login.html')) {
      window.location.href = '/login.html';
    }
    return { status: 'no-session' };
  }

  if (window.location.pathname.endsWith('/login.html')) {
    window.location.href = '/index.html';
    return { status: 'redirecting' };
  }

  return { status: 'authenticated', user };
}
