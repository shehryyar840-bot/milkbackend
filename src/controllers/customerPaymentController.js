const { PrismaClient } = require('@prisma/client');
const { validationResult } = require('express-validator');

const prisma = new PrismaClient();

// Create a new customer payment
exports.createCustomerPayment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { customerId, date, amount, paymentMethod, reference, notes } = req.body;
    const userId = req.user.id || req.user.userId;

    // Verify customer belongs to user
    const customer = await prisma.customer.findFirst({
      where: {
        id: parseInt(customerId),
        userId,
      },
    });

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const paymentDate = new Date(date);

    const payment = await prisma.customerPayment.create({
      data: {
        userId,
        customerId: parseInt(customerId),
        date: paymentDate,
        amount: parseFloat(amount),
        paymentMethod,
        reference,
        notes,
        month: paymentDate.getMonth() + 1,
        year: paymentDate.getFullYear(),
      },
    });

    res.status(201).json({
      message: 'Customer payment recorded successfully',
      payment,
    });
  } catch (error) {
    console.error('Create customer payment error:', error);
    res.status(500).json({ error: 'Failed to record customer payment' });
  }
};

// Get all customer payments with optional filters
exports.getAllCustomerPayments = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { customerId, month, year, reference } = req.query;

    const where = { userId };

    if (customerId) {
      where.customerId = parseInt(customerId);
    }

    if (month && year) {
      where.month = parseInt(month);
      where.year = parseInt(year);
    }

    if (reference) {
      where.reference = {
        contains: reference,
        mode: 'insensitive',
      };
    }

    const payments = await prisma.customerPayment.findMany({
      where,
      include: {
        customer: {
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
    console.error('Get customer payments error:', error);
    res.status(500).json({ error: 'Failed to fetch customer payments' });
  }
};

// Get a single customer payment
exports.getCustomerPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id || req.user.userId;

    const payment = await prisma.customerPayment.findFirst({
      where: {
        id: parseInt(id),
        userId,
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!payment) {
      return res.status(404).json({ error: 'Customer payment not found' });
    }

    res.json({ payment });
  } catch (error) {
    console.error('Get customer payment error:', error);
    res.status(500).json({ error: 'Failed to fetch customer payment' });
  }
};

// Update a customer payment
exports.updateCustomerPayment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { date, amount, paymentMethod, reference, notes } = req.body;
    const userId = req.user.id || req.user.userId;

    // Check if payment exists and belongs to user
    const existingPayment = await prisma.customerPayment.findFirst({
      where: {
        id: parseInt(id),
        userId,
      },
    });

    if (!existingPayment) {
      return res.status(404).json({ error: 'Customer payment not found' });
    }

    const paymentDate = new Date(date);

    const payment = await prisma.customerPayment.update({
      where: { id: parseInt(id) },
      data: {
        date: paymentDate,
        amount: parseFloat(amount),
        paymentMethod,
        reference,
        notes,
        month: paymentDate.getMonth() + 1,
        year: paymentDate.getFullYear(),
      },
    });

    res.json({
      message: 'Customer payment updated successfully',
      payment,
    });
  } catch (error) {
    console.error('Update customer payment error:', error);
    res.status(500).json({ error: 'Failed to update customer payment' });
  }
};

// Delete a customer payment
exports.deleteCustomerPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id || req.user.userId;

    // Check if payment exists and belongs to user
    const payment = await prisma.customerPayment.findFirst({
      where: {
        id: parseInt(id),
        userId,
      },
    });

    if (!payment) {
      return res.status(404).json({ error: 'Customer payment not found' });
    }

    await prisma.customerPayment.delete({
      where: { id: parseInt(id) },
    });

    res.json({ message: 'Customer payment deleted successfully' });
  } catch (error) {
    console.error('Delete customer payment error:', error);
    res.status(500).json({ error: 'Failed to delete customer payment' });
  }
};
