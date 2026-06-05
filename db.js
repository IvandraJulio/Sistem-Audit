const { Pool } = require('pg');

// Neon & cloud PostgreSQL wajib SSL
const isSSL = process.env.DATABASE_URL?.includes('neon.tech')
  || process.env.DATABASE_URL?.includes('render.com')
  || process.env.NODE_ENV === 'production';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isSSL ? { rejectUnauthorized: false } : false,
});

// ─── Init Schema ──────────────────────────────────────────────────────────────
async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id          SERIAL PRIMARY KEY,
      full_name   VARCHAR(255) NOT NULL,
      email       VARCHAR(255) UNIQUE NOT NULL,
      password    VARCHAR(255) NOT NULL,
      department  VARCHAR(100) NOT NULL,
      role        VARCHAR(50)  NOT NULL DEFAULT 'auditor',
      created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS audits (
      id          SERIAL PRIMARY KEY,
      title       VARCHAR(255) NOT NULL,
      department  VARCHAR(100) NOT NULL,
      amount      NUMERIC(15,2) NOT NULL,
      date        DATE NOT NULL,
      status      VARCHAR(50) NOT NULL DEFAULT 'Pending',
      created_by  INTEGER REFERENCES users(id),
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

// ─── User Queries ─────────────────────────────────────────────────────────────
async function findUserByEmail(email) {
  const { rows } = await pool.query(
    'SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email]
  );
  return rows[0] || null;
}

async function findUserById(id) {
  const { rows } = await pool.query(
    'SELECT id, full_name, email, department, role, created_at FROM users WHERE id = $1', [id]
  );
  return rows[0] || null;
}

async function createUser({ fullName, email, password, department, role = 'auditor' }) {
  const { rows } = await pool.query(
    `INSERT INTO users (full_name, email, password, department, role)
     VALUES ($1, $2, $3, $4, $5) RETURNING id, full_name, email, department, role`,
    [fullName, email, password, department, role]
  );
  return rows[0];
}

async function updateUserProfile(id, { fullName, department }) {
  const { rows } = await pool.query(
    `UPDATE users SET full_name = $1, department = $2 WHERE id = $3
     RETURNING id, full_name, email, department, role`,
    [fullName, department, id]
  );
  return rows[0];
}

async function updateUserPassword(id, hashedPassword) {
  await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, id]);
}

// ─── Audit Queries ────────────────────────────────────────────────────────────
async function getAudits({ status, search, page = 1, limit = 10 }) {
  const conditions = [];
  const params     = [];
  let   idx        = 1;

  if (status && status !== 'All') {
    conditions.push(`status = $${idx++}`);
    params.push(status);
  }
  if (search) {
    conditions.push(`(LOWER(title) LIKE $${idx} OR LOWER(department) LIKE $${idx})`);
    params.push(`%${search.toLowerCase()}%`);
    idx++;
  }

  const where  = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const offset = (page - 1) * limit;

  const countRes = await pool.query(`SELECT COUNT(*) FROM audits ${where}`, params);
  const total    = parseInt(countRes.rows[0].count);

  const dataRes  = await pool.query(
    `SELECT * FROM audits ${where} ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
    [...params, limit, offset]
  );

  return { audits: dataRes.rows, total };
}

async function createAudit({ title, amount, department, date, status, createdBy }) {
  const { rows } = await pool.query(
    `INSERT INTO audits (title, amount, department, date, status, created_by)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [title, amount, department, date, status, createdBy]
  );
  return rows[0];
}

async function updateAudit(id, { title, amount, department, date, status }) {
  const { rows } = await pool.query(
    `UPDATE audits SET title=$1, amount=$2, department=$3, date=$4, status=$5
     WHERE id=$6 RETURNING *`,
    [title, amount, department, date, status, id]
  );
  return rows[0];
}

async function deleteAudit(id) {
  const { rowCount } = await pool.query('DELETE FROM audits WHERE id = $1', [id]);
  return rowCount > 0;
}

async function getStats() {
  const { rows } = await pool.query(`
    SELECT
      COUNT(*)                                            AS total,
      COALESCE(SUM(amount), 0)                           AS total_budget,
      COUNT(*) FILTER (WHERE status = 'Approved')        AS approved,
      COUNT(*) FILTER (WHERE status = 'Pending')         AS pending,
      COUNT(*) FILTER (WHERE status = 'Under Review')    AS under_review,
      COALESCE(SUM(amount) FILTER (WHERE status = 'Approved'), 0) AS approved_budget
    FROM audits
  `);
  const r = rows[0];
  return {
    total:          parseInt(r.total),
    totalBudget:    parseFloat(r.total_budget),
    approved:       parseInt(r.approved),
    pending:        parseInt(r.pending),
    underReview:    parseInt(r.under_review),
    approvedBudget: parseFloat(r.approved_budget),
  };
}

module.exports = {
  pool, initDB,
  findUserByEmail, findUserById, createUser, updateUserProfile, updateUserPassword,
  getAudits, createAudit, updateAudit, deleteAudit, getStats,
};
