import { store } from '../store.js';

let _open = false;

export function renderSidebar(container) {
  container.innerHTML = `
    <div id="sidebar-overlay" class="${_open ? '' : 'hidden'} fixed inset-0 z-50 bg-black/40 backdrop-blur-sm transition-opacity"></div>
    <aside id="sidebar-panel" class="fixed top-0 right-0 z-50 h-full w-80 max-w-[85vw] glass shadow-2xl transform transition-transform duration-300 ${_open ? 'translate-x-0' : 'translate-x-full'}">
      <div class="flex flex-col h-full">
        <!-- Header -->
        <div class="flex items-center justify-between px-5 py-4 border-b border-surface-200 dark:border-surface-800">
          <h2 class="text-base font-bold text-surface-800 dark:text-surface-200">🔖 Bookmarks</h2>
          <button id="sidebar-close" class="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors">
            <svg class="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <!-- Content -->
        <div class="flex-1 overflow-y-auto px-4 py-3">
          ${store.state.bookmarks.length === 0 ? `
            <div class="flex flex-col items-center justify-center h-full text-center px-4">
              <div class="text-4xl mb-3">📚</div>
              <p class="text-sm text-surface-500 dark:text-surface-400">No bookmarks yet</p>
              <p class="text-xs text-surface-400 dark:text-surface-500 mt-1">Tap the bookmark button on any question to save it for later review</p>
            </div>
          ` : `
            <div class="space-y-1.5">
              ${store.state.bookmarks.map(qn => {
                const q = store.questionsMap[qn];
                if (!q) return '';
                const isSim = store.isSimulation(q);
                return `
                  <button data-goto="${qn}" class="w-full text-left px-3.5 py-3 rounded-xl hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors group">
                    <div class="flex items-center gap-3">
                      <span class="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300">${qn}</span>
                      <div class="flex-1 min-w-0">
                        <p class="text-sm font-medium text-surface-700 dark:text-surface-300 truncate">${q.question.substring(0, 60)}...</p>
                        <p class="text-xs text-surface-400 dark:text-surface-500">${isSim ? 'Simulation' : 'Multiple Choice'}</p>
                      </div>
                      <svg class="w-4 h-4 text-surface-300 group-hover:text-brand-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/>
                      </svg>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </div>
    </aside>
  `;
}

export function toggleSidebar(container, rerenderFn) {
  _open = !_open;
  renderSidebar(container);

  // Close button
  const closeBtn = container.querySelector('#sidebar-close');
  const overlay = container.querySelector('#sidebar-overlay');
  const closeSidebar = () => { _open = false; renderSidebar(container); };

  closeBtn?.addEventListener('click', closeSidebar);
  overlay?.addEventListener('click', closeSidebar);

  // Goto links
  container.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => {
      const qn = parseInt(btn.dataset.goto, 10);
      store.jumpToQuestion(qn);
      _open = false;
      rerenderFn();
    });
  });
}
