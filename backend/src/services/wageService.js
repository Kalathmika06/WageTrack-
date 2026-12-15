// Pure wage rules (unit-tested). Half-day = exactly 50% of the daily wage.
// Overtime = only hours beyond the standard workday, paid at hourlyRate * multiplier.
const standardHours = () => Number(process.env.STANDARD_HOURS || 8);
const otMultiplier = () => Number(process.env.OT_MULTIPLIER || 1.5);
const round = (n) => Math.round(n * 100) / 100;

function computeDayPay({ status, hoursWorked = 0, dailyWage }) {
  if (status === 'absent') return { overtimeHours: 0, basePay: 0, overtimePay: 0, total: 0 };
  const std = standardHours();
  const basePay = status === 'half-day' ? dailyWage / 2 : dailyWage;
  const overtimeHours = status === 'present' ? Math.max(0, hoursWorked - std) : 0;
  const overtimePay = overtimeHours * (dailyWage / std) * otMultiplier();
  return { overtimeHours, basePay: round(basePay), overtimePay: round(overtimePay), total: round(basePay + overtimePay) };
}
module.exports = { computeDayPay, standardHours, otMultiplier, round };
