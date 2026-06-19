require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const materialRoutes = require('./routes/materialRoutes');
const estimateRoutes = require('./routes/estimateRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'vmg_estimation_secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 8
    }
  })
);

app.use(express.static(path.join(__dirname, '../frontend')));

app.use('/api/auth', authRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/estimates', estimateRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((err, req, res, next) => {
  console.error(err);

  if (err.code === 'ER_ACCESS_DENIED_ERROR') {
    return res.status(500).json({
      message: 'Database login failed. Check DB_USER and DB_PASSWORD in your .env file.'
    });
  }

  if (err.code === 'ER_BAD_DB_ERROR') {
    return res.status(500).json({
      message: 'Database not found. Import database/schema.sql before using the app.'
    });
  }

  if (err.code === 'ECONNREFUSED') {
    return res.status(500).json({
      message: 'Cannot connect to MySQL. Start MySQL and check DB_HOST in your .env file.'
    });
  }

  res.status(500).json({ message: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`VMG Estimation System running at http://localhost:${PORT}`);
});
