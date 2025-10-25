const express = require('express');
const { body } = require('express-validator');
const {
  createVendorPayment,
  getAllVendorPayments,
  getVendorPayment,
  getVendorPayments,
  searchPaymentByReference,
  updateVendorPayment,
  deleteVendorPayment,
} = require('../controllers/vendorPaymentController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

const paymentValidation = [
  body('vendorId').isInt({ min: 1 }).withMessage('Valid vendor ID is required'),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('amount').isFloat({ min: 0 }).withMessage('Amount must be a positive number'),
  body('paymentMethod').trim().notEmpty().withMessage('Payment method is required'),
  body('reference').trim().notEmpty().withMessage('Payment reference is required'),
  body('notes').optional().trim(),
];

const updateValidation = [
  body('date').optional().isISO8601(),
  body('amount').optional().isFloat({ min: 0 }),
  body('paymentMethod').optional().trim(),
  body('reference').optional().trim(),
  body('notes').optional().trim(),
];

router.use(authenticateToken);

router.post('/', paymentValidation, createVendorPayment);
router.get('/', getAllVendorPayments);
router.get('/search/:reference', searchPaymentByReference);
router.get('/:id', getVendorPayment);
router.get('/vendor/:vendorId/:month/:year', getVendorPayments);
router.put('/:id', updateValidation, updateVendorPayment);
router.delete('/:id', deleteVendorPayment);

module.exports = router;
