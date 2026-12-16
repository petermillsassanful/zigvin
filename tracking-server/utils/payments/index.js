const manualProvider = require('./manual');
const paystackProvider = require('./paystack');

const PROVIDERS = {
  manual: manualProvider,
  paystack: paystackProvider
};

function getProvider(name) {
  const key = String(name || process.env.PAYMENTS_PROVIDER || 'manual').trim().toLowerCase();
  const provider = PROVIDERS[key];
  if (!provider) {
    throw new Error(`Unsupported payment provider: ${key}`);
  }
  return provider;
}

function getEnabledPaymentMethods() {
  const raw = process.env.ENABLED_PAYMENT_METHODS || 'bank_transfer,pay_on_delivery';
  return raw
    .split(',')
    .map((m) => m.trim().toLowerCase())
    .filter(Boolean);
}

function getHoldHours() {
  const raw = Number(process.env.HOLD_HOURS);
  return Number.isFinite(raw) && raw > 0 ? raw : 24;
}

function getPublicPaymentConfig() {
  const enabledPaymentMethods = getEnabledPaymentMethods();
  const hasBankTransfer = enabledPaymentMethods.includes('bank_transfer');
  const bankDetails = hasBankTransfer
    ? {
        bankName: process.env.BANK_NAME || 'GT Bank Ghana',
        accountName: process.env.BANK_ACCOUNT_NAME || 'ZIGVIN Electronics Ltd',
        accountNumber: process.env.BANK_ACCOUNT_NUMBER || ''
      }
    : null;

  return {
    provider: String(process.env.PAYMENTS_PROVIDER || 'manual').trim().toLowerCase(),
    enabledPaymentMethods,
    holdHours: getHoldHours(),
    bankDetails
  };
}

module.exports = {
  getProvider,
  getEnabledPaymentMethods,
  getHoldHours,
  getPublicPaymentConfig
};
