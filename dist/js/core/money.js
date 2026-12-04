export const STARTING_MONEY = 1000;
export const WRONG_ANSWER_PENALTY = 100;
export const WALLET_VERSION = 2;

const moneyFormat = new Intl.NumberFormat("zh-TW");

export function formatMoney(amount) {
  return `NT$${moneyFormat.format(amount)}`;
}

// Carry forward prior deductions when older wallets move to the shared starting amount.
export function restoreWalletBalance(balance, version, legacyPhone = false) {
  if (!Number.isInteger(balance) || balance < 0 || balance > STARTING_MONEY) return null;
  const previousStart = legacyPhone ? 300 : 400;
  if (version === WALLET_VERSION || balance === 0 || balance > previousStart) return balance;
  return balance + STARTING_MONEY - previousStart;
}

export function applyWrongAnswerPenalty(balance) {
  const available =
    Number.isInteger(balance) && balance >= 0 && balance <= STARTING_MONEY
      ? balance
      : STARTING_MONEY;
  const loss = Math.min(available, WRONG_ANSWER_PENALTY);
  const money = Math.max(0, available - WRONG_ANSWER_PENALTY);
  return { money, loss, reachedZero: available > 0 && money === 0 };
}
