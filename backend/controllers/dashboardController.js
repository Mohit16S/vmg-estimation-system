const pool = require('../models/db');

async function summary(req, res, next) {
  try {
    const [[today]] = await pool.query('SELECT COUNT(*) AS count FROM estimates WHERE estimate_date = CURDATE()');
    const [recent] = await pool.query(
      `SELECT e.id, e.estimate_number, e.estimate_date, e.grand_total, m.material_name
       FROM estimates e
       JOIN estimate_items i ON i.estimate_id = e.id
       JOIN materials m ON m.id = i.material_id
       ORDER BY e.created_at DESC
       LIMIT 6`
    );

    res.json({
      totalEstimatesToday: today.count,
      recentEstimates: recent
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { summary };
