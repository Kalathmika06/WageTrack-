const AppError = require('./AppError');
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(new Date(s + 'T00:00:00Z'));
const today = () => new Date().toISOString().slice(0, 10);
const fmt = (d) => d.toISOString().slice(0, 10);
function weekRange(s) { // Monday–Sunday
  if (!isDate(s)) throw new AppError(400, 'A valid date (YYYY-MM-DD) is required');
  const d = new Date(s + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  const start = fmt(d); d.setUTCDate(d.getUTCDate() + 6);
  return { start, end: fmt(d) };
}
module.exports = { isDate, today, weekRange, fmt };
