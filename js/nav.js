// Navigation module — sidebar + tab switching
import { getCurrentUser, canAccess, signOut } from './auth.js';

const _loaders = {};
const _loaded = new Set();

// Map page names to tab panel IDs
const TAB_MAP = {
  'research': 'res',
  'portfolio': 'pf',
  'market-analysis': 'rot',
  'hedge-funds': 'inv',
  'team': 'team',
  'fund-returns': 'ret',
  'tools': 'tools',
  'dcf-models': 'dcf',
  'betas': 'betas',
  'derivatives': 'der',
  'spacex': 'spx',
  'anthropic': 'anth',
};

const TAB_TITLES = {
  'res': 'Research',
  'pf': 'Portafolio',
  'rot': 'Market Analysis',
  'inv': 'Hedge Funds',
  'team': 'Team',
  'ret': 'Return Analysis',
  'tools': 'Tools',
  'dcf': 'DCF Models',
  'betas': 'Betas',
  'der': 'Derivatives',
  'spx': 'SpaceX',
  'anth': 'Anthropic',
};

export function registerPageLoader(page, loader) {
  _loaders[page] = loader;
}

export function initNav() {
  const user = getCurrentUser();
  if (!user) return;

  // Update sidebar user info
  const nameEl = document.getElementById('sbUserName');
  const roleEl = document.getElementById('sbUserRole');
  if (nameEl) nameEl.textContent = user.email || user.name;
  if (roleEl) roleEl.textContent = user.label;

  // Hide nav items the user can't access
  document.querySelectorAll('.nav-item[data-page]').forEach(el => {
    const page = el.dataset.page;
    if (!canAccess(page)) el.style.display = 'none';
  });

  // Sign out button
  document.getElementById('signOutBtn').addEventListener('click', () => signOut());

  // Collapse / expand the sidebar to an icon rail
  initSidebarToggle();

  // Navigate to default page
  navigateTo(user.defaultPage);
}

/* Sidebar collapse: the button next to the logo toggles .side-collapsed on the shell (64px icon rail, css/sidebar.css).
   The choice is remembered per browser; while collapsed each item's name shows as a tooltip. */
const SIDE_KEY = 'summit-side-collapsed';

function applySideCollapsed(collapsed) {
  document.getElementById('appShell')?.classList.toggle('side-collapsed', collapsed);
  const btn = document.querySelector('.side .collapse');
  if (btn) {
    const label = collapsed ? 'Expand menu' : 'Collapse menu';
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('aria-expanded', String(!collapsed));
  }
  document.querySelectorAll('.side .ntb').forEach(n => {
    if (collapsed && !n.title) { n.title = n.textContent.trim(); n.dataset.autoTitle = '1'; }
    else if (!collapsed && n.dataset.autoTitle) { n.removeAttribute('title'); delete n.dataset.autoTitle; }
  });
}

function initSidebarToggle() {
  const btn = document.querySelector('.side .collapse');
  if (!btn) return;
  let collapsed = false;
  try { collapsed = localStorage.getItem(SIDE_KEY) === '1'; } catch (e) { /* storage blocked: start expanded */ }
  applySideCollapsed(collapsed);
  btn.addEventListener('click', () => {
    collapsed = !collapsed;
    applySideCollapsed(collapsed);
    try { localStorage.setItem(SIDE_KEY, collapsed ? '1' : '0'); } catch (e) { /* not remembered, still works */ }
    // charts size to their container: let them re-measure once the width transition ends
    setTimeout(() => window.dispatchEvent(new Event('resize')), 220);
  });
}

export function navigateTo(page) {
  if (!canAccess(page)) return;

  const tab = TAB_MAP[page];
  if (!tab) return;

  // Update active nav button (sidebar items + Tools cards)
  document.querySelectorAll('.ntb[data-tab], .tool-card[data-tab]').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-tab') === tab);
  });

  // Show target tab panel, hide others
  document.querySelectorAll('.tp').forEach(p => p.classList.remove('active'));
  const el = document.getElementById('tp-' + tab);
  if (el) el.classList.add('active');

  // Update topbar title
  const t = document.getElementById('tbTitle');
  if (t && TAB_TITLES[tab]) t.textContent = TAB_TITLES[tab];

  // Load page data on first visit
  if (!_loaded.has(page) && _loaders[page]) {
    _loaded.add(page);
    _loaders[page]();
  }

  // Re-render charts that need visibility to size correctly
  if (tab === 'rot') {
    setTimeout(() => {
      if (_loaders['market-analysis'] && _loaded.has('market-analysis')) {
        // Scatter chart needs re-render on tab switch
        window.dispatchEvent(new Event('resize'));
      }
    }, 80);
  }
}

// Expose for onclick handlers in HTML
window._nav = navigateTo;

// switchTab bridge — maps tab IDs back to page names
const TAB_TO_PAGE = Object.fromEntries(
  Object.entries(TAB_MAP).map(([page, tab]) => [tab, page])
);

window.switchTab = function(tab) {
  const page = TAB_TO_PAGE[tab];
  if (page) navigateTo(page);
};
