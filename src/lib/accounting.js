export function pkRupees(amount) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function purchaseTotals(billAmount, biltyAmount, billPaid, biltyPaid) {
  const billRemaining = Math.max(0, billAmount - billPaid);
  const biltyRemaining = Math.max(0, biltyAmount - biltyPaid);
  return {
    billRemaining,
    biltyRemaining,
    combinedTotal: billAmount + biltyAmount,
    combinedPaid: billPaid + biltyPaid,
    combinedRemaining: billRemaining + biltyRemaining,
  };
}
