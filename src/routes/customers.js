const express = require('express');
const { body } = require('express-validator');
const {
  createCustomer,
  getAllCustomers,
  getCustomer,
  getCustomerSummary,
  updateCustomer,
  deleteCustomer,
} = require('../controllers/customerController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Validation rules
const customerValidation = [
  body('name').trim().notEmpty().withMessage('Customer name is required'),
  body('defaultRate')
    .isFloat({ min: 0.01 })
    .withMessage('Default rate must be a positive number'),
];

// All routes require authentication
router.use(authMiddleware);

// Create a new customer
router.post('/', customerValidation, createCustomer);

// Get all customers
router.get('/', getAllCustomers);

// Get a single customer
router.get('/:id', getCustomer);

// Get customer summary for a specific month
router.get('/:id/summary/:month/:year', getCustomerSummary);

// Update a customer
router.put('/:id', customerValidation, updateCustomer);

// Delete a customer
router.delete('/:id', deleteCustomer);

module.exports = router;
