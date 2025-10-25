require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const vendorRoutes = require('./routes/vendors');
const milkCollectionRoutes = require('./routes/milkCollections');
const vendorPaymentRoutes = require('./routes/vendorPayments');
const customerRoutes = require('./routes/customers');
const milkSalesRoutes = require('./routes/milkSales');
const customerPaymentRoutes = require('./routes/customerPayments');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/milk-collections', milkCollectionRoutes);
app.use('/api/vendor-payments', vendorPaymentRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/milk-sales', milkSalesRoutes);
app.use('/api/customer-payments', customerPaymentRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: err.message
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
