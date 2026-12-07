export function purchaseBalances(folder) {
  const billPaid = folder.payments
    .filter((payment) => payment.type === "bill")
    .reduce((sum, payment) => sum + payment.amount, 0);
  const biltyPaid = folder.payments
    .filter((payment) => payment.type === "bilty")
    .reduce((sum, payment) => sum + payment.amount, 0);
  const billAmount = folder.billAmount ?? 0;
  const biltyAmount = folder.biltyAmount ?? 0;

  return {
    billPaid,
    billRemaining: Math.max(0, billAmount - billPaid),
    biltyPaid,
    biltyRemaining: Math.max(0, biltyAmount - biltyPaid),
    combinedTotal: billAmount + biltyAmount,
    combinedPaid: billPaid + biltyPaid,
    combinedRemaining: Math.max(0, billAmount - billPaid) + Math.max(0, biltyAmount - biltyPaid),
  };
}

export function paymentError(folder, type, amount) {
  if (type !== "bill" && type !== "bilty") return "Choose whether this payment is for the Bill or Bilty.";
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return "Enter a payment amount greater than zero.";
  }

  const balances = purchaseBalances(folder);
  const remaining = type === "bill" ? balances.billRemaining : balances.biltyRemaining;
  if (amount > remaining) return `Payment cannot exceed the remaining balance of ${remaining}.`;
  return "";
}

export function escapeSearch(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
