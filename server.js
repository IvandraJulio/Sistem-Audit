require('dotenv').config();
const express  = require('express');
const session  = require('express-session');
const bcrypt   = require('bcryptjs');
const path     = require('path');
const db       = require('./db');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret:            process.env.SESSION_SECRET || 'bpk-fallback-secret',
  resave:            false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 },
}));

// ─── Auth Guard ───────────────────────────────────────────────────────────────
function requireAuth(req, res, next) {
  if (req.session?.userId) return next();
  if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'Unauthorized' });
  res.redirect('/login');
}

// ─── Page Routes ──────────────────────────────────────────────────────────────
app.get('/',          requireAuth, (_, res) => res.redirect('/dashboard'));
app.get('/login',     (req, res)  => { if (req.session.userId) return res.redirect('/dashboard'); res.sendFile(path.join(__dirname, 'public', 'login.html')); });
app.get('/register',  (req, res)  => { if (req.session.userId) return res.redirect('/dashboard'); res.sendFile(path.join(__dirname, 'public', 'register.html')); });
app.get('/dashboard', requireAuth, (_, res) => res.sendFile(path.join(__dirname, 'public', 'dashboard.html')));
app.get('/audits',    requireAuth, (_, res) => res.sendFile(path.join(__dirname, 'public', 'audits.html')));
app.get('/budgets',   requireAuth, (_, res) => res.sendFile(path.join(__dirname, 'public', 'budgets.html')));
app.get('/reports',   requireAuth, (_, res) => res.sendFile(path.join(__dirname, 'public', 'reports.html')));
app.get('/settings',  requireAuth, (_, res) => res.sendFile(path.join(__dirname, 'public', 'settings.html')));

// ─── Auth API ─────────────────────────────────────────────────────────────────
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email dan password wajib diisi' });

    const user = await db.findUserByEmail(email);
    if (!user) return res.status(401).json({ error: 'Email atau password salah' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Email atau password salah' });

    req.session.userId   = user.id;
    req.session.userName = user.full_name;
    res.json({ success: true, redirect: '/dashboard' });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/register', async (req, res) => {
  try {
    const { fullName, email, department, password } = req.body;
    if (!fullName || !email || !department || !password)
      return res.status(400).json({ error: 'Semua field wajib diisi' });
    if (password.length < 8)
      return res.status(400).json({ error: 'Password minimal 8 karakter' });

    const existing = await db.findUserByEmail(email);
    if (existing) return res.status(409).json({ error: 'Email sudah terdaftar' });

    const hashed  = await bcrypt.hash(password, 10);
    const newUser = await db.createUser({ fullName, email, password: hashed, department });

    req.session.userId   = newUser.id;
    req.session.userName = newUser.full_name;
    res.json({ success: true, redirect: '/dashboard' });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true, redirect: '/login' });
});

