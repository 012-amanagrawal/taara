// Test-mode payment provider. It never touches real money: the client shows a fake checkout
// sheet and reports the outcome the tester picked. Swap in a real provider (e.g. Razorpay)
// by implementing the same two functions in another file and choosing it in payments/index.js.
export const mockProvider = {
  name: 'mock',
  testMode: true,
  createCheckout(order) {
    return { provider: 'mock', orderId: order.id, amount: order.amount, currency: 'INR', testMode: true };
  },
  verify(_order, payload) {
    return payload?.outcome === 'success';
  },
};
