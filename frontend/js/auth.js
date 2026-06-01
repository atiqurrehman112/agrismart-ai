async function requireAuth() {
  if (!getToken()) {
    window.location.href = 'login.html';
    return null;
  }

  try {
    const { user } = await apiRequest('/auth/me');
    const nameTargets = document.querySelectorAll('[data-user-name]');
    nameTargets.forEach((target) => {
      target.textContent = user.fullName;
    });
    return user;
  } catch (error) {
    clearToken();
    window.location.href = 'login.html';
    return null;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const registerForm = document.getElementById('registerForm');
  const loginForm = document.getElementById('loginForm');
  const logoutButtons = document.querySelectorAll('[data-logout]');

  logoutButtons.forEach((button) => {
    button.addEventListener('click', () => {
      clearToken();
      window.location.href = 'login.html';
    });
  });

  if (registerForm) {
    registerForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const body = Object.fromEntries(new FormData(registerForm).entries());
      try {
        const data = await apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(body) });
        setToken(data.token);
        window.location.href = 'dashboard.html';
      } catch (error) {
        showAlert('authAlert', error.message);
      }
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const body = Object.fromEntries(new FormData(loginForm).entries());
      try {
        const data = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(body) });
        setToken(data.token);
        window.location.href = 'dashboard.html';
      } catch (error) {
        showAlert('authAlert', error.message);
      }
    });
  }
});
