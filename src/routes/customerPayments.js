const express = require('express');
const { body } = require('express-validator');
const {
  createCustomerPayment,
  getAllCustomerPayments,
  getCustomerPayment,
  updateCustomerPayment,
  deleteCustomerPayment,
} = require('../controllers/customerPaymentController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Validation rules
const customerPaymentValidation = [
  body('customerId').isInt().withMessage('Valid customer ID is required'),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Amount must be a positive number'),
  body('paymentMethod').trim().notEmpty().withMessage('Payment method is required'),
  body('reference').trim().notEmpty().withMessage('Payment reference is required'),
];

// All routes require authentication
router.use(authMiddleware);

// Create a new customer payment
router.post('/', customerPaymentValidation, createCustomerPayment);

// Get all customer payments (with optional filters)
router.get('/', getAllCustomerPayments);

// Get a single customer payment
router.get('/:id', getCustomerPayment);

// Update a customer payment
router.put('/:id', customerPaymentValidation, updateCustomerPayment);

// Delete a customer payment
router.delete('/:id', deleteCustomerPayment);

module.exports = router;
