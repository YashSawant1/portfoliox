export function getChangeClass(value) {
  const number = Number(value || 0);

  if (number > 0) {
    return "positive";
  }

  if (number < 0) {
    return "negative";
  }

  return "neutral";
}