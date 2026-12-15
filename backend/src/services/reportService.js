const Attendance = require('../models/Attendance');
const PaymentRecord = require('../models/PaymentRecord');
const Worker = require('../models/Worker');
const Worksite = require('../models/Worksite');
const AppError = require('./AppError');
const { round } = require('./wageService');
const { weekRange, today, fmt } = require('./dateUtil');

const blank = (w) => ({ worker: w._id, name: w.name, dailyWage: w.dailyWage, present: 0, half: 0, absent: 0, overtimeHours: 0, basePay: 0, overtimePay: 0, advances: 0, paid: 0 });
const finish = (r) => {
  const gross = round(r.basePay + r.overtimePay), net = round(gross - r.advances);
  return { ...r, basePay: round(r.basePay), overtimePay: round(r.overtimePay), gross, net, due: round(net - r.paid) };
};
function tally(rows, att, pays, payInPeriod) {
  att.forEach((a) => {
    const r = rows.get(String(a.worker)); if (!r) return;
    if (a.status === 'present') r.present++; else if (a.status === 'half-day') r.half++; else r.absent++;
    r.overtimeHours += a.overtimeHours; r.basePay += a.basePay; r.overtimePay += a.overtimePay;
  });
  pays.forEach((p) => {
    const r = rows.get(String(p.worker)); if (!r || !payInPeriod(p)) return;
    if (p.type === 'advance') r.advances += p.amount; else r.paid += p.amount;
  });
  return [...rows.values()].filter((r) => r.present || r.half || r.absent || r.advances || r.paid).map(finish);
}

// Weekly: gross = base + overtime; net = gross - advances given that week; due = net - wages already paid
exports.weekly = async (date, workerId) => {
  const { start, end } = weekRange(date);
  const wf = workerId ? { worker: workerId } : {};
  const [att, pays, workers] = await Promise.all([
    Attendance.find({ ...wf, date: { $gte: start, $lte: end } }).lean(),
    PaymentRecord.find({ ...wf, $or: [{ type: 'advance', date: { $gte: start, $lte: end } }, { type: 'wage', weekStart: start }] }).lean(),
    Worker.find(workerId ? { _id: workerId } : {}).lean(),
  ]);
  const rows = tally(new Map(workers.map((w) => [String(w._id), blank(w)])), att, pays, () => true);
  return { weekStart: start, weekEnd: end, rows };
};

exports.monthly = async (month) => {
  if (!/^\d{4}-\d{2}$/.test(month || '')) throw new AppError(400, 'Month must be in YYYY-MM format');
  const [from, to] = [`${month}-01`, `${month}-31`];
  const [att, pays, workers] = await Promise.all([
    Attendance.find({ date: { $gte: from, $lte: to } }).lean(),
    PaymentRecord.find({ date: { $gte: from, $lte: to } }).lean(),
    Worker.find().lean(),
  ]);
  const rows = tally(new Map(workers.map((w) => [String(w._id), blank(w)])), att, pays, () => true);
  const sum = (k) => round(rows.reduce((t, r) => t + r[k], 0));
  return { month, rows, totals: { gross: sum('gross'), advances: sum('advances'), paid: sum('paid'), due: sum('due'), overtimeHours: sum('overtimeHours') } };
};

exports.dashboard = async () => {
  const t = today(), d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 6);
  const [workers, sites, presentToday, daily, week] = await Promise.all([
    Worker.countDocuments({ active: true }), Worksite.countDocuments({ active: true }),
    Attendance.countDocuments({ date: t, status: { $ne: 'absent' } }),
    Attendance.aggregate([{ $match: { date: { $gte: fmt(d) } } },
      { $group: { _id: '$date', cost: { $sum: '$total' }, workers: { $sum: { $cond: [{ $ne: ['$status', 'absent'] }, 1, 0] } } } }, { $sort: { _id: 1 } }]),
    exports.weekly(t),
  ]);
  return { workers, sites, presentToday, weekDue: round(week.rows.reduce((s, r) => s + Math.max(r.due, 0), 0)),
    weekGross: round(week.rows.reduce((s, r) => s + r.gross, 0)), daily: daily.map((x) => ({ date: x._id, cost: round(x.cost), workers: x.workers })) };
};
