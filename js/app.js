// App shell: hash router, rendering, event delegation, local screen state, dialogs, theme, install.
import { loadContent } from './content.js';
import { P, subscribe, dueKeys } from './store.js';
import { bn, esc } from './util.js';
import { icon } from './icons.js';

const routes = {};
let navigated = false; // true after the first in-app navigation, so Back stays inside the app
const acts = {};
const inputs = {};
/** Per-screen state (selected tab, filters, quiz progress…). Lives until the page is reloaded. */
const local = {};
let modalHtml = null;

export const registerRoutes = (r) => Object.assign(routes, r);
export const getRoute = (name) => routes[name];
const bootHooks = [];
/** Work to finish after the content loads and before the first screen (e.g. unlocking). */
export const onBoot = (fn) => bootHooks.push(fn);
/** Click handler for elements with data-act="name"; called as fn(arg, element, event). */
export const on = (name, fn) => { acts[name] = fn; };
/** Input handler for elements with data-input="name"; called as fn(value, element). */
export const onInput = (name, fn) => { inputs[name] = fn; };
export const ls = (key, init) => (local[key] ??= init());
export const resetLocal = (prefix) => Object.keys(local).forEach((k) => { if (k.startsWith(prefix)) delete local[k]; });

export const go = (path) => { location.hash = path; };
export const replace = (path) => { history.replaceState(history.state, '', path); render(); };
export function back(fallback = '#/home') {
  if (history.length > 1 && navigated) history.back();
  else location.hash = fallback;
}

export function openModal(html) { modalHtml = html; render(); }
export function closeModal() { modalHtml = null; render(); }

let toastTimer;
export function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

const TABS = [
  ['home', 'হোম', 'home'], ['learn', 'শিখুন', 'book'], ['review', 'রিভিশন', 'replay'], ['exam', 'পরীক্ষা', 'quiz'], ['me', 'আমি', 'person'],
];

export function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '') || 'home';
  const [path, query] = raw.split('?');
  const parts = path.split('/').map(decodeURIComponent);
  return { name: parts[0], args: parts.slice(1), query: new URLSearchParams(query || '') };
}

function nav(current) {
  const due = dueKeys().length;
  return `<nav class="tabbar" aria-label="মূল মেনু">${TABS.map(([r, label, ic]) => `
    <a href="#/${r}" class="tab ${current === r ? 'on' : ''}" ${current === r ? 'aria-current="page"' : ''}>
      <span class="ti">${icon(ic)}${r === 'review' && due > 0 ? `<b class="badge">${bn(due > 99 ? '99+' : due)}</b>` : ''}</span>
      <span>${label}</span></a>`).join('')}</nav>`;
}

let lastHash = null;
const scrolls = {};

export function render() {
  const view = document.getElementById('app');
  const route = parseRoute();
  let html;
  if (!P.onboarded && !['about', 'admin', 'setup'].includes(route.name)) {
    html = routes.onboarding();
  } else {
    const fn = routes[route.name] || routes.home;
    try {
      html = fn(...route.args, route.query);
    } catch (e) {
      console.error(e);
      html = routes.home();
    }
  }
  const isTab = P.onboarded && TABS.some(([r]) => r === route.name);
  // Keep focus and caret in a text field across re-renders.
  const active = document.activeElement;
  const focusId = active?.dataset?.input ? active.dataset.input : null;
  const sel = focusId ? [active.selectionStart, active.selectionEnd] : null;

  view.innerHTML = html + (isTab ? nav(route.name) : '') +
    (modalHtml ? `<div class="scrim" data-act="close-modal"><div class="dialog" role="dialog" aria-modal="true" data-act="noop">${modalHtml}</div></div>` : '');
  document.body.classList.toggle('has-tabs', isTab);

  if (focusId) {
    const el = view.querySelector(`[data-input="${CSS.escape(focusId)}"]`);
    if (el) { el.focus(); try { el.setSelectionRange(...sel); } catch { /* not a text input */ } }
  }
  view.querySelectorAll('[data-autofocus]').forEach((el) => { if (!focusId) el.focus(); });
  view.querySelectorAll('.tabs .on').forEach((el) => el.scrollIntoView({ block: 'nearest', inline: 'center' }));
  routes.afterRender?.(route);

  if (location.hash !== lastHash) {
    window.scrollTo(0, scrolls[location.hash] || 0);
    lastHash = location.hash;
  }
  updateBadge();
}

function updateBadge() {
  if (!('setAppBadge' in navigator)) return;
  const n = P.onboarded ? dueKeys().length : 0;
  (n > 0 ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
}

export function applyTheme() {
  const t = P.settings.theme;
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.style.fontSize = `${100 * (P.settings.fontScale || 1)}%`;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? '#0A1230' : '#0D2C54';
}

// ---- install ------------------------------------------------------------------------------------
let installEvent = null;
export const canInstall = () => !!installEvent;
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export async function install() {
  if (!installEvent) return false;
  installEvent.prompt();
  const { outcome } = await installEvent.userChoice;
  installEvent = null;
  render();
  return outcome === 'accepted';
}

// ---- boot ---------------------------------------------------------------------------------------
export async function start() {
  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { applyTheme(); });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const f = acts[el.dataset.act];
    if (!f) return;
    e.preventDefault();
    if (el.dataset.act === 'noop') { e.stopPropagation(); return; }
    f(el.dataset.arg ?? '', el, e);
  });
  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-input]');
    if (el && inputs[el.dataset.input]) inputs[el.dataset.input](el.value, el);
  });
  document.addEventListener('change', (e) => {
    const el = e.target.closest('[data-change]');
    if (el && acts[el.dataset.change]) acts[el.dataset.change](el.value, el, e);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalHtml) closeModal();
    if (e.target.matches('input, textarea')) return;
    routes.onKey?.(e, parseRoute());
  });
  on('close-modal', () => closeModal());
  on('noop', () => {});
  window.addEventListener('hashchange', () => {
    navigated = true;
    modalHtml = null;
    render();
  });
  window.addEventListener('scroll', () => { scrolls[location.hash] = window.scrollY; }, { passive: true });
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; render(); });
  window.addEventListener('appinstalled', () => { installEvent = null; toast('অ্যাপ ইনস্টল হয়েছে ✓'); });
  subscribe(({ render: r }) => { applyTheme(); if (r) render(); });

  try {
    await loadContent();
  } catch (e) {
    console.error(e);
    document.getElementById('app').innerHTML = `<div class="boot"><p>কন্টেন্ট লোড করা যায়নি। ইন্টারনেট সংযোগ দিয়ে একবার খুলুন, তারপর অফলাইনেও চলবে।</p>
      <button class="btn" onclick="location.reload()">আবার চেষ্টা করুন</button><pre>${esc(e.message)}</pre></div>`;
    return;
  }
  for (const f of bootHooks) await f();
  render();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
  }
  navigator.storage?.persist?.().catch(() => {});
}
