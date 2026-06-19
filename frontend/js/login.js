const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginError.classList.add('hidden');

  try {
    await api.post('/api/auth/login', {
      username: document.getElementById('username').value.trim(),
      password: document.getElementById('password').value
    });
    location.href = '/dashboard.html';
  } catch (err) {
    loginError.textContent = err.message;
    loginError.classList.remove('hidden');
  }
});
