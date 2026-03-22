import { store } from '../store.js';
import { router } from '../router.js';

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export function renderResultsPage(container) {
  const state = store.state;
  const scoreable = store.scoreableQuestions;
  const score = store.score;
  const total = scoreable.length;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = pct >= 72; // Network+ passing score ~720/900

  const incorrect = store.incorrectQuestions;
  const notSure = store.notSureQuestions;
  const simulations = store.simulationQuestions;
  const unanswered = scoreable.filter(qn => !state.answers[qn]);

  // Circular progress
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  container.innerHTML = `
    <div class="min-h-screen px-4 py-8 pb-20">
      <div class="max-w-2xl mx-auto animate-fade-in">
        <!-- Score Circle -->
        <div class="text-center mb-8">
          <div class="relative inline-flex items-center justify-center mb-4">
            <svg class="w-36 h-36 -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="${radius}" fill="none" stroke-width="8"
                class="stroke-surface-200 dark:stroke-surface-800" />
              <circle cx="60" cy="60" r="${radius}" fill="none" stroke-width="8"
                stroke-linecap="round"
                class="${passed ? 'stroke-emerald-500' : 'stroke-rose-500'}"
                style="stroke-dasharray: ${circumference}; stroke-dashoffset: ${offset}; transition: stroke-dashoffset 1.5s ease-out;" />
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center">
              <span class="text-3xl font-extrabold ${passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}">${pct}%</span>
              <span class="text-xs font-medium text-surface-500">${score} / ${total}</span>
            </div>
          </div>
          <h1 class="text-2xl font-extrabold text-surface-900 dark:text-white mb-1">
            ${passed ? '🎉 Congratulations!' : '📚 Keep Studying!'}
          </h1>
          <p class="text-surface-500 dark:text-surface-400 text-sm">
            ${passed ? 'You passed the practice exam!' : `You need 72% to pass. You scored ${pct}%.`}
          </p>
        </div>

        <!-- Stats Grid -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          <div class="card p-4 text-center">
            <div class="text-2xl font-bold text-emerald-600 dark:text-emerald-400">${score}</div>
            <div class="text-xs font-medium text-surface-500 mt-0.5">Correct</div>
          </div>
          <div class="card p-4 text-center">
            <div class="text-2xl font-bold text-rose-600 dark:text-rose-400">${incorrect.length}</div>
            <div class="text-xs font-medium text-surface-500 mt-0.5">Incorrect</div>
          </div>
          <div class="card p-4 text-center">
            <div class="text-2xl font-bold text-amber-600 dark:text-amber-400">${notSure.length}</div>
            <div class="text-xs font-medium text-surface-500 mt-0.5">Not Sure</div>
          </div>
          <div class="card p-4 text-center">
            <div class="text-2xl font-bold text-brand-600 dark:text-brand-400">${simulations.length}</div>
            <div class="text-xs font-medium text-surface-500 mt-0.5">Simulations</div>
          </div>
        </div>

        <!-- Incorrect Questions -->
        ${incorrect.length > 0 ? `
          <div class="card mb-4 overflow-hidden">
            <button class="result-accordion w-full flex items-center justify-between px-5 py-4 hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors" data-target="incorrect-list">
              <span class="flex items-center gap-2 text-sm font-bold text-rose-700 dark:text-rose-400">
                ❌ Incorrect Answers (${incorrect.length})
              </span>
              <svg class="accordion-chevron w-5 h-5 text-surface-400 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
              </svg>
            </button>
            <div id="incorrect-list" class="hidden border-t border-surface-100 dark:border-surface-800 divide-y divide-surface-100 dark:divide-surface-800">
              ${incorrect.map(qn => {
                const q = store.questionsMap[qn];
                return `
                  <button data-review="${qn}" class="w-full text-left px-5 py-3 hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors group">
                    <div class="flex items-center gap-3">
                      <span class="flex-shrink-0 badge badge-rose">Q${qn}</span>
                      <span class="flex-1 text-sm text-surface-600 dark:text-surface-400 truncate">${escapeHtml(q.question.substring(0, 80))}...</span>
                      <div class="flex-shrink-0 text-xs">
                        <span class="text-rose-500 line-through">${state.answers[qn]}</span>
                        <span class="text-emerald-500 ml-1">${q.correct_answer}</span>
                      </div>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Not Sure Questions -->
        ${notSure.length > 0 ? `
          <div class="card mb-4 overflow-hidden">
            <button class="result-accordion w-full flex items-center justify-between px-5 py-4 hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors" data-target="notsure-list">
              <span class="flex items-center gap-2 text-sm font-bold text-amber-700 dark:text-amber-400">
                ⚠️ Flagged "Not Sure" (${notSure.length})
              </span>
              <svg class="accordion-chevron w-5 h-5 text-surface-400 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
              </svg>
            </button>
            <div id="notsure-list" class="hidden border-t border-surface-100 dark:border-surface-800 divide-y divide-surface-100 dark:divide-surface-800">
              ${notSure.map(qn => {
                const q = store.questionsMap[qn];
                if (!q) return '';
                const wasCorrect = state.answers[qn] === q.correct_answer;
                return `
                  <button data-review="${qn}" class="w-full text-left px-5 py-3 hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
                    <div class="flex items-center gap-3">
                      <span class="flex-shrink-0 badge badge-amber">Q${qn}</span>
                      <span class="flex-1 text-sm text-surface-600 dark:text-surface-400 truncate">${escapeHtml(q.question.substring(0, 80))}...</span>
                      <span class="badge ${wasCorrect ? 'badge-emerald' : 'badge-rose'} text-xs">${wasCorrect ? '✓' : '✗'}</span>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Unanswered -->
        ${unanswered.length > 0 ? `
          <div class="card mb-4 overflow-hidden">
            <button class="result-accordion w-full flex items-center justify-between px-5 py-4 hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors" data-target="unanswered-list">
              <span class="flex items-center gap-2 text-sm font-bold text-surface-600 dark:text-surface-400">
                ⏭️ Unanswered (${unanswered.length})
              </span>
              <svg class="accordion-chevron w-5 h-5 text-surface-400 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
              </svg>
            </button>
            <div id="unanswered-list" class="hidden border-t border-surface-100 dark:border-surface-800 divide-y divide-surface-100 dark:divide-surface-800">
              ${unanswered.map(qn => {
                const q = store.questionsMap[qn];
                return `
                  <button data-review="${qn}" class="w-full text-left px-5 py-3 hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
                    <div class="flex items-center gap-3">
                      <span class="flex-shrink-0 badge badge-brand">Q${qn}</span>
                      <span class="text-sm text-surface-600 dark:text-surface-400 truncate">${escapeHtml(q.question.substring(0, 80))}...</span>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Simulations Reviewed -->
        ${simulations.length > 0 ? `
          <div class="card mb-4 overflow-hidden">
            <button class="result-accordion w-full flex items-center justify-between px-5 py-4 hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors" data-target="sim-list">
              <span class="flex items-center gap-2 text-sm font-bold text-brand-700 dark:text-brand-400">
                🖥️ Simulations (${simulations.length})
              </span>
              <svg class="accordion-chevron w-5 h-5 text-surface-400 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
              </svg>
            </button>
            <div id="sim-list" class="hidden border-t border-surface-100 dark:border-surface-800 divide-y divide-surface-100 dark:divide-surface-800">
              ${simulations.map(qn => {
                const q = store.questionsMap[qn];
                const reviewed = state.reviewed[qn];
                return `
                  <button data-review="${qn}" class="w-full text-left px-5 py-3 hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
                    <div class="flex items-center gap-3">
                      <span class="flex-shrink-0 badge badge-brand">Q${qn}</span>
                      <span class="flex-1 text-sm text-surface-600 dark:text-surface-400 truncate">${escapeHtml(q.question.substring(0, 80))}...</span>
                      <span class="badge ${reviewed ? 'badge-emerald' : 'badge-amber'} text-xs">${reviewed ? 'Reviewed' : 'Skipped'}</span>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Actions -->
        <div class="mt-8 space-y-3">
          <button id="btn-new-quiz" class="btn-primary w-full py-4 text-base">
            🔄 Start New Quiz
          </button>
          <button id="btn-review-mode" class="btn-secondary w-full py-3 text-sm">
            📖 Review Answers
          </button>
        </div>
      </div>
    </div>
  `;

  // ─ Events ──────────────────────────────────

  // Accordions
  container.querySelectorAll('.result-accordion').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.target;
      const body = container.querySelector(`#${target}`);
      const chevron = btn.querySelector('.accordion-chevron');
      body.classList.toggle('hidden');
      chevron.classList.toggle('rotate-180');
    });
  });

  // Review links
  container.querySelectorAll('[data-review]').forEach(btn => {
    btn.addEventListener('click', () => {
      const qn = parseInt(btn.dataset.review, 10);
      store.jumpToQuestion(qn);
      // Switch to study mode for review
      store.updateSettings({ quizMode: 'study' });
      router.navigate('#/quiz');
    });
  });

  // New quiz
  container.querySelector('#btn-new-quiz').addEventListener('click', () => {
    store.resetQuiz();
    router.navigate('#/');
  });

  // Review mode — go to first question
  container.querySelector('#btn-review-mode').addEventListener('click', () => {
    store.updateSettings({ quizMode: 'study' });
    store.goToIndex(0);
    router.navigate('#/quiz');
  });
}
