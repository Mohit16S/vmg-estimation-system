const express = require('express');
const estimateController = require('../controllers/estimateController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.get('/', estimateController.listEstimates);
router.post('/', estimateController.createEstimate);
router.get('/:id', estimateController.getEstimate);
router.get('/:id/pdf', estimateController.downloadPdf);

module.exports = router;
