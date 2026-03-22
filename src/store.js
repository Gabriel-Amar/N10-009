// ─── State Management ─────────────────────────────────────────────
const STORAGE_KEY = 'n10009_quiz_state';
const SETTINGS_KEY = 'n10009_settings';

const defaultSettings = () => ({
  darkMode: false,
  quizMode: 'study', // 'study' | 'exam'
  shuffle: false,
  timerEnabled: false,
});

const defaultState = () => ({
  started: false,
  currentIndex: 0,
  answers: {},          // { questionNumber: 'A' | 'B' | ... | null }
  bookmarks: [],        // [questionNumber, ...]
  confidence: {},       // { questionNumber: true }  (flagged "not sure")
  scratchpad: {},       // { questionNumber: 'notes...' }
  reviewed: {},         // { questionNumber: true }  (simulation questions)
  questionOrder: [],    // ordered question numbers
  timerRemaining: 90 * 60, // seconds
  finished: false,
});

let _state = defaultState();
let _settings = defaultSettings();
let _questions = [];
let _questionsMap = {};  // questionNumber -> question object
let _listeners = [];

export const store = {
  // ─ Getters ──────────────────────────────────
  get state() { return _state; },
  get settings() { return _settings; },
  get questions() { return _questions; },
  get questionsMap() { return _questionsMap; },

  get currentQuestion() {
    const qNum = _state.questionOrder[_state.currentIndex];
    return _questionsMap[qNum] || null;
  },

  get totalQuestions() {
    return _state.questionOrder.length;
  },

  get scoreableQuestions() {
    return _state.questionOrder.filter(qn => {
      const q = _questionsMap[qn];
      return q && q.correct_answer !== null && q.options.length > 0;
    });
  },

  get score() {
    let correct = 0;
    for (const qn of this.scoreableQuestions) {
      if (_state.answers[qn] === _questionsMap[qn].correct_answer) {
        correct++;
      }
    }
    return correct;
  },

  get incorrectQuestions() {
    return this.scoreableQuestions.filter(qn =>
      _state.answers[qn] && _state.answers[qn] !== _questionsMap[qn].correct_answer
    );
  },

  get notSureQuestions() {
    return Object.keys(_state.confidence).filter(qn => _state.confidence[qn]).map(Number);
  },

  get simulationQuestions() {
    return _state.questionOrder.filter(qn => {
      const q = _questionsMap[qn];
      return q && q.correct_answer === null;
    });
  },

  get hasSavedState() {
    return !!localStorage.getItem(STORAGE_KEY);
  },

  isSimulation(q) {
    return q && q.correct_answer === null && q.options.length === 0;
  },

  // ─ Data Loading ──────────────────────────────
  async loadQuestions() {
    const res = await fetch('/N10-009.json');
    _questions = await res.json();
    _questionsMap = {};
    for (const q of _questions) {
      _questionsMap[q.question_number] = q;
    }
  },

  // ─ Settings ──────────────────────────────────
  loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) _settings = { ...defaultSettings(), ...JSON.parse(raw) };
    } catch { /* ignore */ }
    this._applyDarkMode();
  },

  updateSettings(partial) {
    _settings = { ..._settings, ...partial };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(_settings));
    this._applyDarkMode();
    this._notify();
  },

  _applyDarkMode() {
    document.documentElement.classList.toggle('dark', _settings.darkMode);
  },

  // ─ Quiz Lifecycle ────────────────────────────
  startQuiz() {
    _state = defaultState();
    _state.started = true;

    const order = _questions.map(q => q.question_number);
    if (_settings.shuffle) {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    }
    _state.questionOrder = order;
    _state.timerRemaining = 90 * 60;
    this._save();
    this._notify();
  },

  resumeQuiz() {
    this._load();
    this._notify();
  },

  finishQuiz() {
    _state.finished = true;
    this._save();
    this._notify();
  },

  resetQuiz() {
    localStorage.removeItem(STORAGE_KEY);
    _state = defaultState();
    this._notify();
  },

  // ─ Navigation ────────────────────────────────
  goToIndex(index) {
    if (index >= 0 && index < _state.questionOrder.length) {
      _state.currentIndex = index;
      this._save();
      this._notify();
    }
  },

  nextQuestion() {
    if (_state.currentIndex < _state.questionOrder.length - 1) {
      _state.currentIndex++;
      this._save();
      this._notify();
    }
  },

  prevQuestion() {
    if (_state.currentIndex > 0) {
      _state.currentIndex--;
      this._save();
      this._notify();
    }
  },

  jumpToQuestion(questionNumber) {
    const idx = _state.questionOrder.indexOf(questionNumber);
    if (idx !== -1) {
      this.goToIndex(idx);
      return true;
    }
    return false;
  },

  // ─ Answering ─────────────────────────────────
  setAnswer(questionNumber, answer) {
    _state.answers[questionNumber] = answer;
    this._save();
    this._notify();
  },

  // ─ Bookmarks ─────────────────────────────────
  toggleBookmark(questionNumber) {
    const idx = _state.bookmarks.indexOf(questionNumber);
    if (idx === -1) {
      _state.bookmarks.push(questionNumber);
    } else {
      _state.bookmarks.splice(idx, 1);
    }
    this._save();
    this._notify();
  },

  isBookmarked(questionNumber) {
    return _state.bookmarks.includes(questionNumber);
  },

  // ─ Confidence ────────────────────────────────
  toggleConfidence(questionNumber) {
    _state.confidence[questionNumber] = !_state.confidence[questionNumber];
    this._save();
    this._notify();
  },

  // ─ Scratchpad ────────────────────────────────
  setScratchpad(questionNumber, text) {
    _state.scratchpad[questionNumber] = text;
    this._save();
  },

  // ─ Reviewed (simulation) ─────────────────────
  markReviewed(questionNumber) {
    _state.reviewed[questionNumber] = true;
    this._save();
    this._notify();
  },

  // ─ Timer ─────────────────────────────────────
  tickTimer() {
    if (_state.timerRemaining > 0) {
      _state.timerRemaining--;
      this._save();
      this._notify();
    }
  },

  // ─ Persistence ───────────────────────────────
  _save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(_state));
  },

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) _state = { ...defaultState(), ...JSON.parse(raw) };
    } catch { /* ignore */ }
  },

  // ─ Pub/Sub ───────────────────────────────────
  subscribe(fn) {
    _listeners.push(fn);
    return () => { _listeners = _listeners.filter(l => l !== fn); };
  },

  _notify() {
    for (const fn of _listeners) fn(_state);
  },
};
