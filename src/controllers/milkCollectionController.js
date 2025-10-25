const { validationResult } = require('express-validator');
const prisma = require('../config/database');

// Add milk collection entry
const createMilkCollection = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { vendorId, date, quantity, ratePerKg, notes } = req.body;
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

    const collectionDate = new Date(date);
    const totalAmount = parseFloat(quantity) * parseFloat(ratePerKg);

    const milkCollection = await prisma.milkCollection.create({
      data: {
        userId,
        vendorId: parseInt(vendorId),
        date: collectionDate,
        quantity: parseFloat(quantity),
        ratePerKg: parseFloat(ratePerKg),
        totalAmount,
        notes: notes || null,
        month: collectionDate.getMonth() + 1,
        year: collectionDate.getFullYear(),
      },
      include: {
        vendor: true,
      },
    });

    res.status(201).json({
      message: 'Milk collection entry added successfully',
      milkCollection,
    });
  } catch (error) {
    console.error('Create milk collection error:', error);
    res.status(500).json({ error: 'Server error creating milk collection entry' });
  }
};

// Get all milk collections (with filters)
const getAllMilkCollections = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { vendorId, startDate, endDate, month, year } = req.query;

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

    const milkCollections = await prisma.milkCollection.findMany({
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

    res.json({ milkCollections });
  } catch (error) {
    console.error('Get milk collections error:', error);
    res.status(500).json({ error: 'Server error fetching milk collections' });
  }
};

// Get single milk collection
const getMilkCollection = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const id = parseInt(req.params.id);

    const milkCollection = await prisma.milkCollection.findFirst({
      where: {
        id,
        userId,
      },
      include: {
        vendor: true,
      },
    });

    if (!milkCollection) {
      return res.status(404).json({ error: 'Milk collection entry not found' });
    }

    res.json({ milkCollection });
  } catch (error) {
    console.error('Get milk collection error:', error);
    res.status(500).json({ error: 'Server error fetching milk collection' });
  }
};

// Get vendor's milk collections for specific month
const getVendorMilkCollections = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const vendorId = parseInt(req.params.vendorId);
    const month = parseInt(req.params.month);
    const year = parseInt(req.params.year);

    const milkCollections = await prisma.milkCollection.findMany({
      where: {
        userId,
        vendorId,
        month,
        year,
      },
      orderBy: { date: 'desc' },
    });

    const totalQuantity = milkCollections.reduce((sum, mc) => sum + mc.quantity, 0);
    const totalAmount = milkCollections.reduce((sum, mc) => sum + mc.totalAmount, 0);

    res.json({
      milkCollections,
      summary: {
        totalQuantity,
        totalAmount,
        count: milkCollections.length,
      },
    });
  } catch (error) {
    console.error('Get vendor milk collections error:', error);
    res.status(500).json({ error: 'Server error fetching vendor milk collections' });
  }
};

// Update milk collection entry
const updateMilkCollection = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const userId = req.user.id || req.user.userId;
    const id = parseInt(req.params.id);
    const { date, quantity, ratePerKg, notes } = req.body;

    const milkCollection = await prisma.milkCollection.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!milkCollection) {
      return res.status(404).json({ error: 'Milk collection entry not found' });
    }

    const updatedDate = date ? new Date(date) : milkCollection.date;
    const updatedQuantity = quantity !== undefined ? parseFloat(quantity) : milkCollection.quantity;
    const updatedRate = ratePerKg !== undefined ? parseFloat(ratePerKg) : milkCollection.ratePerKg;
    const totalAmount = updatedQuantity * updatedRate;

    const updated = await prisma.milkCollection.update({
      where: { id },
      data: {
        date: updatedDate,
        quantity: updatedQuantity,
        ratePerKg: updatedRate,
        totalAmount,
        notes: notes !== undefined ? notes : milkCollection.notes,
        month: updatedDate.getMonth() + 1,
        year: updatedDate.getFullYear(),
      },
      include: {
        vendor: true,
      },
    });

    res.json({
      message: 'Milk collection entry updated successfully',
      milkCollection: updated,
    });
  } catch (error) {
    console.error('Update milk collection error:', error);
    res.status(500).json({ error: 'Server error updating milk collection' });
  }
};

// Delete milk collection entry
const deleteMilkCollection = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const id = parseInt(req.params.id);

    const milkCollection = await prisma.milkCollection.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!milkCollection) {
      return res.status(404).json({ error: 'Milk collection entry not found' });
    }

    await prisma.milkCollection.delete({
      where: { id },
    });

    res.json({ message: 'Milk collection entry deleted successfully' });
  } catch (error) {
    console.error('Delete milk collection error:', error);
    res.status(500).json({ error: 'Server error deleting milk collection' });
  }
};

module.exports = {
  createMilkCollection,
  getAllMilkCollections,
  getMilkCollection,
  getVendorMilkCollections,
  updateMilkCollection,
  deleteMilkCollection,
};
