import { store } from '../store.js';
import { router } from '../router.js';

export function renderStartScreen(container) {
  const settings = store.settings;
  const hasSaved = store.hasSavedState;

  container.innerHTML = `
    <div class="min-h-screen flex items-center justify-center px-4 py-8">
      <div class="w-full max-w-lg animate-fade-in">
        <!-- Logo / Branding -->
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-xl shadow-brand-500/30 mb-4">
            <svg class="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
            </svg>
          </div>
          <h1 class="text-3xl font-extrabold text-surface-900 dark:text-white tracking-tight">
            Network<span class="text-brand-600 dark:text-brand-400">+</span> Quiz
          </h1>
          <p class="text-surface-500 dark:text-surface-400 mt-1 font-medium">CompTIA N10-009 Exam Prep</p>
          <p class="text-surface-400 dark:text-surface-500 text-sm mt-1">${store.questions.length} Questions</p>
        </div>

        <!-- Settings Card -->
        <div class="card p-6 space-y-5">
          <!-- Quiz Mode -->
          <div>
            <label class="block text-sm font-semibold text-surface-700 dark:text-surface-300 mb-3">Quiz Mode</label>
            <div class="grid grid-cols-2 gap-2">
              <button id="btn-study" class="mode-btn px-4 py-3 rounded-xl text-sm font-semibold border-2 transition-all duration-150
                ${settings.quizMode === 'study'
                  ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 dark:border-brand-400'
                  : 'border-surface-200 text-surface-600 hover:border-surface-300 dark:border-surface-700 dark:text-surface-400 dark:hover:border-surface-600'}">
                <span class="block text-lg mb-0.5">📖</span>
                Study Mode
              </button>
              <button id="btn-exam" class="mode-btn px-4 py-3 rounded-xl text-sm font-semibold border-2 transition-all duration-150
                ${settings.quizMode === 'exam'
                  ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 dark:border-brand-400'
                  : 'border-surface-200 text-surface-600 hover:border-surface-300 dark:border-surface-700 dark:text-surface-400 dark:hover:border-surface-600'}">
                <span class="block text-lg mb-0.5">🎯</span>
                Exam Mode
              </button>
            </div>
          </div>

          <!-- Toggles -->
          <div class="space-y-4">
            <!-- Shuffle -->
            <div class="flex items-center justify-between">
              <div>
                <span class="text-sm font-semibold text-surface-700 dark:text-surface-300">Shuffle Questions</span>
                <p class="text-xs text-surface-400 dark:text-surface-500">Randomize question order</p>
              </div>
              <button id="toggle-shuffle" class="toggle-track ${settings.shuffle ? 'active' : ''}" role="switch" aria-checked="${settings.shuffle}">
                <span class="toggle-thumb"></span>
              </button>
            </div>

            <!-- Timer (only exam mode) -->
            <div id="timer-row" class="flex items-center justify-between ${settings.quizMode !== 'exam' ? 'opacity-40 pointer-events-none' : ''}">
              <div>
                <span class="text-sm font-semibold text-surface-700 dark:text-surface-300">90-min Timer</span>
                <p class="text-xs text-surface-400 dark:text-surface-500">Network+ exam simulation</p>
              </div>
              <button id="toggle-timer" class="toggle-track ${settings.timerEnabled ? 'active' : ''}" role="switch" aria-checked="${settings.timerEnabled}">
                <span class="toggle-thumb"></span>
              </button>
            </div>

            <!-- Dark Mode -->
            <div class="flex items-center justify-between">
              <div>
                <span class="text-sm font-semibold text-surface-700 dark:text-surface-300">Dark Mode</span>
                <p class="text-xs text-surface-400 dark:text-surface-500">Easy on the eyes</p>
              </div>
              <button id="toggle-dark" class="toggle-track ${settings.darkMode ? 'active' : ''}" role="switch" aria-checked="${settings.darkMode}">
                <span class="toggle-thumb"></span>
              </button>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="mt-6 space-y-3">
          <button id="btn-start" class="btn-primary w-full text-base py-4">
            🚀 Start Quiz
          </button>
          ${hasSaved ? `
            <button id="btn-resume" class="w-full py-4 text-base font-semibold rounded-xl border-2 border-emerald-500 text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 hover:bg-emerald-100 dark:hover:bg-emerald-900 transition-all duration-150 active:scale-[0.97]">
              ▶️ Resume Previous Session
            </button>
          ` : ''}
        </div>
      </div>
    </div>
  `;

  // ─ Event Listeners ─────────────────────────
  container.querySelector('#btn-study').addEventListener('click', () => {
    store.updateSettings({ quizMode: 'study', timerEnabled: false });
    renderStartScreen(container);
  });

  container.querySelector('#btn-exam').addEventListener('click', () => {
    store.updateSettings({ quizMode: 'exam' });
    renderStartScreen(container);
  });

  container.querySelector('#toggle-shuffle').addEventListener('click', () => {
    store.updateSettings({ shuffle: !store.settings.shuffle });
    renderStartScreen(container);
  });

  const timerToggle = container.querySelector('#toggle-timer');
  if (timerToggle) {
    timerToggle.addEventListener('click', () => {
      store.updateSettings({ timerEnabled: !store.settings.timerEnabled });
      renderStartScreen(container);
    });
  }

  container.querySelector('#toggle-dark').addEventListener('click', () => {
    store.updateSettings({ darkMode: !store.settings.darkMode });
    renderStartScreen(container);
  });

  container.querySelector('#btn-start').addEventListener('click', () => {
    store.startQuiz();
    router.navigate('#/quiz');
  });

  const resumeBtn = container.querySelector('#btn-resume');
  if (resumeBtn) {
    resumeBtn.addEventListener('click', () => {
      store.resumeQuiz();
      router.navigate('#/quiz');
    });
  }
}
