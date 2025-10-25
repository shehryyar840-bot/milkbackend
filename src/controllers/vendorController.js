const { validationResult } = require('express-validator');
const prisma = require('../config/database');

// Create vendor
const createVendor = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, contactNumber, address, defaultRate } = req.body;
    const userId = req.user.id || req.user.userId;

    const vendor = await prisma.vendor.create({
      data: {
        userId,
        name,
        contactNumber: contactNumber || null,
        address: address || null,
        defaultRate: parseFloat(defaultRate),
      },
    });

    res.status(201).json({
      message: 'Vendor created successfully',
      vendor,
    });
  } catch (error) {
    console.error('Create vendor error:', error);
    res.status(500).json({ error: 'Server error creating vendor' });
  }
};

// Get all vendors for user
const getAllVendors = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    const vendors = await prisma.vendor.findMany({
      where: { userId },
      include: {
        milkCollections: {
          where: {
            month: currentMonth,
            year: currentYear,
          },
        },
        payments: {
          where: {
            month: currentMonth,
            year: currentYear,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Calculate current month summary for each vendor
    const vendorsWithSummary = vendors.map((vendor) => {
      const totalMilk = vendor.milkCollections.reduce(
        (sum, mc) => sum + mc.quantity,
        0
      );
      const totalOwed = vendor.milkCollections.reduce(
        (sum, mc) => sum + mc.totalAmount,
        0
      );
      const totalPaid = vendor.payments.reduce((sum, p) => sum + p.amount, 0);
      const balance = totalOwed - totalPaid;

      return {
        ...vendor,
        currentMonth: {
          totalMilk,
          totalOwed,
          totalPaid,
          balance,
        },
        // Don't send full collections/payments in list view
        milkCollections: undefined,
        payments: undefined,
      };
    });

    res.json({ vendors: vendorsWithSummary });
  } catch (error) {
    console.error('Get vendors error:', error);
    res.status(500).json({ error: 'Server error fetching vendors' });
  }
};

// Get single vendor with details
const getVendor = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const vendorId = parseInt(req.params.id);
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    const vendor = await prisma.vendor.findFirst({
      where: {
        id: vendorId,
        userId,
      },
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    res.json({ vendor });
  } catch (error) {
    console.error('Get vendor error:', error);
    res.status(500).json({ error: 'Server error fetching vendor' });
  }
};

// Get vendor monthly summary
const getVendorSummary = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const vendorId = parseInt(req.params.id);
    const month = parseInt(req.params.month);
    const year = parseInt(req.params.year);

    const vendor = await prisma.vendor.findFirst({
      where: {
        id: vendorId,
        userId,
      },
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    // Get milk collections for the month
    const milkCollections = await prisma.milkCollection.findMany({
      where: {
        vendorId,
        month,
        year,
      },
      orderBy: { date: 'desc' },
    });

    // Get payments for the month
    const payments = await prisma.vendorPayment.findMany({
      where: {
        vendorId,
        month,
        year,
      },
      orderBy: { date: 'desc' },
    });

    // Calculate totals
    const totalMilk = milkCollections.reduce((sum, mc) => sum + mc.quantity, 0);
    const totalOwed = milkCollections.reduce((sum, mc) => sum + mc.totalAmount, 0);
    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
    const balance = totalOwed - totalPaid;

    res.json({
      vendor,
      summary: {
        totalMilk,
        totalOwed,
        totalPaid,
        balance,
        milkCollections,
        payments,
      },
    });
  } catch (error) {
    console.error('Get vendor summary error:', error);
    res.status(500).json({ error: 'Server error fetching vendor summary' });
  }
};

// Update vendor
const updateVendor = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const userId = req.user.id || req.user.userId;
    const vendorId = parseInt(req.params.id);
    const { name, contactNumber, address, defaultRate } = req.body;

    const vendor = await prisma.vendor.findFirst({
      where: {
        id: vendorId,
        userId,
      },
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    const updatedVendor = await prisma.vendor.update({
      where: { id: vendorId },
      data: {
        name: name || vendor.name,
        contactNumber: contactNumber !== undefined ? contactNumber : vendor.contactNumber,
        address: address !== undefined ? address : vendor.address,
        defaultRate: defaultRate ? parseFloat(defaultRate) : vendor.defaultRate,
      },
    });

    res.json({
      message: 'Vendor updated successfully',
      vendor: updatedVendor,
    });
  } catch (error) {
    console.error('Update vendor error:', error);
    res.status(500).json({ error: 'Server error updating vendor' });
  }
};

// Delete vendor
const deleteVendor = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const vendorId = parseInt(req.params.id);

    const vendor = await prisma.vendor.findFirst({
      where: {
        id: vendorId,
        userId,
      },
    });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    // Delete vendor (cascade will handle related records)
    await prisma.vendor.delete({
      where: { id: vendorId },
    });

    res.json({ message: 'Vendor deleted successfully' });
  } catch (error) {
    console.error('Delete vendor error:', error);
    res.status(500).json({ error: 'Server error deleting vendor' });
  }
};

module.exports = {
  createVendor,
  getAllVendors,
  getVendor,
  getVendorSummary,
  updateVendor,
  deleteVendor,
};
