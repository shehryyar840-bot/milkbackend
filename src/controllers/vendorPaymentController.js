const { validationResult } = require('express-validator');
const prisma = require('../config/database');

// Record vendor payment
const createVendorPayment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { vendorId, date, amount, paymentMethod, reference, notes } = req.body;
    const userId = req.user.id || req.user.userId;

    // Verify vendor belongs to user
    const vendor = await prisma.vendor.findFirst({
      where: {
        id: parseInt(vendorId),
        userId,
      },
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    const paymentDate = new Date(date);

    const payment = await prisma.vendorPayment.create({
      data: {
        userId,
        vendorId: parseInt(vendorId),
        date: paymentDate,
        amount: parseFloat(amount),
        paymentMethod,
        reference,
        notes: notes || null,
        month: paymentDate.getMonth() + 1,
        year: paymentDate.getFullYear(),
      },
      include: {
        vendor: true,
      },
    });

    res.status(201).json({
      message: 'Payment recorded successfully',
      payment,
    });
  } catch (error) {
    console.error('Create vendor payment error:', error);
    res.status(500).json({ error: 'Server error recording payment' });
  }
};

// Get all vendor payments (with filters)
const getAllVendorPayments = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { vendorId, startDate, endDate, month, year, paymentMethod } = req.query;

    let whereClause = { userId };

    if (vendorId) {
      whereClause.vendorId = parseInt(vendorId);
    }

    if (month && year) {
      whereClause.month = parseInt(month);
      whereClause.year = parseInt(year);
    } else if (startDate && endDate) {
      whereClause.date = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      };
    }

    if (paymentMethod) {
      whereClause.paymentMethod = paymentMethod;
    }

    const payments = await prisma.vendorPayment.findMany({
      where: whereClause,
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { date: 'desc' },
    });

    res.json({ payments });
  } catch (error) {
    console.error('Get vendor payments error:', error);
    res.status(500).json({ error: 'Server error fetching payments' });
  }
};

// Get single vendor payment
const getVendorPayment = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const id = parseInt(req.params.id);

    const payment = await prisma.vendorPayment.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        vendor: true,
      },
    });

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    res.json({ payment });
  } catch (error) {
    console.error('Get vendor payment error:', error);
    res.status(500).json({ error: 'Server error fetching payment' });
  }
};

// Get vendor's payments for specific month
const getVendorPayments = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const vendorId = parseInt(req.params.vendorId);
    const month = parseInt(req.params.month);
    const year = parseInt(req.params.year);

    const payments = await prisma.vendorPayment.findMany({
      where: {
        userId,
        vendorId,
        month,
        year,
      },
      orderBy: { date: 'desc' },
    });

    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);

    res.json({
      payments,
      summary: {
        totalPaid,
        count: payments.length,
      },
    });
  } catch (error) {
    console.error('Get vendor payments error:', error);
    res.status(500).json({ error: 'Server error fetching vendor payments' });
  }
};

// Search payment by reference
const searchPaymentByReference = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const reference = req.params.reference;

    const payments = await prisma.vendorPayment.findMany({
      where: {
        userId,
        reference: {
          contains: reference,
        },
      },
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { date: 'desc' },
    });

    res.json({ payments });
  } catch (error) {
    console.error('Search payment error:', error);
    res.status(500).json({ error: 'Server error searching payment' });
  }
};

// Update vendor payment
const updateVendorPayment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const userId = req.user.id || req.user.userId;
    const id = parseInt(req.params.id);
    const { date, amount, paymentMethod, reference, notes } = req.body;

    const payment = await prisma.vendorPayment.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    const updatedDate = date ? new Date(date) : payment.date;

    const updated = await prisma.vendorPayment.update({
      where: { id },
      data: {
        date: updatedDate,
        amount: amount !== undefined ? parseFloat(amount) : payment.amount,
        paymentMethod: paymentMethod || payment.paymentMethod,
        reference: reference || payment.reference,
        notes: notes !== undefined ? notes : payment.notes,
        month: updatedDate.getMonth() + 1,
        year: updatedDate.getFullYear(),
      },
      include: {
        vendor: true,
      },
    });

    res.json({
      message: 'Payment updated successfully',
      payment: updated,
    });
  } catch (error) {
    console.error('Update vendor payment error:', error);
    res.status(500).json({ error: 'Server error updating payment' });
  }
};

// Delete vendor payment
const deleteVendorPayment = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const id = parseInt(req.params.id);

    const payment = await prisma.vendorPayment.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    await prisma.vendorPayment.delete({
      where: { id },
    });

    res.json({ message: 'Payment deleted successfully' });
  } catch (error) {
    console.error('Delete vendor payment error:', error);
    res.status(500).json({ error: 'Server error deleting payment' });
  }
};

module.exports = {
  createVendorPayment,
  getAllVendorPayments,
  getVendorPayment,
  getVendorPayments,
  searchPaymentByReference,
  updateVendorPayment,
  deleteVendorPayment,
};
