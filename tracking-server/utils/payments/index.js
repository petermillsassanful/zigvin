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

function isPaystackMethod(method) {
  return ['paystack', 'card', 'momo'].includes(String(method || '').trim().toLowerCase());
}

function getProviderForMethod(method) {
  if (isPaystackMethod(method)) {
    return paystackProvider;
  }
  return getProvider();
}

function getEnabledPaymentMethods() {
  if (process.env.ENABLED_PAYMENT_METHODS) {
    return process.env.ENABLED_PAYMENT_METHODS
      .split(',')
      .map((m) => m.trim().toLowerCase())
      .filter(Boolean);
  }
  if (paystackProvider.isPaystackConfigured()) {
    return ['paystack', 'bank_transfer', 'pay_on_delivery'];
  }
  return ['bank_transfer', 'pay_on_delivery'];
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
  getProviderForMethod,
  isPaystackMethod,
  getEnabledPaymentMethods,
  getHoldHours,
  getPublicPaymentConfig
};
