import { store } from '../store.js';
import { router } from '../router.js';
import { renderSidebar, toggleSidebar } from './Sidebar.js';

let _timerInterval = null;
let _commentsOpen = false;
let _sidebarOpen = false;

function stopTimer() {
  if (_timerInterval) { clearInterval(_timerInterval); _timerInterval = null; }
}

function startTimer() {
  stopTimer();
  if (store.settings.quizMode === 'exam' && store.settings.timerEnabled) {
    _timerInterval = setInterval(() => {
      store.tickTimer();
      updateTimerDisplay();
      if (store.state.timerRemaining <= 0) {
        stopTimer();
        store.finishQuiz();
        router.navigate('#/results');
      }
    }, 1000);
  }
}

function updateTimerDisplay() {
  const el = document.getElementById('timer-display');
  if (!el) return;
  const s = store.state.timerRemaining;
  const m = Math.floor(s / 60);
  const sec = s % 60;
  el.textContent = `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  if (s <= 300) el.classList.add('text-rose-500', 'animate-pulse-soft');
}

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export function renderQuizView(container) {
  _commentsOpen = false;

  if (!store.state.started && !store.hasSavedState) {
    router.navigate('#/');
    return;
  }

  const state = store.state;
  const q = store.currentQuestion;
  if (!q) { router.navigate('#/'); return; }

  const isSim = store.isSimulation(q);
  const answered = state.answers[q.question_number] !== undefined;
  const selectedAnswer = state.answers[q.question_number] || null;
  const isBookmarked = store.isBookmarked(q.question_number);
  const isNotSure = state.confidence[q.question_number] || false;
  const isReviewed = state.reviewed[q.question_number] || false;
  const isStudy = store.settings.quizMode === 'study';
  const showFeedback = isStudy && answered;
  const showTimer = store.settings.quizMode === 'exam' && store.settings.timerEnabled;

  container.innerHTML = `
    <!-- Header -->
    <header class="sticky top-0 z-40 glass border-b border-surface-200 dark:border-surface-800">
      <div class="max-w-3xl mx-auto px-4 py-3">
        <div class="flex items-center justify-between gap-2">
          <!-- Left: Back + Counter -->
          <div class="flex items-center gap-3 min-w-0">
            <button id="btn-home" class="p-2 -ml-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors" title="Back to start">
              <svg class="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0h4"/>
              </svg>
            </button>
            <div class="text-sm font-semibold text-surface-600 dark:text-surface-400 whitespace-nowrap">
              Q <span class="text-brand-600 dark:text-brand-400">${state.currentIndex + 1}</span>
              <span class="text-surface-400 dark:text-surface-600">/</span> ${state.questionOrder.length}
            </div>
            ${isSim ? '<span class="badge badge-amber text-xs">SIM</span>' : ''}
          </div>

          <!-- Center: Timer -->
          ${showTimer ? `
            <div class="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-surface-100 dark:bg-surface-800">
              <svg class="w-4 h-4 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              <span id="timer-display" class="text-sm font-mono font-bold text-surface-700 dark:text-surface-300">${formatTime(state.timerRemaining)}</span>
            </div>
          ` : ''}

          <!-- Right: Actions -->
          <div class="flex items-center gap-1">
            <!-- Jump-to -->
            <div class="relative">
              <button id="btn-jump-toggle" class="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors" title="Jump to question">
                <svg class="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
              </button>
              <div id="jump-popover" class="hidden absolute right-0 top-full mt-2 w-56 p-3 card shadow-xl rounded-xl z-50">
                <label class="text-xs font-semibold text-surface-500 dark:text-surface-400 mb-1.5 block">Jump to Question #</label>
                <div class="flex gap-2">
                  <input id="jump-input" type="number" min="1" placeholder="e.g. 219"
                    class="flex-1 px-3 py-2 text-sm rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500" />
                  <button id="btn-jump-go" class="px-3 py-2 text-sm font-semibold bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition-colors">Go</button>
                </div>
                <p id="jump-error" class="text-xs text-rose-500 mt-1 hidden">Question not found</p>
              </div>
            </div>

            <!-- Dark Mode -->
            <button id="btn-dark" class="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors" title="Toggle dark mode">
              ${store.settings.darkMode
                ? '<svg class="w-5 h-5 text-amber-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>'
                : '<svg class="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>'
              }
            </button>

            <!-- Bookmarks -->
            <button id="btn-sidebar" class="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors relative" title="Bookmarks">
              <svg class="w-5 h-5 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/>
              </svg>
              ${state.bookmarks.length > 0 ? `<span class="absolute -top-0.5 -right-0.5 w-4 h-4 bg-brand-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">${state.bookmarks.length}</span>` : ''}
            </button>
          </div>
        </div>

        <!-- Progress Bar -->
        <div class="mt-2 h-1 bg-surface-200 dark:bg-surface-800 rounded-full overflow-hidden">
          <div class="h-full bg-gradient-to-r from-brand-500 to-brand-400 rounded-full transition-all duration-500 ease-out"
               style="width: ${((state.currentIndex + 1) / state.questionOrder.length * 100).toFixed(1)}%"></div>
        </div>
      </div>
    </header>

    <!-- Sidebar Container -->
    <div id="sidebar-container"></div>

    <!-- Question Body -->
    <main class="max-w-3xl mx-auto px-4 py-6 pb-32 animate-fade-in">
      <!-- Question Number Badge -->
      <div class="flex items-center gap-2 mb-3 flex-wrap">
        <span class="badge badge-brand">Question ${q.question_number}</span>
        ${isSim ? '<span class="badge badge-amber">Simulation / PBQ</span>' : ''}
        ${isReviewed ? '<span class="badge badge-emerald">Reviewed</span>' : ''}
      </div>

      <!-- Question Text -->
      <div class="card p-5 mb-5">
        <p class="text-base sm:text-lg leading-relaxed text-surface-800 dark:text-surface-200 whitespace-pre-line">${escapeHtml(q.question)}</p>
      </div>

      <!-- Images -->
      ${q.image_urls && q.image_urls.length > 0 ? `
        <div class="mb-5">
          <div class="${q.image_urls.length === 1 ? '' : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}">
            ${q.image_urls.map((url, i) => `
              <div class="rounded-xl overflow-hidden border border-surface-200 dark:border-surface-700 cursor-zoom-in" data-lightbox="${i}">
                <img src="${url}" alt="Question ${q.question_number} image ${i + 1}" loading="lazy"
                     class="w-full h-auto object-contain bg-white dark:bg-surface-900" />
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${isSim ? `
        <!-- Simulation Mode -->
        <div class="space-y-4">
          <!-- Scratchpad -->
          <div class="card p-5">
            <label class="block text-sm font-semibold text-surface-700 dark:text-surface-300 mb-2">📝 Scratchpad Notes</label>
            <textarea id="scratchpad" rows="4" placeholder="Write your notes, observations, or answer attempt here..."
              class="w-full px-4 py-3 rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-surface-900 dark:text-surface-100 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-brand-500"
            >${escapeHtml(state.scratchpad[q.question_number] || '')}</textarea>
          </div>

          <!-- Reveal Button -->
          <button id="btn-reveal" class="btn-primary w-full py-3.5 ${isReviewed ? 'opacity-60' : ''}">
            ${isReviewed ? '✅ Community Consensus Revealed' : '💡 Reveal Community Consensus'}
          </button>
        </div>
      ` : `
        <!-- Standard Options -->
        <div class="space-y-2.5 mb-5" id="options-list">
          ${q.options.map((opt, i) => {
            const letter = opt.charAt(0);
            let classes = 'option-btn';
            if (showFeedback) {
              if (letter === q.correct_answer) classes += ' correct';
              else if (letter === selectedAnswer && letter !== q.correct_answer) classes += ' incorrect';
            } else if (letter === selectedAnswer) {
              classes += ' selected';
            }
            return `
              <button class="${classes}" data-answer="${letter}" ${showFeedback ? 'disabled' : ''}>
                <span class="flex items-start gap-3">
                  <span class="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold
                    ${showFeedback && letter === q.correct_answer
                      ? 'bg-emerald-500 text-white'
                      : showFeedback && letter === selectedAnswer
                        ? 'bg-rose-500 text-white'
                        : letter === selectedAnswer
                          ? 'bg-brand-600 text-white'
                          : 'bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400'
                    }">${letter}</span>
                  <span class="pt-1 leading-snug">${escapeHtml(opt.substring(3))}</span>
                </span>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Confidence / Bookmark -->
        <div class="flex items-center gap-3 mb-5 flex-wrap">
          <button id="btn-not-sure" class="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border-2 transition-all duration-150
            ${isNotSure
              ? 'border-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-400'
              : 'border-surface-200 text-surface-500 hover:border-amber-300 dark:border-surface-700 dark:text-surface-400'}">
            ${isNotSure ? '⚠️' : '🤔'} Not Sure
          </button>
          <button id="btn-bookmark" class="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border-2 transition-all duration-150
            ${isBookmarked
              ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 dark:border-brand-400'
              : 'border-surface-200 text-surface-500 hover:border-brand-300 dark:border-surface-700 dark:text-surface-400'}">
            ${isBookmarked ? '🔖' : '📑'} Bookmark
          </button>
        </div>

        ${showFeedback ? `
          <div class="card p-4 mb-5 border-l-4 ${selectedAnswer === q.correct_answer ? 'border-l-emerald-500 bg-emerald-50 dark:bg-emerald-950/50' : 'border-l-rose-500 bg-rose-50 dark:bg-rose-950/50'}">
            <p class="text-sm font-semibold ${selectedAnswer === q.correct_answer ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}">
              ${selectedAnswer === q.correct_answer ? '✅ Correct!' : `❌ Incorrect — The correct answer is ${q.correct_answer}`}
            </p>
          </div>
        ` : ''}
      `}

      <!-- Comments Accordion -->
      ${q.comments && q.comments.length > 0 ? `
        <div class="mt-6">
          <button id="btn-comments" class="w-full flex items-center justify-between px-5 py-3.5 card rounded-xl hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
            <span class="flex items-center gap-2 text-sm font-semibold text-surface-700 dark:text-surface-300">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
              </svg>
              Discussion (${q.comments.length})
            </span>
            <svg id="comments-chevron" class="w-5 h-5 text-surface-400 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
            </svg>
          </button>
          <div id="comments-body" class="hidden mt-2 space-y-2">
            ${[...q.comments].sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0)).map(c => `
              <div class="card px-4 py-3 animate-slide-up">
                <div class="flex items-start gap-3">
                  <div class="flex-shrink-0 flex items-center gap-1 pt-0.5">
                    <svg class="w-3.5 h-3.5 text-brand-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 4l-8 8h5v8h6v-8h5z"/></svg>
                    <span class="text-xs font-bold text-brand-600 dark:text-brand-400">${c.upvotes || 0}</span>
                  </div>
                  <div class="flex-1 min-w-0">
                    ${c.selected_answer ? `<span class="badge badge-brand text-xs mb-1.5">Selected: ${c.selected_answer}</span>` : ''}
                    <p class="text-sm text-surface-700 dark:text-surface-300 whitespace-pre-line leading-relaxed">${escapeHtml(c.content)}</p>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </main>

    <!-- Bottom Navigation -->
    <nav class="fixed bottom-0 left-0 right-0 z-40 glass border-t border-surface-200 dark:border-surface-800">
      <div class="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <button id="btn-prev" class="btn-secondary flex items-center gap-2 ${state.currentIndex === 0 ? 'opacity-40 pointer-events-none' : ''}">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/></svg>
          Prev
        </button>
        <span class="text-xs font-medium text-surface-400 dark:text-surface-500 hidden sm:block">
          ${isSim ? 'Simulation — Not Scored' : `${answered ? 'Answered' : 'Not answered'}`}
        </span>
        ${state.currentIndex === state.questionOrder.length - 1 ? `
          <button id="btn-finish" class="btn-primary flex items-center gap-2">
            Finish
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          </button>
        ` : `
          <button id="btn-next" class="btn-primary flex items-center gap-2">
            Next
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
          </button>
        `}
      </div>
    </nav>
  `;

  // ─ Event binding ──────────────────────────────

  // Sidebar
  renderSidebar(container.querySelector('#sidebar-container'));

  // Home
  container.querySelector('#btn-home').addEventListener('click', () => {
    stopTimer();
    router.navigate('#/');
  });

  // Dark mode
  container.querySelector('#btn-dark').addEventListener('click', () => {
    store.updateSettings({ darkMode: !store.settings.darkMode });
    renderQuizView(container);
  });

  // Sidebar toggle
  container.querySelector('#btn-sidebar').addEventListener('click', () => {
    toggleSidebar(container.querySelector('#sidebar-container'), () => renderQuizView(container));
  });

  // Jump to question
  const jumpToggle = container.querySelector('#btn-jump-toggle');
  const jumpPop = container.querySelector('#jump-popover');
  jumpToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    jumpPop.classList.toggle('hidden');
    if (!jumpPop.classList.contains('hidden')) {
      container.querySelector('#jump-input').focus();
    }
  });
  document.addEventListener('click', () => jumpPop.classList.add('hidden'), { once: true });
  jumpPop.addEventListener('click', e => e.stopPropagation());

  const jumpGo = () => {
    const val = parseInt(container.querySelector('#jump-input').value, 10);
    const errEl = container.querySelector('#jump-error');
    if (val && store.jumpToQuestion(val)) {
      jumpPop.classList.add('hidden');
      renderQuizView(container);
    } else {
      errEl.classList.remove('hidden');
      setTimeout(() => errEl.classList.add('hidden'), 2000);
    }
  };
  container.querySelector('#btn-jump-go').addEventListener('click', jumpGo);
  container.querySelector('#jump-input').addEventListener('keydown', e => { if (e.key === 'Enter') jumpGo(); });

  // Options
  if (!isSim) {
    container.querySelectorAll('[data-answer]').forEach(btn => {
      btn.addEventListener('click', () => {
        const letter = btn.dataset.answer;
        store.setAnswer(q.question_number, letter);
        renderQuizView(container);
      });
    });

    // Not sure
    container.querySelector('#btn-not-sure')?.addEventListener('click', () => {
      store.toggleConfidence(q.question_number);
      renderQuizView(container);
    });

    // Bookmark
    container.querySelector('#btn-bookmark')?.addEventListener('click', () => {
      store.toggleBookmark(q.question_number);
      renderQuizView(container);
    });
  }

  // Simulation scratchpad
  const scratchpad = container.querySelector('#scratchpad');
  if (scratchpad) {
    let saveTimeout;
    scratchpad.addEventListener('input', () => {
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(() => {
        store.setScratchpad(q.question_number, scratchpad.value);
      }, 300);
    });
  }

  // Reveal community consensus
  const revealBtn = container.querySelector('#btn-reveal');
  if (revealBtn) {
    revealBtn.addEventListener('click', () => {
      store.markReviewed(q.question_number);
      // Open comments
      const body = container.querySelector('#comments-body');
      const chevron = container.querySelector('#comments-chevron');
      if (body) {
        body.classList.remove('hidden');
        chevron?.classList.add('rotate-180');
        body.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      renderQuizView(container);
    });
  }

  // Comments accordion
  const commentsBtn = container.querySelector('#btn-comments');
  if (commentsBtn) {
    commentsBtn.addEventListener('click', () => {
      const body = container.querySelector('#comments-body');
      const chevron = container.querySelector('#comments-chevron');
      body.classList.toggle('hidden');
      chevron.classList.toggle('rotate-180');
    });
  }

  // Lightbox
  container.querySelectorAll('[data-lightbox]').forEach(el => {
    el.addEventListener('click', () => {
      const img = el.querySelector('img');
      if (!img) return;
      const overlay = document.createElement('div');
      overlay.className = 'lightbox-overlay';
      overlay.innerHTML = `<img src="${img.src}" alt="${img.alt}" />`;
      overlay.addEventListener('click', () => overlay.remove());
      document.body.appendChild(overlay);
    });
  });

  // Navigation
  container.querySelector('#btn-prev')?.addEventListener('click', () => {
    store.prevQuestion();
    renderQuizView(container);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  container.querySelector('#btn-next')?.addEventListener('click', () => {
    store.nextQuestion();
    renderQuizView(container);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  container.querySelector('#btn-finish')?.addEventListener('click', () => {
    stopTimer();
    store.finishQuiz();
    router.navigate('#/results');
  });

  // Start timer
  startTimer();
}

export function cleanupQuizView() {
  stopTimer();
}
