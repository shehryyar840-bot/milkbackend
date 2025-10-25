const { PrismaClient } = require('@prisma/client');
const { validationResult } = require('express-validator');

const prisma = new PrismaClient();

// Create a new customer
exports.createCustomer = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, contactNumber, address, defaultRate } = req.body;
    const userId = req.user.id || req.user.userId;

    const customer = await prisma.customer.create({
      data: {
        userId,
        name,
        contactNumber,
        address,
        sellingRate: parseFloat(defaultRate),
      },
    });

    // Map sellingRate to defaultRate for frontend compatibility
    const customerResponse = {
      ...customer,
      defaultRate: customer.sellingRate,
    };

    res.status(201).json({
      message: 'Customer created successfully',
      customer: customerResponse,
    });
  } catch (error) {
    console.error('Create customer error:', error);
    res.status(500).json({ error: 'Failed to create customer' });
  }
};

// Get all customers for the authenticated user with current month summary
exports.getAllCustomers = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();

    const customers = await prisma.customer.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    // Get current month summary for each customer
    const customersWithSummary = await Promise.all(
      customers.map(async (customer) => {
        // Get total milk sold this month
        const sales = await prisma.milkSale.findMany({
          where: {
            customerId: customer.id,
            month: currentMonth,
            year: currentYear,
          },
        });

        const totalMilk = sales.reduce((sum, sale) => sum + sale.quantity, 0);
        const totalOwed = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);

        // Get total payments received this month
        const payments = await prisma.customerPayment.findMany({
          where: {
            customerId: customer.id,
            month: currentMonth,
            year: currentYear,
          },
        });

        const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0);
        const balance = totalOwed - totalPaid;

        return {
          ...customer,
          defaultRate: customer.sellingRate,
          currentMonth: {
            totalMilk,
            totalOwed,
            totalPaid,
            balance,
          },
        };
      })
    );

    res.json({ customers: customersWithSummary });
  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({ error: 'Failed to fetch customers' });
  }
};

// Get a single customer by ID
exports.getCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id || req.user.userId;

    const customer = await prisma.customer.findFirst({
      where: {
        id: parseInt(id),
        userId,
      },
    });

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const customerResponse = {
      ...customer,
      defaultRate: customer.sellingRate,
    };

    res.json({ customer: customerResponse });
  } catch (error) {
    console.error('Get customer error:', error);
    res.status(500).json({ error: 'Failed to fetch customer' });
  }
};

// Get customer summary for a specific month
exports.getCustomerSummary = async (req, res) => {
  try {
    const { id, month, year } = req.params;
    const userId = req.user.id || req.user.userId;

    const customer = await prisma.customer.findFirst({
      where: {
        id: parseInt(id),
        userId,
      },
    });

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    // Get all milk sales for the month
    const sales = await prisma.milkSale.findMany({
      where: {
        customerId: parseInt(id),
        month: parseInt(month),
        year: parseInt(year),
      },
      orderBy: { date: 'desc' },
    });

    // Get all payments for the month
    const payments = await prisma.customerPayment.findMany({
      where: {
        customerId: parseInt(id),
        month: parseInt(month),
        year: parseInt(year),
      },
      orderBy: { date: 'desc' },
    });

    const totalMilk = sales.reduce((sum, sale) => sum + sale.quantity, 0);
    const totalOwed = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0);
    const balance = totalOwed - totalPaid;

    const customerResponse = {
      ...customer,
      defaultRate: customer.sellingRate,
    };

    res.json({
      customer: customerResponse,
      month: parseInt(month),
      year: parseInt(year),
      summary: {
        totalMilk,
        totalOwed,
        totalPaid,
        balance,
      },
      sales,
      payments,
    });
  } catch (error) {
    console.error('Get customer summary error:', error);
    res.status(500).json({ error: 'Failed to fetch customer summary' });
  }
};

// Update a customer
exports.updateCustomer = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { name, contactNumber, address, defaultRate } = req.body;
    const userId = req.user.id || req.user.userId;

    // Check if customer exists and belongs to user
    const existingCustomer = await prisma.customer.findFirst({
      where: {
        id: parseInt(id),
        userId,
      },
    });

    if (!existingCustomer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const customer = await prisma.customer.update({
      where: { id: parseInt(id) },
      data: {
        name,
        contactNumber,
        address,
        sellingRate: parseFloat(defaultRate),
      },
    });

    const customerResponse = {
      ...customer,
      defaultRate: customer.sellingRate,
    };

    res.json({
      message: 'Customer updated successfully',
      customer: customerResponse,
    });
  } catch (error) {
    console.error('Update customer error:', error);
    res.status(500).json({ error: 'Failed to update customer' });
  }
};

// Delete a customer
exports.deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id || req.user.userId;

    // Check if customer exists and belongs to user
    const customer = await prisma.customer.findFirst({
      where: {
        id: parseInt(id),
        userId,
      },
    });

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    await prisma.customer.delete({
      where: { id: parseInt(id) },
    });

    res.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    console.error('Delete customer error:', error);
    res.status(500).json({ error: 'Failed to delete customer' });
  }
};
