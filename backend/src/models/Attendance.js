const { Schema, model } = require('mongoose');
const schema = new Schema({
  worker: { type: Schema.Types.ObjectId, ref: 'Worker', required: true },
  worksite: { type: Schema.Types.ObjectId, ref: 'Worksite', required: true },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // YYYY-MM-DD (no timezone drift)
  status: { type: String, enum: ['present', 'half-day', 'absent'], required: true },
  hoursWorked: { type: Number, default: 0, min: 0, max: 24 },
  // pay snapshot: later wage-rate changes never rewrite history
  dailyWage: Number, overtimeHours: { type: Number, default: 0 },
  basePay: { type: Number, default: 0 }, overtimePay: { type: Number, default: 0 }, total: { type: Number, default: 0 },
  checkIn: { lat: Number, lng: Number, distance: Number, verified: Boolean, at: Date },
  markedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
schema.index({ worker: 1, date: 1 }, { unique: true }); // one record per worker per day
schema.index({ worksite: 1, date: 1 });
module.exports = model('Attendance', schema);
