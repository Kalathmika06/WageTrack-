# WageTrack — Daily wage attendance & payment tracker (MERN)

```
backend/   Express + Mongoose   routes → controllers → services → models
frontend/  React (Vite) + Recharts
```

## Run
```bash
# 1. MongoDB running locally (or put an Atlas URI in backend/.env)
cd backend && npm install && npm run seed && npm run dev     # http://localhost:5000
cd frontend && npm install && npm run dev                    # http://localhost:5173
cd backend && npm test                                       # wage-rule unit tests
```
Demo logins: `admin@wagetrack.in / admin123` · `supervisor@wagetrack.in / super123`

## Business rules (backend/src/services)
| Rule | Where | Rejection example |
|---|---|---|
| Half-day = exactly 50% of daily wage | `wageService.computeDayPay` | — |
| Overtime only on hours beyond the standard day (`STANDARD_HOURS`, default 8) at `OT_MULTIPLIER` (1.5×) | `wageService` | absent with hours → 422; half-day over 8h → 422 |
| One attendance per worker per day; no future dates | unique index + `attendanceService` | 422 |
| Geo check-in must be inside the worksite radius | `attendanceService` | "Check-in is 840 m from … " |
| Wages can't be overpaid; advances are deducted from the week | `paymentService` | "Payment of ₹X exceeds the payable balance" |
| A week with wages paid is locked for attendance edits | `attendanceService` | 409 |
| Admin: everything. Supervisor: attendance + read-only lists | `middleware/auth.js` | 403 |

## API
`POST /auth/login` · `/workers` · `/worksites` · `GET|POST /attendance` · `GET /payroll/weekly?date=` ·
`GET|POST /payments` · `GET /payments/:id/slip` (PDF) · `GET /reports/monthly?month=YYYY-MM` · `GET /reports/dashboard`
