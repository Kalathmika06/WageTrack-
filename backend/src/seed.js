require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const [User, Worker, Worksite, Attendance, PaymentRecord] = ['User', 'Worker', 'Worksite', 'Attendance', 'PaymentRecord'].map((m) => require('./models/' + m));
const { mark } = require('./services/attendanceService');
const { fmt } = require('./services/dateUtil');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User, Worker, Worksite, Attendance, PaymentRecord].map((m) => m.deleteMany({})));
  const hash = await bcrypt.hash('admin123', 10), hash2 = await bcrypt.hash('super123', 10);
  const [, sup] = await User.create([{ name: 'Meena Admin', email: 'admin@wagetrack.in', password: hash, role: 'admin' },
    { name: 'Ravi Supervisor', email: 'supervisor@wagetrack.in', password: hash2, role: 'supervisor' }]);
  const [s1, s2] = await Worksite.create([
    { name: 'Lakeview Apartments', type: 'construction', address: 'Guindy, Chennai', geo: { lat: 13.0067, lng: 80.2206 }, radiusMeters: 300 },
    { name: 'Paddy Field - Thiruvallur', type: 'farm', address: 'Thiruvallur', radiusMeters: 500 }]);
  const names = [['Murugan', 'mason', 700, s1], ['Selvi', 'helper', 500, s1], ['Karthik', 'carpenter', 800, s1], ['Lakshmi', 'helper', 450, s1],
    ['Govindan', 'farm-hand', 400, s2], ['Parvathi', 'farm-hand', 400, s2], ['Ramesh', 'driver', 650, s2]];
  const ws = await Worker.create(names.map(([name, skill, dailyWage, worksite], i) => ({ name, skill, dailyWage, worksite: worksite._id, phone: '98400000' + (10 + i) })));
  const pick = ['present', 'present', 'present', 'half-day', 'absent'];
  for (let back = 9; back >= 0; back--) {
    const d = new Date(); d.setUTCDate(d.getUTCDate() - back); const date = fmt(d);
    if (d.getUTCDay() === 0) continue;
    for (const w of ws) {
      const status = pick[(w.name.length + back) % pick.length];
      await mark({ worker: w._id, worksite: w.worksite, date, status, hoursWorked: status === 'present' ? 8 + ((w.name.length + back) % 3) : undefined }, sup._id);
    }
  }
  console.log('Seeded. admin@wagetrack.in / admin123  |  supervisor@wagetrack.in / super123');
  process.exit(0);
})();
