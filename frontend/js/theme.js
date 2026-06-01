(function initTheme() {
  const saved = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
})();

document.addEventListener('DOMContentLoaded', () => {
  const button = document.getElementById('themeToggle');
  if (!button) return;

  const refresh = () => {
    const theme = document.documentElement.getAttribute('data-theme') || 'light';
    button.innerHTML = theme === 'dark' ? '<i class="bi bi-sun"></i>' : '<i class="bi bi-moon"></i>';
    button.title = theme === 'dark' ? 'Light mode' : 'Dark mode';
  };

  button.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    refresh();
  });

  refresh();
});
