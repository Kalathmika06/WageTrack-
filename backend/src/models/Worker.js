const { Schema, model } = require('mongoose');
const schema = new Schema({
  name: { type: String, required: [true, 'Worker name is required'], trim: true },
  phone: { type: String, trim: true },
  skill: { type: String, enum: ['mason', 'helper', 'carpenter', 'farm-hand', 'driver', 'other'], default: 'helper' },
  dailyWage: { type: Number, required: [true, 'Daily wage is required'], min: [1, 'Daily wage must be greater than 0'] },
  worksite: { type: Schema.Types.ObjectId, ref: 'Worksite' },
  active: { type: Boolean, default: true },
}, { timestamps: true });
schema.index({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: 'string' } } });
schema.index({ worksite: 1, active: 1 });
module.exports = model('Worker', schema);
