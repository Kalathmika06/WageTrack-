const { Schema, model } = require('mongoose');
module.exports = model('Worksite', new Schema({
  name: { type: String, required: [true, 'Worksite name is required'], trim: true, unique: true },
  type: { type: String, enum: ['construction', 'farm', 'other'], default: 'construction' },
  address: String,
  geo: { lat: Number, lng: Number },
  radiusMeters: { type: Number, default: 300, min: 20 },
  active: { type: Boolean, default: true },
}, { timestamps: true }));
