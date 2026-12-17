import { tx } from '../db.js';

export const WELCOME_BONUS = 50;

// Recharge packs: amount the user pays and the extra credit they get.
export const RECHARGE_PACKS = [
  { amount: 50, bonus: 0 },
  { amount: 100, bonus: 0 },
  { amount: 200, bonus: 10 },
  { amount: 500, bonus: 50, tag: 'Popular' },
  { amount: 1000, bonus: 150 },
  { amount: 2000, bonus: 400, tag: 'Best value' },
];

export class InsufficientBalanceError extends Error {
  constructor() {
    super('Not enough balance in your wallet');
    this.status = 402;
  }
}

export function createWallet(db, hub) {
  const getBalance = (userId) => db.prepare('SELECT wallet_balance AS b FROM users WHERE id = ?').get(userId)?.b ?? 0;

  function apply(userId, type, amount, description, ref = null) {
    if (!Number.isInteger(amount) || amount <= 0) throw new Error('Amount must be a positive whole number');
    const balance = tx(db, () => {
      const current = getBalance(userId);
      const next = type === 'credit' ? current + amount : current - amount;
      if (next < 0) throw new InsufficientBalanceError();
      db.prepare('UPDATE users SET wallet_balance = ? WHERE id = ?').run(next, userId);
      db.prepare('INSERT INTO transactions (user_id, type, amount, description, ref, balance_after) VALUES (?,?,?,?,?,?)')
        .run(userId, type, amount, description, ref, next);
      return next;
    });
    hub?.sendToUser(userId, { type: 'wallet', balance });
    return balance;
  }

  return {
    getBalance,
    credit: (userId, amount, description, ref) => apply(userId, 'credit', amount, description, ref),
    debit: (userId, amount, description, ref) => apply(userId, 'debit', amount, description, ref),
    transactions: (userId, limit = 50) =>
      db.prepare('SELECT id, type, amount, description, ref, balance_after AS balanceAfter, created_at AS createdAt FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT ?').all(userId, limit),
  };
}
