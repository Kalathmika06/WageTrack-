const AppError = require('./AppError');
module.exports = (Model, populate = '') => ({
  list: (filter = {}) => Model.find(filter).populate(populate).sort({ name: 1 }),
  create: (body) => Model.create(body),
  update: async (id, body) => {
    const doc = await Model.findByIdAndUpdate(id, body, { new: true, runValidators: true }).populate(populate);
    if (!doc) throw new AppError(404, 'Record not found');
    return doc;
  },
  deactivate: async (id) => { // soft delete keeps payment history intact
    const doc = await Model.findByIdAndUpdate(id, { active: false }, { new: true });
    if (!doc) throw new AppError(404, 'Record not found');
    return doc;
  },
});
