const bcrypt = require('bcryptjs');

const defaultUsername = process.env.ADMIN_USERNAME || 'admin';
const defaultPassword = process.env.ADMIN_PASSWORD || 'admin123';
const passwordHash = process.env.ADMIN_PASSWORD_HASH || bcrypt.hashSync(defaultPassword, 10);

async function login(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  const usernameMatches = username === defaultUsername;
  const passwordMatches = await bcrypt.compare(password, passwordHash);

  if (!usernameMatches || !passwordMatches) {
    return res.status(401).json({ message: 'Invalid username or password' });
  }

  req.session.user = { username };
  return res.json({ message: 'Login successful', user: { username } });
}

function logout(req, res) {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ message: 'Logged out' });
  });
}

function me(req, res) {
  if (!req.session.user) {
    return res.status(401).json({ message: 'Not logged in' });
  }

  return res.json({ user: req.session.user });
}

module.exports = { login, logout, me };
