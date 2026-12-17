import { mockProvider } from './mock.js';

const providers = { mock: mockProvider };

export function getPaymentProvider(name = process.env.TAARA_PAYMENT_PROVIDER || 'mock') {
  const p = providers[name];
  if (!p) throw new Error(`Unknown payment provider "${name}"`);
  return p;
}
