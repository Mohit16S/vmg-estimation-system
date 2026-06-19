const PDFDocument = require('pdfkit');
const pool = require('../models/db');

const GST_RATE = 0.18;

function roundMoney(value) {
  return Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
}

function normalizeItem(input) {
  return {
    material_id: Number(input.material_id),
    calculation_type: input.calculation_type,
    direct_area: Number(input.direct_area || 0),
    length_inches: input.length_inches === '' ? null : Number(input.length_inches || 0),
    width_inches: input.width_inches === '' ? null : Number(input.width_inches || 0),
    quantity: input.quantity === '' ? null : Number(input.quantity || 0),
    running_feet: input.running_feet === '' ? null : Number(input.running_feet || 0),
    running_width_feet: input.running_width_feet === '' ? null : Number(input.running_width_feet || 0),
    final_rate: Number(input.final_rate || 0)
  };
}

function calculateArea(item) {
  if (item.calculation_type === 'direct_area') {
    return item.direct_area;
  }

  if (item.calculation_type === 'dimensions') {
    return (item.length_inches * item.width_inches * item.quantity) / 144;
  }

  if (item.calculation_type === 'running_feet') {
    return item.running_feet * item.running_width_feet;
  }

  return 0;
}

function validateItem(item) {
  if (!item.material_id) return 'Material is required';
  if (!['direct_area', 'dimensions', 'running_feet'].includes(item.calculation_type)) return 'Invalid calculation type';
  if (item.final_rate <= 0) return 'Final rate must be greater than zero';

  if (item.calculation_type === 'direct_area' && item.direct_area <= 0) return 'Area must be greater than zero';
  if (item.calculation_type === 'dimensions') {
    if (item.length_inches <= 0 || item.width_inches <= 0 || item.quantity <= 0) {
      return 'Length, width, and quantity must be greater than zero';
    }
  }
  if (item.calculation_type === 'running_feet') {
    if (item.running_feet <= 0 || item.running_width_feet <= 0) {
      return 'Running feet and width must be greater than zero';
    }
  }

  return null;
}

function estimateNumber() {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0')
  ].join('');

  return `VMG-${stamp}-${Math.floor(Math.random() * 900 + 100)}`;
}

