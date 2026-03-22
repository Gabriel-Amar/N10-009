// ─── Simple hash-based router ─────────────────────────────────────
let _routes = {};
let _currentView = null;

export const router = {
  register(hash, renderFn) {
    _routes[hash] = renderFn;
  },

  start(container) {
    const render = () => {
      const hash = window.location.hash || '#/';
      const route = _routes[hash] || _routes['#/'];
      if (route) {
        _currentView = hash;
        container.innerHTML = '';
        route(container);
      }
    };

    window.addEventListener('hashchange', render);
    render();
  },

  navigate(hash) {
    window.location.hash = hash;
  },

  get current() {
    return _currentView;
  }
};
