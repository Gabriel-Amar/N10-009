import './style.css';
import { store } from './store.js';
import { router } from './router.js';
import { renderStartScreen } from './components/StartScreen.js';
import { renderQuizView } from './components/QuizView.js';
import { renderResultsPage } from './components/ResultsPage.js';

async function init() {
  const app = document.getElementById('app');

  // Show loading
  app.innerHTML = `
    <div class="min-h-screen flex items-center justify-center">
      <div class="text-center animate-fade-in">
        <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-xl shadow-brand-500/30 mb-4 animate-pulse-soft">
          <svg class="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
          </svg>
        </div>
        <p class="text-sm font-semibold text-surface-500">Loading questions...</p>
      </div>
    </div>
  `;

  // Load settings (dark mode, etc.)
  store.loadSettings();

  // Load questions
  await store.loadQuestions();

  // Register routes
  router.register('#/', renderStartScreen);
  router.register('#/quiz', renderQuizView);
  router.register('#/results', renderResultsPage);

  // Start router
  router.start(app);
}

init().catch(err => {
  console.error('Failed to initialize:', err);
  document.getElementById('app').innerHTML = `
    <div class="min-h-screen flex items-center justify-center px-4">
      <div class="card p-8 text-center max-w-md">
        <div class="text-4xl mb-4">⚠️</div>
        <h2 class="text-lg font-bold text-surface-900 dark:text-white mb-2">Failed to Load</h2>
        <p class="text-sm text-surface-500 mb-4">Could not load the quiz data. Make sure <code class="px-1.5 py-0.5 rounded bg-surface-100 dark:bg-surface-800 text-xs">N10-009.json</code> is in the project root.</p>
        <button onclick="location.reload()" class="btn-primary">Retry</button>
      </div>
    </div>
  `;
});
