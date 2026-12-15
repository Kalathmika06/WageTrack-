const { computeDayPay } = require('../src/services/wageService');
test('half-day pays exactly half', () => expect(computeDayPay({ status: 'half-day', hoursWorked: 4, dailyWage: 600 }).total).toBe(300));
test('no overtime within the standard day', () => expect(computeDayPay({ status: 'present', hoursWorked: 8, dailyWage: 800 }).overtimePay).toBe(0));
test('overtime only on hours beyond 8, at 1.5x', () => {
  const p = computeDayPay({ status: 'present', hoursWorked: 10, dailyWage: 800 }); // 2h * 100 * 1.5
  expect(p.overtimeHours).toBe(2); expect(p.overtimePay).toBe(300); expect(p.total).toBe(1100);
});
test('absent pays nothing', () => expect(computeDayPay({ status: 'absent', dailyWage: 800 }).total).toBe(0));
