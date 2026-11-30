// Entry point: loads every screen module, maps chapter routes, starts the app.
import { start, registerRoutes, replace, onBoot, render } from './app.js';
import { bootUnlock, cloudInit, onCloudChange } from './cloud.js';
import './ui.js';
import './share.js';
import './lock.js';
import './screens/home.js';
import './screens/review.js';
import './screens/learn1.js';
import './screens/learn2.js';
import './screens/learn3.js';
import './screens/exam.js';
import './screens/profile.js';
import './screens/onboarding.js';
import './screens/admin.js';
import { getRoute } from './app.js';
import { hookKeys } from './screens/learn1.js';

const MODULE_ROUTES = {
  WORD_BUILDING: 'wordBuilding', ROOT_POWER: 'rootList', MEMORY_HOOKS: 'hookList', CONFUSED: 'confused',
  EQUIVALENTS: 'equivalents', COLLOCATIONS: 'collocations', LISTEN: 'listen', READ: 'readSubjects',
  PARAPHRASE: 'paraTopics', WRITE: 'write', EXAM: 'exam',
};

registerRoutes({
  module: (id) => getRoute(MODULE_ROUTES[id] || 'learn')(),
  onKey: (e, route) => hookKeys(e, route),
});

// Links marked data-replace page through a sequence without growing the back stack.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-replace]');
  if (!a) return;
  e.preventDefault();
  replace(a.getAttribute('href'));
});

// Swipe between Memory Hook stories.
let touch = null;
document.addEventListener('touchstart', (e) => { touch = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!touch || !location.hash.startsWith('#/hook/')) return;
  const dx = e.changedTouches[0].clientX - touch[0];
  const dy = e.changedTouches[0].clientY - touch[1];
  touch = null;
  if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) {
    hookKeys({ key: dx < 0 ? 'ArrowRight' : 'ArrowLeft' }, { name: 'hook', args: [location.hash.split('/')[2]] });
  }
}, { passive: true });

onBoot(bootUnlock);
onCloudChange(render);
start().then(() => cloudInit());