async function createEstimate(req, res, next) {
  const connection = await pool.getConnection();

  try {
    const item = normalizeItem(req.body.item || {});
    const validationError = validateItem(item);
    if (validationError) return res.status(400).json({ message: validationError });

    const [[material]] = await connection.query('SELECT * FROM materials WHERE id = ?', [item.material_id]);
    if (!material) return res.status(404).json({ message: 'Material not found' });

    const calculatedArea = roundMoney(calculateArea(item));
    const slabArea = roundMoney((material.slab_length_inches * material.slab_width_inches) / 144);
    const slabsRequired = Math.ceil(calculatedArea / slabArea);
    const amount = roundMoney(calculatedArea * item.final_rate);
    const transportCharge = roundMoney(req.body.transport_charge);
    const loadingCharge = roundMoney(req.body.loading_charge);
    const unloadingCharge = roundMoney(req.body.unloading_charge);
    const subtotal = amount;
    const gstAmount = roundMoney(subtotal * GST_RATE);
    const grandTotal = roundMoney(subtotal + gstAmount + transportCharge + loadingCharge + unloadingCharge);
    const today = new Date().toISOString().slice(0, 10);

    await connection.beginTransaction();

    const [estimateResult] = await connection.query(
      `INSERT INTO estimates
        (estimate_number, estimate_date, subtotal, gst_amount, transport_charge, loading_charge, unloading_charge, grand_total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [estimateNumber(), today, subtotal, gstAmount, transportCharge, loadingCharge, unloadingCharge, grandTotal]
    );

    await connection.query(
      `INSERT INTO estimate_items
        (estimate_id, material_id, calculation_type, length_inches, width_inches, quantity, running_feet,
         calculated_area, slab_area, slabs_required, standard_rate, final_rate, amount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        estimateResult.insertId,
        item.material_id,
        item.calculation_type,
        item.length_inches,
        item.calculation_type === 'running_feet' ? item.running_width_feet * 12 : item.width_inches,
        item.quantity,
        item.running_feet,
        calculatedArea,
        slabArea,
        slabsRequired,
        material.standard_rate,
        item.final_rate,
        amount
      ]
    );

    await connection.commit();

    req.params.id = estimateResult.insertId;
    return getEstimate(req, res, next);
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

async function listEstimates(req, res, next) {
  try {
    const { estimateNumber: number, material, date } = req.query;
    const params = [];
    const where = [];

    if (number) {
      where.push('e.estimate_number LIKE ?');
      params.push(`%${number}%`);
    }
    if (material) {
      where.push('m.material_name LIKE ?');
      params.push(`%${material}%`);
    }
    if (date) {
      where.push('e.estimate_date = ?');
      params.push(date);
    }

    const sql = `
      SELECT e.id, e.estimate_number, e.estimate_date, e.grand_total,
             i.calculated_area, i.final_rate, m.material_name
      FROM estimates e
      JOIN estimate_items i ON i.estimate_id = e.id
      JOIN materials m ON m.id = i.material_id
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY e.created_at DESC
      LIMIT 250
    `;

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function getEstimate(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT e.id AS id, e.estimate_number, e.estimate_date, e.subtotal, e.gst_amount,
              e.transport_charge, e.loading_charge, e.unloading_charge, e.grand_total,
              e.created_at, i.id AS item_id, i.estimate_id, i.material_id, i.calculation_type,
              i.length_inches, i.width_inches, i.quantity, i.running_feet, i.calculated_area,
              i.slab_area, i.slabs_required, i.standard_rate, i.final_rate, i.amount,
              m.material_name, m.category, m.minimum_rate
       FROM estimates e
       JOIN estimate_items i ON i.estimate_id = e.id
       JOIN materials m ON m.id = i.material_id
       WHERE e.id = ?`,
      [req.params.id]
    );

    if (!rows.length) return res.status(404).json({ message: 'Estimate not found' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function downloadPdf(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT e.id AS id, e.estimate_number, e.estimate_date, e.subtotal, e.gst_amount,
              e.transport_charge, e.loading_charge, e.unloading_charge, e.grand_total,
              i.id AS item_id, i.estimate_id, i.material_id, i.calculation_type,
              i.length_inches, i.width_inches, i.quantity, i.running_feet, i.calculated_area,
              i.slab_area, i.slabs_required, i.standard_rate, i.final_rate, i.amount,
              m.material_name, m.category
       FROM estimates e
       JOIN estimate_items i ON i.estimate_id = e.id
       JOIN materials m ON m.id = i.material_id
       WHERE e.id = ?`,
      [req.params.id]
    );

    if (!rows.length) return res.status(404).json({ message: 'Estimate not found' });
    const estimate = rows[0];

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${estimate.estimate_number}.pdf"`);

    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    doc.pipe(res);

    doc.fontSize(22).text('VMG Marbles & Granite', { align: 'center' });
    doc.moveDown(0.4);
    doc.fontSize(11).fillColor('#555').text('Professional Marble & Granite Estimate', { align: 'center' });
    doc.moveDown(1.5);

    doc.fillColor('#111').fontSize(12);
    doc.text(`Estimate Number: ${estimate.estimate_number}`);
    doc.text(`Date: ${new Date(estimate.estimate_date).toLocaleDateString('en-IN')}`);
    doc.moveDown(1);

    doc.fontSize(14).text('Material Details', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Material: ${estimate.material_name}`);
    doc.text(`Category: ${estimate.category}`);
    doc.text(`Area Required: ${estimate.calculated_area} sqft`);
    doc.text(`Slab Area: ${estimate.slab_area} sqft`);
    doc.text(`Slabs Required: ${estimate.slabs_required}`);
    doc.moveDown(1);

    doc.fontSize(14).text('Pricing', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Rate: Rs. ${Number(estimate.final_rate).toFixed(2)} / sqft`);
    doc.text(`Amount: Rs. ${Number(estimate.amount).toFixed(2)}`);
    doc.text(`GST @ 18%: Rs. ${Number(estimate.gst_amount).toFixed(2)}`);
    doc.text(`Transport Charge: Rs. ${Number(estimate.transport_charge).toFixed(2)}`);
    doc.text(`Loading Charge: Rs. ${Number(estimate.loading_charge).toFixed(2)}`);
    doc.text(`Unloading Charge: Rs. ${Number(estimate.unloading_charge).toFixed(2)}`);
    doc.moveDown(1);
    doc.fontSize(16).text(`Grand Total: Rs. ${Number(estimate.grand_total).toFixed(2)}`, { align: 'right' });

    doc.moveDown(2);
    doc.fontSize(9).fillColor('#666').text('This is a system-generated estimate. Final billing may vary after site measurement and material availability confirmation.');
    doc.end();
  } catch (err) {
    next(err);
  }
}

module.exports = { createEstimate, listEstimates, getEstimate, downloadPdf };
