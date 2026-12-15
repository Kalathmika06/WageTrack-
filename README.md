# CivicConnect (MongoDB)
1. Install Node 18+ and MongoDB Community (or create a free Atlas cluster).
2. Start MongoDB (local default: mongodb://127.0.0.1:27017).
3. `npm install && npm start`  -> http://localhost:3000
Atlas: `MONGO_URI="mongodb+srv://user:pass@cluster/civicconnect" npm start`
Compass: connect to the same URI, open database `civicconnect` (collections: users, complaints).
Staff logins: admin@civic.gov / Admin@123 ; roads|electricity|water|sanitation|drainage|streetlight@civic.gov / Officer@123
