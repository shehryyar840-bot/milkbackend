const express = require('express');
const { body } = require('express-validator');
const {
  createMilkSale,
  getAllMilkSales,
  getMilkSale,
  updateMilkSale,
  deleteMilkSale,
} = require('../controllers/milkSaleController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Validation rules
const milkSaleValidation = [
  body('customerId').isInt().withMessage('Valid customer ID is required'),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('quantity')
    .isFloat({ min: 0.01 })
    .withMessage('Quantity must be a positive number'),
  body('ratePerKg')
    .isFloat({ min: 0.01 })
    .withMessage('Rate per KG must be a positive number'),
];

// All routes require authentication
router.use(authMiddleware);

// Create a new milk sale
router.post('/', milkSaleValidation, createMilkSale);

// Get all milk sales (with optional filters)
router.get('/', getAllMilkSales);

// Get a single milk sale
router.get('/:id', getMilkSale);

// Update a milk sale
router.put('/:id', milkSaleValidation, updateMilkSale);

// Delete a milk sale
router.delete('/:id', deleteMilkSale);

module.exports = router;
