const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const crud = require('../services/crudService');
const workers = crud(require('../models/Worker'), 'worksite');
const sites = crud(require('../models/Worksite'));
const auth = require('../services/authService');
const att = require('../services/attendanceService');
const pay = require('../services/paymentService');
const rep = require('../services/reportService');
const { standardHours, otMultiplier } = require('../services/wageService');
const { today } = require('../services/dateUtil');

const flt = (q, keys) => Object.fromEntries(keys.filter((k) => q[k] !== undefined && q[k] !== '').map((k) => [k, q[k]]));
module.exports = {
  config: h((q, r) => r.json({ standardHours: standardHours(), otMultiplier: otMultiplier() })),
  login: h(async (q, r) => r.json(await auth.login(q.body))),
  register: h(async (q, r) => r.status(201).json(await auth.register(q.body))),
  listWorkers: h(async (q, r) => {
    const f = flt(q.query, ['worksite', 'active']);
    if (q.query.q) f.name = new RegExp(q.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    r.json(await workers.list(f));
  }),
  createWorker: h(async (q, r) => r.status(201).json(await workers.create(q.body))),
  updateWorker: h(async (q, r) => r.json(await workers.update(q.params.id, q.body))),
  removeWorker: h(async (q, r) => r.json(await workers.deactivate(q.params.id))),
  listSites: h(async (q, r) => r.json(await sites.list(flt(q.query, ['active'])))),
  createSite: h(async (q, r) => r.status(201).json(await sites.create(q.body))),
  updateSite: h(async (q, r) => r.json(await sites.update(q.params.id, q.body))),
  listAttendance: h(async (q, r) => r.json(await att.list(q.query))),
  markAttendance: h(async (q, r) => r.status(201).json(await att.mark(q.body, q.user.id))),
  weekly: h(async (q, r) => r.json(await rep.weekly(q.query.date || today()))),
  monthly: h(async (q, r) => r.json(await rep.monthly(q.query.month))),
  dashboard: h(async (q, r) => r.json(await rep.dashboard())),
  listPayments: h(async (q, r) => r.json(await pay.list(q.query))),
  createPayment: h(async (q, r) => r.status(201).json(await pay.create(q.body, q.user.id))),
  slip: h(async (q, r) => pay.slip(q.params.id, r)),
};
