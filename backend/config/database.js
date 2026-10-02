require('dotenv').config();
const { Pool } = require('pg');
// One shared connection pool; all queries use parameters ($1, $2...) to prevent SQL injection.
const pool = new Pool({connectionString: process.env.DATABASE_URL,ssl: { rejectUnauthorized: false }});
module.exports = pool;
