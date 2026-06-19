const pool = require('../models/db');

function materialPayload(body) {
  return {
    material_name: String(body.material_name || '').trim(),
    category: String(body.category || '').trim(),
    standard_rate: Number(body.standard_rate || 0),
    minimum_rate: Number(body.minimum_rate || 0),
    slab_length_inches: Number(body.slab_length_inches || 0),
    slab_width_inches: Number(body.slab_width_inches || 0)
  };
}

function validateMaterial(material) {
  if (!material.material_name || !material.category) return 'Material name and category are required';
  if (material.standard_rate <= 0) return 'Standard rate must be greater than zero';
  if (material.minimum_rate < 0) return 'Minimum rate cannot be negative';
  if (material.minimum_rate > material.standard_rate) return 'Minimum rate cannot exceed standard rate';
  if (material.slab_length_inches <= 0 || material.slab_width_inches <= 0) return 'Slab dimensions must be greater than zero';
  return null;
}

async function listMaterials(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM materials ORDER BY material_name ASC');
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function createMaterial(req, res, next) {
  try {
    const material = materialPayload(req.body);
    const error = validateMaterial(material);
    if (error) return res.status(400).json({ message: error });

    const [result] = await pool.query('INSERT INTO materials SET ?', material);
    res.status(201).json({ id: result.insertId, ...material });
  } catch (err) {
    next(err);
  }
}

async function updateMaterial(req, res, next) {
  try {
    const material = materialPayload(req.body);
    const error = validateMaterial(material);
    if (error) return res.status(400).json({ message: error });

    const [result] = await pool.query('UPDATE materials SET ? WHERE id = ?', [material, req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Material not found' });

    res.json({ id: Number(req.params.id), ...material });
  } catch (err) {
    next(err);
  }
}

async function deleteMaterial(req, res, next) {
  try {
    const [result] = await pool.query('DELETE FROM materials WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Material not found' });

    res.json({ message: 'Material deleted' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ message: 'This material is used in estimates and cannot be deleted' });
    }
    next(err);
  }
}

module.exports = { listMaterials, createMaterial, updateMaterial, deleteMaterial };
