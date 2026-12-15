const Attendance = require('../models/Attendance');
const Worker = require('../models/Worker');
const Worksite = require('../models/Worksite');
const PaymentRecord = require('../models/PaymentRecord');
const AppError = require('./AppError');
const { computeDayPay, standardHours } = require('./wageService');
const { isDate, today, weekRange } = require('./dateUtil');

const haversine = (a, b) => { // metres
  const r = (x) => (x * Math.PI) / 180, R = 6371000;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

exports.list = ({ date, worksite }) => {
  if (!isDate(date)) throw new AppError(400, 'A valid date is required');
  return Attendance.find({ date, ...(worksite && { worksite }) }).populate('worker', 'name dailyWage');
};

exports.mark = async (b, userId) => {
  const { worker, worksite, date, status, geo } = b;
  if (!isDate(date)) throw new AppError(400, 'A valid date (YYYY-MM-DD) is required');
  if (date > today()) throw new AppError(422, 'Cannot mark attendance for a future date');
  if (!['present', 'half-day', 'absent'].includes(status)) throw new AppError(400, 'Status must be present, half-day or absent');

  const [w, s] = await Promise.all([Worker.findById(worker), Worksite.findById(worksite)]);
  if (!w || !w.active) throw new AppError(422, 'Worker not found or inactive');
  if (!s || !s.active) throw new AppError(422, 'Worksite not found or inactive');

  const std = standardHours();
  let hours = b.hoursWorked;
  if (hours === undefined || hours === null || hours === '') hours = status === 'present' ? std : status === 'half-day' ? std / 2 : 0;
  hours = Number(hours);
  if (Number.isNaN(hours) || hours < 0 || hours > 24) throw new AppError(400, 'Hours worked must be between 0 and 24');
  if (status === 'absent' && hours > 0) throw new AppError(422, 'An absent worker cannot have hours or overtime logged');
  if (status === 'half-day' && hours > std) throw new AppError(422, `Half-day hours cannot exceed ${std}. Mark the worker present to log overtime`);

  // a settled week is locked so paid amounts never silently change
  const { start } = weekRange(date);
  if (await PaymentRecord.exists({ worker, type: 'wage', weekStart: start }))
    throw new AppError(409, 'Wages for this week are already paid; attendance is locked');

  let checkIn;
  if (geo && geo.lat != null && geo.lng != null) {
    const target = s.geo && s.geo.lat != null ? s.geo : null;
    const distance = target ? haversine(geo, target) : null;
    if (target && distance > s.radiusMeters)
      throw new AppError(422, `Check-in is ${Math.round(distance)} m from ${s.name}. Move within ${s.radiusMeters} m to mark attendance`);
    checkIn = { lat: geo.lat, lng: geo.lng, distance: distance == null ? undefined : Math.round(distance), verified: !!target, at: new Date() };
  }

  const pay = computeDayPay({ status, hoursWorked: hours, dailyWage: w.dailyWage });
  return Attendance.findOneAndUpdate({ worker, date },
    { worker, worksite, date, status, hoursWorked: hours, dailyWage: w.dailyWage, ...pay, checkIn, markedBy: userId },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true });
};
