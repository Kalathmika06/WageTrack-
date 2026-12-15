const router = require('express').Router();
const c = require('../controllers');
const { authenticate, authorize } = require('../middleware/auth');
const admin = authorize('admin'), field = authorize('admin', 'supervisor');

router.get('/config', c.config);
router.post('/auth/login', c.login);
router.post('/auth/register', authenticate, admin, c.register);

router.use(authenticate);
router.get('/workers', c.listWorkers);
router.post('/workers', admin, c.createWorker);
router.put('/workers/:id', admin, c.updateWorker);
router.delete('/workers/:id', admin, c.removeWorker);
router.get('/worksites', c.listSites);
router.post('/worksites', admin, c.createSite);
router.put('/worksites/:id', admin, c.updateSite);

router.get('/attendance', field, c.listAttendance);
router.post('/attendance', field, c.markAttendance);

router.get('/payroll/weekly', admin, c.weekly);
router.get('/payments', admin, c.listPayments);
router.post('/payments', admin, c.createPayment);
router.get('/payments/:id/slip', admin, c.slip);
router.get('/reports/monthly', admin, c.monthly);
router.get('/reports/dashboard', field, c.dashboard);
module.exports = router;
