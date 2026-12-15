require('dotenv').config();
const app = require('./app');
const connect = require('./config/db');
connect().then(() => app.listen(process.env.PORT || 5000, () => console.log('WageTrack API on :' + (process.env.PORT || 5000))))
  .catch((e) => { console.error(e); process.exit(1); });
