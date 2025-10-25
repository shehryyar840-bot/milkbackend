const { PrismaClient } = require('@prisma/client');
const { validationResult } = require('express-validator');

const prisma = new PrismaClient();

// Create a new milk sale
exports.createMilkSale = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { customerId, date, quantity, ratePerKg, notes } = req.body;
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

    const saleDate = new Date(date);
    const totalAmount = parseFloat(quantity) * parseFloat(ratePerKg);

    const milkSale = await prisma.milkSale.create({
      data: {
        userId,
        customerId: parseInt(customerId),
        date: saleDate,
        quantity: parseFloat(quantity),
        ratePerKg: parseFloat(ratePerKg),
        totalAmount,
        notes,
        month: saleDate.getMonth() + 1,
        year: saleDate.getFullYear(),
      },
    });

    res.status(201).json({
      message: 'Milk sale recorded successfully',
      sale: milkSale,
    });
  } catch (error) {
    console.error('Create milk sale error:', error);
    res.status(500).json({ error: 'Failed to record milk sale' });
  }
};

// Get all milk sales with optional filters
exports.getAllMilkSales = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { customerId, month, year, startDate, endDate } = req.query;

    const where = { userId };

    if (customerId) {
      where.customerId = parseInt(customerId);
    }

    if (month && year) {
      where.month = parseInt(month);
      where.year = parseInt(year);
    }

    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      };
    }

    const sales = await prisma.milkSale.findMany({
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

    res.json({ sales });
  } catch (error) {
    console.error('Get milk sales error:', error);
    res.status(500).json({ error: 'Failed to fetch milk sales' });
  }
};

// Get a single milk sale
exports.getMilkSale = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id || req.user.userId;

    const sale = await prisma.milkSale.findFirst({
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

    if (!sale) {
      return res.status(404).json({ error: 'Milk sale not found' });
    }

    res.json({ sale });
  } catch (error) {
    console.error('Get milk sale error:', error);
    res.status(500).json({ error: 'Failed to fetch milk sale' });
  }
};

// Update a milk sale
exports.updateMilkSale = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { date, quantity, ratePerKg, notes } = req.body;
    const userId = req.user.id || req.user.userId;

    // Check if sale exists and belongs to user
    const existingSale = await prisma.milkSale.findFirst({
      where: {
        id: parseInt(id),
        userId,
      },
    });

    if (!existingSale) {
      return res.status(404).json({ error: 'Milk sale not found' });
    }

    const saleDate = new Date(date);
    const totalAmount = parseFloat(quantity) * parseFloat(ratePerKg);

    const sale = await prisma.milkSale.update({
      where: { id: parseInt(id) },
      data: {
        date: saleDate,
        quantity: parseFloat(quantity),
        ratePerKg: parseFloat(ratePerKg),
        totalAmount,
        notes,
        month: saleDate.getMonth() + 1,
        year: saleDate.getFullYear(),
      },
    });

    res.json({
      message: 'Milk sale updated successfully',
      sale,
    });
  } catch (error) {
    console.error('Update milk sale error:', error);
    res.status(500).json({ error: 'Failed to update milk sale' });
  }
};

// Delete a milk sale
exports.deleteMilkSale = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id || req.user.userId;

    // Check if sale exists and belongs to user
    const sale = await prisma.milkSale.findFirst({
      where: {
        id: parseInt(id),
        userId,
      },
    });

    if (!sale) {
      return res.status(404).json({ error: 'Milk sale not found' });
    }

    await prisma.milkSale.delete({
      where: { id: parseInt(id) },
    });

    res.json({ message: 'Milk sale deleted successfully' });
  } catch (error) {
    console.error('Delete milk sale error:', error);
    res.status(500).json({ error: 'Failed to delete milk sale' });
  }
};
