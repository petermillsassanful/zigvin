const crypto = require('crypto');

const STATUS_DESCRIPTIONS = {
  'Order Placed': 'Your order has been received and is being reviewed.',
  'Payment Confirmed': 'Payment has been verified and your order is confirmed.',
  'Processing': 'Your items are being picked and packed at our warehouse.',
  'Shipped': 'Your order is on its way.',
  'Out for Delivery': 'Your order is with the delivery agent.',
  'Delivered': 'Order delivered successfully.',
  'Cancelled': 'Order has been cancelled.'
};

const VALID_STATUSES = Object.keys(STATUS_DESCRIPTIONS);

function generateTrackingNumber() {
  const date = new Date();
  const dateStr = date.getFullYear().toString() +
    String(date.getMonth() + 1).padStart(2, '0') +
    String(date.getDate()).padStart(2, '0');
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ZGV-${dateStr}-${random}`;
}

function generateOrderNumber() {
  return '#ZGV-' + crypto.randomBytes(3).toString('hex').toUpperCase();
}

function calculateEstimatedDelivery(deliveryMethod) {
  const today = new Date();
  let days = 5;
  if (deliveryMethod === 'express') days = 2;
  if (deliveryMethod === 'nextday' || deliveryMethod === 'next-day') days = 1;

  let count = 0;
  const date = new Date(today);
  while (count < days) {
    date.setDate(date.getDate() + 1);
    const day = date.getDay();
    if (day !== 0 && day !== 6) count++;
  }

  return date.toLocaleDateString('en-GH', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function initialStatusRows(createdAt) {
  const base = new Date(createdAt).getTime();
  return [
    {
      status: 'Order Placed',
      description: STATUS_DESCRIPTIONS['Order Placed'],
      createdAt: new Date(base).toISOString()
    },
    {
      status: 'Payment Confirmed',
      description: STATUS_DESCRIPTIONS['Payment Confirmed'],
      createdAt: new Date(base + 1000).toISOString()
    },
    {
      status: 'Processing',
      description: STATUS_DESCRIPTIONS['Processing'],
      createdAt: new Date(base + 2000).toISOString()
    }
  ];
}

function formatOrderResponse(orderRow, items, historyRows) {
  const pipeline = [
    'Order Placed',
    'Payment Confirmed',
    'Processing',
    'Shipped',
    'Out for Delivery',
    'Delivered'
  ];

  const recordedByStatus = new Map();
  for (const row of historyRows) {
    recordedByStatus.set(row.status, row);
  }

  let statusHistory;
  if (orderRow.status === 'Cancelled') {
    statusHistory = historyRows.map((row, idx) => ({
      status: row.status,
      description: row.description || STATUS_DESCRIPTIONS[row.status] || '',
      timestamp: row.created_at,
      completed: true,
      current: idx === historyRows.length - 1
    }));
  } else {
    const currentIdx = Math.max(0, pipeline.indexOf(orderRow.status));
    statusHistory = pipeline.map((step, idx) => {
      const rec = recordedByStatus.get(step);
      return {
        status: step,
        description: (rec && rec.description) || STATUS_DESCRIPTIONS[step],
        timestamp: rec ? rec.created_at : null,
        completed: idx <= currentIdx,
        current: idx === currentIdx
      };
    });
  }

  return {
    id: orderRow.id,
    orderId: orderRow.order_number,
    orderNumber: orderRow.order_number,
    trackingNumber: orderRow.tracking_number,
    userId: orderRow.user_id,
    customerName: orderRow.customer_name,
    customerEmail: orderRow.customer_email,
    customerPhone: orderRow.customer_phone || '',
    shippingAddress: {
      street: orderRow.shipping_street || '',
      city: orderRow.shipping_city || '',
      region: orderRow.shipping_region || '',
      country: orderRow.shipping_country || '',
      phone: orderRow.customer_phone || ''
    },
    deliveryMethod: orderRow.delivery_method || 'standard',
    subtotal: Number(orderRow.subtotal) || 0,
    shipping: Number(orderRow.shipping_cost) || 0,
    shippingCost: Number(orderRow.shipping_cost) || 0,
    tax: Number(orderRow.tax) || 0,
    discount: Number(orderRow.discount) || 0,
    total: Number(orderRow.total) || 0,
    promoCode: orderRow.promo_code || null,
    status: orderRow.status,
    estimatedDelivery: orderRow.estimated_delivery || '',
    createdAt: orderRow.created_at,
    date: orderRow.created_at,
    updatedAt: orderRow.updated_at,
    items: items.map((it) => ({
      id: it.product_id || '',
      productId: it.product_id || '',
      name: it.name,
      variant: it.variant || '',
      price: Number(it.unit_price),
      unitPrice: Number(it.unit_price),
      quantity: Number(it.quantity),
      image: it.image || '',
      thumbnail: it.image || ''
    })),
    statusHistory
  };
}

module.exports = {
  STATUS_DESCRIPTIONS,
  VALID_STATUSES,
  generateTrackingNumber,
  generateOrderNumber,
  calculateEstimatedDelivery,
  initialStatusRows,
  formatOrderResponse
};