app.get('/api/me', requireAuth, async (req, res) => {
  try {
    const user = await db.findUserById(req.session.userId);
    if (!user) return res.status(404).json({ error: 'User tidak ditemukan' });
    res.json({
      id:         user.id,
      fullName:   user.full_name,
      email:      user.email,
      department: user.department,
      role:       user.role,
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Audit API ────────────────────────────────────────────────────────────────
app.get('/api/audits', requireAuth, async (req, res) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;
    const result = await db.getAudits({ status, search, page: +page, limit: +limit });
    res.json(result);
  } catch (err) {
    console.error('Get audits error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/audits', requireAuth, async (req, res) => {
  try {
    const { title, amount, department, date, status = 'Pending' } = req.body;
    if (!title || !amount || !department || !date)
      return res.status(400).json({ error: 'Semua field wajib diisi' });

    const audit = await db.createAudit({
      title, amount: parseFloat(amount), department, date, status,
      createdBy: req.session.userId,
    });
    res.status(201).json(audit);
  } catch (err) {
    console.error('Create audit error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/audits/:id', requireAuth, async (req, res) => {
  try {
    const { title, amount, department, date, status } = req.body;
    const audit = await db.updateAudit(parseInt(req.params.id), {
      title, amount: parseFloat(amount), department, date, status,
    });
    if (!audit) return res.status(404).json({ error: 'Audit tidak ditemukan' });
    res.json(audit);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/audits/:id', requireAuth, async (req, res) => {
  try {
    const ok = await db.deleteAudit(parseInt(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Audit tidak ditemukan' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Stats API ────────────────────────────────────────────────────────────────
app.get('/api/stats', requireAuth, async (req, res) => {
  try {
    const stats = await db.getStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Settings API ─────────────────────────────────────────────────────────────
app.put('/api/settings/profile', requireAuth, async (req, res) => {
  try {
    const { fullName, department } = req.body;
    const user = await db.updateUserProfile(req.session.userId, { fullName, department });
    req.session.userName = user.full_name;
    res.json({ success: true, user: { fullName: user.full_name, department: user.department } });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/settings/password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword)
      return res.status(400).json({ error: 'Semua field wajib diisi' });
    if (newPassword.length < 8)
      return res.status(400).json({ error: 'Password baru minimal 8 karakter' });

    const user = await db.findUserById(req.session.userId);
    // Ambil password hash dari DB (findUserById tidak return password, pakai findUserByEmail)
    const full = await db.findUserByEmail(user.email);
    const valid = await bcrypt.compare(currentPassword, full.password);
    if (!valid) return res.status(400).json({ error: 'Password saat ini salah' });

    const hashed = await bcrypt.hash(newPassword, 10);
    await db.updateUserPassword(req.session.userId, hashed);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Seed Admin & Start ───────────────────────────────────────────────────────
async function seedAdmin() {
  const existing = await db.findUserByEmail('admin@bpk.go.id');
  if (!existing) {
    const hashed = await bcrypt.hash('Admin@12345', 10);
    await db.createUser({
      fullName:   'Administrator BPK',
      email:      'admin@bpk.go.id',
      password:   hashed,
      department: 'internal_audit',
      role:       'admin',
    });
    console.log('✅ Default admin dibuat: admin@bpk.go.id / Admin@12345');
  }

  // Seed sample audits kalau tabel kosong
  const { total } = await db.getStats();
  if (total === 0) {
    const adminUser = await db.findUserByEmail('admin@bpk.go.id');
    const samples = [
      { title: 'Q3 Infrastructure Upgrade',   department: 'IT & Engineering', amount: 145000000, date: '2023-10-12', status: 'Approved' },
      { title: 'Annual Marketing Summit',       department: 'Marketing',        amount: 82500000,  date: '2023-10-15', status: 'Under Review' },
      { title: 'New Office Lease Expansion',    department: 'Facilities',       amount: 320000000, date: '2023-10-18', status: 'Pending' },
      { title: 'Employee Wellness Program',     department: 'HR',               amount: 45000000,  date: '2023-10-20', status: 'Approved' },
      { title: 'Server Infrastructure Upgrade', department: 'IT & Engineering', amount: 45000000,  date: '2023-10-24', status: 'Approved' },
      { title: 'Q4 Ad Campaign - Europe',       department: 'Marketing',        amount: 12500000,  date: '2023-10-22', status: 'Pending' },
      { title: 'Annual Software Licenses',      department: 'IT & Engineering', amount: 8200000,   date: '2023-10-20', status: 'Approved' },
      { title: 'Office Renovation Phase 1',     department: 'Facilities',       amount: 150000000, date: '2023-10-15', status: 'Under Review' },
    ];
    for (const s of samples) {
      await db.createAudit({ ...s, createdBy: adminUser.id });
    }
    console.log('✅ Sample data audit berhasil dibuat');
  }
}

async function start() {
  try {
    await db.initDB();
    console.log('✅ Database terhubung & schema siap');
    await seedAdmin();
    app.listen(PORT, () => {
      console.log(`\n🚀 Server berjalan di http://localhost:${PORT}`);
      console.log('📧 Login: admin@bpk.go.id');
      console.log('🔑 Password: Admin@12345\n');
    });
  } catch (err) {
    console.error('❌ Gagal start server:', err.message);
    process.exit(1);
  }
}

start();
