const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Get dashboard statistics
exports.getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();

    // Today's milk collections from vendors
    const todayCollections = await prisma.milkCollection.findMany({
      where: {
        userId,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    const todayCollectedKg = todayCollections.reduce((sum, col) => sum + col.quantity, 0);
    const todayCollectionAmount = todayCollections.reduce((sum, col) => sum + col.totalAmount, 0);

    // Today's milk sales to customers
    const todaySales = await prisma.milkSale.findMany({
      where: {
        userId,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    const todaySoldKg = todaySales.reduce((sum, sale) => sum + sale.quantity, 0);
    const todaySalesAmount = todaySales.reduce((sum, sale) => sum + sale.totalAmount, 0);

    // This month's collections
    const monthCollections = await prisma.milkCollection.findMany({
      where: {
        userId,
        month: currentMonth,
        year: currentYear,
      },
    });

    const monthCollectedKg = monthCollections.reduce((sum, col) => sum + col.quantity, 0);
    const monthCollectionAmount = monthCollections.reduce((sum, col) => sum + col.totalAmount, 0);

    // This month's sales
    const monthSales = await prisma.milkSale.findMany({
      where: {
        userId,
        month: currentMonth,
        year: currentYear,
      },
    });

    const monthSoldKg = monthSales.reduce((sum, sale) => sum + sale.quantity, 0);
    const monthSalesAmount = monthSales.reduce((sum, sale) => sum + sale.totalAmount, 0);

    // This month's vendor payments
    const monthVendorPayments = await prisma.vendorPayment.findMany({
      where: {
        userId,
        month: currentMonth,
        year: currentYear,
      },
    });

    const monthPaidToVendors = monthVendorPayments.reduce((sum, payment) => sum + payment.amount, 0);

    // This month's customer payments
    const monthCustomerPayments = await prisma.customerPayment.findMany({
      where: {
        userId,
        month: currentMonth,
        year: currentYear,
      },
    });

    const monthReceivedFromCustomers = monthCustomerPayments.reduce((sum, payment) => sum + payment.amount, 0);

    // Calculate balances
    const vendorsPendingPayment = monthCollectionAmount - monthPaidToVendors; // How much we owe vendors
    const customersPendingPayment = monthSalesAmount - monthReceivedFromCustomers; // How much customers owe us

    // Profit/Loss calculation (only on sold milk)
    // Calculate average buying rate per kg
    const avgBuyingRate = monthCollectedKg > 0 ? monthCollectionAmount / monthCollectedKg : 0;
    const todayAvgBuyingRate = todayCollectedKg > 0 ? todayCollectionAmount / todayCollectedKg : 0;

    // Profit = Revenue - (Cost basis of sold quantity)
    const costOfSoldMilkMonth = monthSoldKg * avgBuyingRate;
    const costOfSoldMilkToday = todaySoldKg * todayAvgBuyingRate;

    const monthProfit = monthSalesAmount - costOfSoldMilkMonth;
    const todayProfit = todaySalesAmount - costOfSoldMilkToday;

    // Inventory value (unsold milk)
    const monthInventoryKg = monthCollectedKg - monthSoldKg;
    const monthInventoryValue = monthInventoryKg * avgBuyingRate;

    const todayInventoryKg = todayCollectedKg - todaySoldKg;
    const todayInventoryValue = todayInventoryKg * todayAvgBuyingRate;

    // Count totals
    const totalVendors = await prisma.vendor.count({ where: { userId } });
    const totalCustomers = await prisma.customer.count({ where: { userId } });

    // Recent activity (last 5 transactions)
    const recentCollections = await prisma.milkCollection.findMany({
      where: { userId },
      include: {
        vendor: {
          select: {
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 3,
    });

    const recentSales = await prisma.milkSale.findMany({
      where: { userId },
      include: {
        customer: {
          select: {
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 3,
    });

    res.json({
      today: {
        collectedKg: todayCollectedKg,
        collectionAmount: todayCollectionAmount,
        soldKg: todaySoldKg,
        salesAmount: todaySalesAmount,
        profit: todayProfit,
        inventoryKg: todayInventoryKg,
        inventoryValue: todayInventoryValue,
        avgBuyingRate: todayAvgBuyingRate,
      },
      thisMonth: {
        collectedKg: monthCollectedKg,
        collectionAmount: monthCollectionAmount,
        soldKg: monthSoldKg,
        salesAmount: monthSalesAmount,
        paidToVendors: monthPaidToVendors,
        receivedFromCustomers: monthReceivedFromCustomers,
        profit: monthProfit,
        inventoryKg: monthInventoryKg,
        inventoryValue: monthInventoryValue,
        avgBuyingRate: avgBuyingRate,
      },
      balances: {
        vendorsPending: vendorsPendingPayment, // We owe this to vendors
        customersPending: customersPendingPayment, // Customers owe this to us
      },
      totals: {
        vendors: totalVendors,
        customers: totalCustomers,
      },
      recentActivity: {
        collections: recentCollections.map(col => ({
          id: col.id,
          type: 'collection',
          vendorName: col.vendor.name,
          quantity: col.quantity,
          amount: col.totalAmount,
          date: col.date,
        })),
        sales: recentSales.map(sale => ({
          id: sale.id,
          type: 'sale',
          customerName: sale.customer.name,
          quantity: sale.quantity,
          amount: sale.totalAmount,
          date: sale.date,
        })),
      },
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard statistics' });
  }
};
