(() => {
  const nav = document.getElementById('nav');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const root = document.documentElement;
  const toggle = document.getElementById('theme');
  const themeColor = document.querySelector('meta[name=theme-color]');
  const showTheme = () => {
    const other = root.dataset.theme === 'light' ? 'dark' : 'light';
    toggle.setAttribute('aria-label', `Switch to ${other} theme`);
    toggle.title = `Switch to ${other} theme`;
    themeColor.content = getComputedStyle(root).getPropertyValue('--bg').trim();
  };
  toggle.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked: lasts for this visit */ }
    showTheme();
  });
  toggle.hidden = false;
  showTheme();

  document.querySelectorAll('[data-tabs]').forEach((root) => {
    const shots = [...root.querySelectorAll('.shot')];
    const list = root.querySelector('.tablist');
    const vertical = list.getAttribute('aria-orientation') === 'vertical';
    let current = 0;

    const buttons = shots.map((shot, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.textContent = shot.dataset.t;
      b.addEventListener('click', () => select(i));
      list.append(b);
      return b;
    });

    function select(i, focus) {
      current = i;
      shots.forEach((s, j) => { s.hidden = j !== i; });
      buttons.forEach((b, j) => {
        b.setAttribute('aria-selected', String(j === i));
        b.tabIndex = j === i ? 0 : -1;
      });
      if (focus) buttons[i].focus();
    }

    list.addEventListener('keydown', (e) => {
      const next = vertical ? 'ArrowDown' : 'ArrowRight';
      const prev = vertical ? 'ArrowUp' : 'ArrowLeft';
      const n = shots.length;
      if (e.key === next) select((current + 1) % n, true);
      else if (e.key === prev) select((current - 1 + n) % n, true);
      else if (e.key === 'Home') select(0, true);
      else if (e.key === 'End') select(n - 1, true);
      else return;
      e.preventDefault();
    });

    select(0);
  });
})();
