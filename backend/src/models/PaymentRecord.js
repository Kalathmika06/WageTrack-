const { Schema, model } = require('mongoose');
const schema = new Schema({
  slipNo: { type: String, unique: true },
  worker: { type: Schema.Types.ObjectId, ref: 'Worker', required: true },
  type: { type: String, enum: ['wage', 'advance'], default: 'wage' },
  amount: { type: Number, required: true, min: [0.01, 'Amount must be greater than zero'] },
  weekStart: { type: String, required: true },
  date: { type: String, required: true },
  method: { type: String, enum: ['cash', 'upi', 'bank'], default: 'cash' },
  note: String,
  paidBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
schema.index({ worker: 1, weekStart: 1, type: 1 });
schema.index({ date: 1 });
module.exports = model('PaymentRecord', schema);
