require('dotenv').config({ quiet: true });

const fs = require('fs');
const path = require('path');

const renderPasswordResetEmail = require('../emails/password-reset');
const renderPasswordChangedEmail = require('../emails/password-changed');
const renderOrderConfirmationEmail = require('../emails/order-confirmation');
const renderOrderStatusEmail = require('../emails/order-status');
const renderWelcomeEmail = require('../emails/welcome');

const previewDir = path.join(__dirname, '..', 'outbox', 'preview');
fs.mkdirSync(previewDir, { recursive: true });

const sampleOrder = {
  orderNumber: '#ZGV-4A9F2C',
  trackingNumber: 'ZGV-20261214-4A9F2C',
  customerName: 'Kwame Mensah',
  customerEmail: 'kwame@example.com',
  estimatedDelivery: 'Monday, 14 December 2026',
  paymentMethod: 'momo',
  subtotal: 1250,
  discount: 125,
  shippingCost: 0,
  tax: 112.5,
  total: 1237.5,
  shippingAddress: {
    street: '14 Cantonments Road',
    city: 'Accra',
    region: 'Greater Accra',
    country: 'Ghana'
  },
  items: [
    {
      name: 'Sony WH-1000XM5',
      variant: 'Black',
      quantity: 1,
      unitPrice: 1250
    }
  ]
};

const previews = [
  {
    file: 'password-reset.html',
    data: renderPasswordResetEmail({
      firstName: 'Kwame',
      resetUrl: 'http://localhost:5504/reset-password.html?token=sample-token-123456'
    })
  },
  {
    file: 'password-changed.html',
    data: renderPasswordChangedEmail({
      firstName: 'Kwame',
      changedAt: new Date('2026-12-14T10:30:00.000Z')
    })
  },
  {
    file: 'order-confirmation.html',
    data: renderOrderConfirmationEmail(sampleOrder)
  },
  {
    file: 'order-status-shipped.html',
    data: renderOrderStatusEmail({ ...sampleOrder, status: 'Shipped' })
  },
  {
    file: 'order-status-out-for-delivery.html',
    data: renderOrderStatusEmail({ ...sampleOrder, status: 'Out for Delivery' })
  },
  {
    file: 'order-status-delivered.html',
    data: renderOrderStatusEmail({ ...sampleOrder, status: 'Delivered' })
  },
  {
    file: 'order-status-cancelled.html',
    data: renderOrderStatusEmail({ ...sampleOrder, status: 'Cancelled' })
  },
  {
    file: 'welcome.html',
    data: renderWelcomeEmail({ email: 'kwame@example.com' })
  }
];

for (const entry of previews) {
  const target = path.join(previewDir, entry.file);
  fs.writeFileSync(target, entry.data.html, 'utf8');
  console.log(`Preview written: ${target} (${entry.data.subject})`);
}
