export const financingDefaults = { downPercent: 20, rate: 8.5, years: 20 };
export function estimate(
  price: number,
  downPercent: number,
  rate: number,
  years: number,
) {
  if (
    ![price, downPercent, rate, years].every(Number.isFinite) ||
    price <= 0 ||
    price > Number.MAX_SAFE_INTEGER ||
    downPercent < 0 ||
    downPercent > 100 ||
    rate < 0 ||
    rate > 100 ||
    years <= 0 ||
    years > 50
  )
    return null;
  const months = Math.round(years * 12);
  if (months < 1) return null;
  const upfront = (price * downPercent) / 100;
  const principal = Math.max(0, price - upfront);
  const monthlyRate = rate / 1200;
  const emi =
    monthlyRate === 0
      ? principal / months
      : principal *
        (monthlyRate / -Math.expm1(-months * Math.log1p(monthlyRate)));
  const total = Math.max(principal, emi * months);
  return { upfront, principal, emi, total, interest: total - principal };
}
