const express = require('express');
const { body } = require('express-validator');
const {
  createVendor,
  getAllVendors,
  getVendor,
  getVendorSummary,
  updateVendor,
  deleteVendor,
} = require('../controllers/vendorController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

// Validation rules
const vendorValidation = [
  body('name').trim().notEmpty().withMessage('Vendor name is required'),
  body('defaultRate').isFloat({ min: 0 }).withMessage('Default rate must be a positive number'),
  body('contactNumber').optional().trim(),
  body('address').optional().trim(),
];

// All routes require authentication
router.use(authenticateToken);

// Vendor CRUD routes
router.post('/', vendorValidation, createVendor);
router.get('/', getAllVendors);
router.get('/:id', getVendor);
router.get('/:id/summary/:month/:year', getVendorSummary);
router.put('/:id', vendorValidation, updateVendor);
router.delete('/:id', deleteVendor);

module.exports = router;
