export function formatCurrency(
  value,
  maximumFractionDigits = 2
) {
  const number = Number(value || 0);

  return new Intl.NumberFormat(
    "en-IN",
    {
      style: "currency",
      currency: "INR",
      maximumFractionDigits,
    }
  ).format(number);
}


export function formatNumber(value) {
  return new Intl.NumberFormat(
    "en-IN"
  ).format(Number(value || 0));
}


export function formatPercent(value) {
  const number = Number(value || 0);

  const prefix =
    number > 0
      ? "+"
      : "";

  return `${prefix}${number.toFixed(2)}%`;
}