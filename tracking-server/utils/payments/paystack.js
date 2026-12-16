/*
 * Paystack payment provider stub.
 *
 * Before implementing live Paystack support here, confirm each requirement
 * against Paystack's current official documentation:
 * 1. Initialize a transaction on the server via POST /transaction/initialize
 *    and pass the charge amount in pesewas (GHS * 100 as an integer).
 * 2. Verify every completed transaction server-side via
 *    GET /transaction/verify/:reference before marking an order as paid.
 * 3. Verify webhook authenticity by computing HMAC SHA-512 over the raw
 *    request body using the Paystack secret key and comparing it in constant
 *    time to the x-paystack-signature header.
 * 4. Make webhook and verify handlers idempotent so duplicate webhook events
 *    never mark an order paid twice or alter stock/ledger state more than once.
 */

function notConfigured() {
  throw new Error('Paystack is not configured.');
}

module.exports = {
  name: 'paystack',
  createPaymentRecord: notConfigured,
  initializeTransaction: notConfigured,
  verifyTransaction: notConfigured,
  verifyWebhookSignature: notConfigured,
  handleWebhook: notConfigured,
  updatePaymentStatus: notConfigured
};
