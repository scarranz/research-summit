// Auth module — Google OAuth, session management, email allowlist
import { supabase } from './supabase-client.js';

// ─── Authorized users ──────────────────────────────────────

const ALLOWED_EMAILS = new Set([
  'scarranza@summit-mgmtx.com',
  'dalvarez@summit-mgmtx.com',
  'dposternak@summit-mgmtx.com',
  'pvalles@summit-mgmtx.com',
  'salvarez@summit-mgmtx.com',
]);

// ─── Public API ────────────────────────────────────────────

export function getCurrentUser() {
  return _currentUser ? { ..._currentUser } : null;
}

export function canAccess() {
  return _currentUser !== null;
}

let _currentUser = null;

// ─── Google OAuth sign-in ──────────────────────────────────

export async function signInWithGoogle() {
  const redirectTo = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'https://research-summit.netlify.app/login.html'
    : window.location.origin + '/login.html';

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo },
  });
  return { error };
}

// ─── Sign out ──────────────────────────────────────────────

export async function signOut() {
  await supabase.auth.signOut();
  window.location.href = '/login.html';
}

// ─── Session bootstrap ─────────────────────────────────────

export async function initAuth() {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    if (!window.location.pathname.endsWith('/login.html')) {
      window.location.href = '/login.html';
    }
    return { status: 'no-session' };
  }

  const email = session.user.email?.toLowerCase();

  if (!ALLOWED_EMAILS.has(email)) {
    await supabase.auth.signOut();
    return { status: 'unauthorized' };
  }

  _currentUser = { email, role: 'admin' };

  if (window.location.pathname.endsWith('/login.html')) {
    window.location.href = '/index.html';
    return { status: 'redirecting' };
  }

  return { status: 'authenticated', user: _currentUser };
}

// Listen for auth state changes
supabase.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT' && !window.location.pathname.endsWith('/login.html')) {
    window.location.href = '/login.html';
  }
});
