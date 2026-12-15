const PDFDocument = require('pdfkit');
const PaymentRecord = require('../models/PaymentRecord');
const Worker = require('../models/Worker');
const AppError = require('./AppError');
const report = require('./reportService');
const { today, weekRange } = require('./dateUtil');

exports.list = ({ worker, from, to }) => PaymentRecord.find({
  ...(worker && { worker }), ...((from || to) && { date: { ...(from && { $gte: from }), ...(to && { $lte: to }) } }),
}).populate('worker', 'name').sort({ date: -1, createdAt: -1 }).limit(300);

exports.create = async (b, userId) => {
  const { worker, type = 'wage', method = 'cash', note } = b;
  const date = b.date || today(), amount = Number(b.amount);
  if (!['wage', 'advance'].includes(type)) throw new AppError(400, 'Type must be wage or advance');
  if (!(amount > 0)) throw new AppError(400, 'Amount must be greater than zero');
  if (!(await Worker.exists({ _id: worker }))) throw new AppError(404, 'Worker not found');

  let weekStart = weekRange(date).start;
  if (type === 'wage') {
    if (!b.weekDate) throw new AppError(400, 'Choose the week this payment settles');
    const s = await report.weekly(b.weekDate, worker);
    weekStart = s.weekStart;
    const due = s.rows[0] ? s.rows[0].due : 0;
    if (due <= 0) throw new AppError(422, 'Nothing is payable for this week');
    if (amount > due + 0.001) throw new AppError(422, `Payment of ₹${amount} exceeds the payable balance of ₹${due}`);
  }
  return PaymentRecord.create({ slipNo: 'WT-' + Date.now().toString(36).toUpperCase(), worker, type, amount, weekStart, date, method, note, paidBy: userId });
};

exports.slip = async (id, res) => {
  const p = await PaymentRecord.findById(id).populate('worker', 'name phone skill');
  if (!p) throw new AppError(404, 'Payment not found');
  const wk = await report.weekly(p.weekStart, p.worker._id);
  const r = wk.rows[0];
  const doc = new PDFDocument({ margin: 40, size: 'A5' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=${p.slipNo}.pdf`);
  doc.pipe(res);
  doc.fontSize(20).fillColor('#0f5c4d').text('WageTrack', { continued: true }).fontSize(10).fillColor('#555').text('   Payment slip', { align: 'left' });
  doc.moveDown().fontSize(10).fillColor('#000').text(`Slip no: ${p.slipNo}`).text(`Date: ${p.date}`).text(`Worker: ${p.worker.name} (${p.worker.skill})`)
    .text(`Type: ${p.type === 'wage' ? 'Wage settlement' : 'Advance'}   Method: ${p.method}`).text(`Week: ${wk.weekStart} to ${wk.weekEnd}`);
  if (r) {
    doc.moveDown().fontSize(11).text('Week summary', { underline: true }).fontSize(10);
    [['Days present', r.present], ['Half-days', r.half], ['Overtime hours', r.overtimeHours], ['Base pay', `Rs. ${r.basePay}`],
      ['Overtime pay', `Rs. ${r.overtimePay}`], ['Gross', `Rs. ${r.gross}`], ['Advances deducted', `Rs. ${r.advances}`], ['Net payable', `Rs. ${r.net}`],
      ['Paid so far', `Rs. ${r.paid}`], ['Balance due', `Rs. ${r.due}`]].forEach(([k, v]) => doc.text(`${k}: ${v}`));
  }
  doc.moveDown().fontSize(14).fillColor('#0f5c4d').text(`Amount paid: Rs. ${p.amount}`);
  if (p.note) doc.fontSize(9).fillColor('#555').text(`Note: ${p.note}`);
  doc.moveDown(2).fontSize(9).fillColor('#000').text('Worker signature: ____________________');
  doc.end();
};
