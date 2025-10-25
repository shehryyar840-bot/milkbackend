const express = require('express');
const { body } = require('express-validator');
const {
  createMilkCollection,
  getAllMilkCollections,
  getMilkCollection,
  getVendorMilkCollections,
  updateMilkCollection,
  deleteMilkCollection,
} = require('../controllers/milkCollectionController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

// Validation rules
const milkCollectionValidation = [
  body('vendorId').isInt({ min: 1 }).withMessage('Valid vendor ID is required'),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('quantity').isFloat({ min: 0 }).withMessage('Quantity must be a positive number'),
  body('ratePerKg').isFloat({ min: 0 }).withMessage('Rate per KG must be a positive number'),
  body('notes').optional().trim(),
];

const updateValidation = [
  body('date').optional().isISO8601().withMessage('Valid date is required'),
  body('quantity').optional().isFloat({ min: 0 }).withMessage('Quantity must be a positive number'),
  body('ratePerKg').optional().isFloat({ min: 0 }).withMessage('Rate per KG must be a positive number'),
  body('notes').optional().trim(),
];

// All routes require authentication
router.use(authenticateToken);

// Milk collection routes
router.post('/', milkCollectionValidation, createMilkCollection);
router.get('/', getAllMilkCollections);
router.get('/:id', getMilkCollection);
router.get('/vendor/:vendorId/:month/:year', getVendorMilkCollections);
router.put('/:id', updateValidation, updateMilkCollection);
router.delete('/:id', deleteMilkCollection);

module.exports = router;
