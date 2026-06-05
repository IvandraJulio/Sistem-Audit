# BPK RI - AuditTracker System

Sistem Audit Kelembagaan BPK (Badan Pemeriksa Keuangan) Republik Indonesia.

## Struktur Proyek

```
app/
├── server.js          # Backend Node.js (Express)
├── package.json       # Dependensi npm
├── data/
│   └── db.json        # Database JSON (dibuat otomatis)
└── public/
    ├── login.html     # Halaman login
    ├── register.html  # Halaman registrasi
    ├── dashboard.html # Dashboard utama
    ├── audits.html    # Manajemen audit (CRUD)
    ├── budgets.html   # Overview anggaran
    ├── reports.html   # Laporan & analisis
    ├── settings.html  # Pengaturan akun
    ├── css/
    │   └── shared.css # Stylesheet bersama
    └── js/
        └── nav.js     # Navigasi & auth bersama
```

## Cara Menjalankan

```bash
cd app
npm install   # Hanya pertama kali
node server.js
```

Akses di: **http://localhost:3000**

## Akun Default

| Field    | Value             |
|----------|-------------------|
| Email    | admin@bpk.go.id   |
| Password | Admin@12345       |
| Role     | Administrator     |

## Fitur

- **Login / Register** — Auth aman dengan session & bcrypt
- **Dashboard** — Statistik ringkasan + form input audit cepat
- **Audits** — CRUD lengkap (tambah, edit, hapus), filter, search, pagination, export CSV
- **Budgets** — Overview anggaran per departemen dengan progress bar
- **Reports** — Laporan lengkap audit, filter status, cetak
- **Settings** — Edit profil, ganti password

## Keamanan

- Password di-hash dengan bcrypt (10 rounds)
- Session-based authentication
- Protected routes — redirect ke login jika belum auth
- Register hanya bisa diakses via link di halaman login
