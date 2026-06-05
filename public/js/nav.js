/**
 * nav.js - Shared Navigation & Auth (inline styles only, no Tailwind dependency)
 */

const NAV_ITEMS = [
  { label: 'Dashboard', icon: 'dashboard', href: '/dashboard' },
  { label: 'Audits',    icon: 'analytics', href: '/audits' },
  { label: 'Budgets',   icon: 'account_balance_wallet', href: '/budgets' },
  { label: 'Reports',   icon: 'description', href: '/reports' },
  { label: 'Settings',  icon: 'settings',  href: '/settings' },
];

let currentUser = null;

async function initNav() {
  try {
    const res = await fetch('/api/me');
    if (!res.ok) { window.location.href = '/login'; return; }
    currentUser = await res.json();
    renderSidebar();
    renderMobileNav();
    updateUserInfo();
  } catch (e) {
    window.location.href = '/login';
  }
}

function getActivePage() { return window.location.pathname; }

function renderSidebar() {
  const active = getActivePage();
  const el = document.getElementById('sidebar');
  if (!el) return;

  const navLinks = NAV_ITEMS.map(item => {
    const isActive = active === item.href;
    return `
      <li style="list-style:none">
        <a href="${item.href}" style="
          display:flex; align-items:center; gap:12px;
          padding:10px 14px; border-radius:8px; text-decoration:none;
          font-family:'Roboto Mono',monospace; font-size:14px; font-weight:${isActive?'700':'500'};
          color:${isActive?'#006e25':'#3e4a3c'};
          background:${isActive?'rgba(0,110,37,0.1)':'transparent'};
          transition:background 0.15s, color 0.15s;
          border-left:${isActive?'3px solid #006e25':'3px solid transparent'};
        "
        onmouseover="if(this.dataset.active!=='1') this.style.background='#edeeef'"
        onmouseout="if(this.dataset.active!=='1') this.style.background='transparent'"
        data-active="${isActive?'1':'0'}">
          <span class="material-symbols-outlined" style="font-size:22px;font-variation-settings:'FILL' ${isActive?1:0},'wght' 400,'GRAD' 0,'opsz' 24">${item.icon}</span>
          <span>${item.label}</span>
        </a>
      </li>`;
  }).join('');

  el.innerHTML = `
    <!-- Logo -->
    <div style="margin-bottom:28px;padding:0 8px">
      <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuA-CRued4vaq-THOnG3jTNJvsSdmkDSAbL-5tu85mpCQm0Ou-q2xqs9sxdZUlMNUfjTuenOuKJU0Y8mZpHFUUhKYkNIEj6RQ2luDTeoJrrpmpJBy2vW1fKPtOLJIB3U7SVy02zxmRBvQHQq0lDMpA0pB5HLO-06rPldrHTaY0SLkCAaIaD2_X10qHm3bbGVpZae-ZS7trTncHkdwDDBVnsahqbIivPXy3C8P_UVHrkA8qYAFAhuSuZfWDIM36bdrkL2ZglMW1FFQRv7"
           alt="BPK RI" style="max-width:180px;height:auto;object-fit:contain;display:block"/>
      <h1 style="font-family:'Roboto Mono',monospace;font-size:18px;font-weight:700;color:#006e25;margin-top:10px">AuditTracker</h1>
      <p style="font-size:12px;color:#3e4a3c;margin-top:2px">Institutional Integrity</p>
    </div>

    <!-- New Audit Button -->
    <a href="/audits" style="
      display:flex;align-items:center;justify-content:center;gap:8px;
      background:#006e25;color:white;text-decoration:none;
      font-family:'Roboto Mono',monospace;font-size:14px;font-weight:600;
      padding:10px 16px;border-radius:8px;margin-bottom:20px;
      transition:background 0.15s;
    " onmouseover="this.style.background='#00531a'" onmouseout="this.style.background='#006e25'">
      <span class="material-symbols-outlined" style="font-size:20px;font-variation-settings:'FILL' 1">add</span>
      New Audit
    </a>

    <!-- Nav Items -->
    <ul style="display:flex;flex-direction:column;gap:4px;flex:1;padding:0;margin:0">${navLinks}</ul>

    <!-- Bottom Actions -->
    <div style="border-top:1px solid #e1e3e4;padding-top:16px;margin-top:16px">
      <ul style="display:flex;flex-direction:column;gap:4px;padding:0;margin:0">
        <li style="list-style:none">
          <a href="#" style="display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:8px;text-decoration:none;font-family:'Roboto Mono',monospace;font-size:14px;font-weight:500;color:#3e4a3c;transition:background 0.15s"
            onmouseover="this.style.background='#edeeef'" onmouseout="this.style.background='transparent'">
            <span class="material-symbols-outlined" style="font-size:22px">help</span>
            <span>Support</span>
          </a>
        </li>
        <li style="list-style:none">
          <a href="#" id="logoutBtn" style="display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:8px;text-decoration:none;font-family:'Roboto Mono',monospace;font-size:14px;font-weight:500;color:#ba1a1a;transition:background 0.15s"
            onmouseover="this.style.background='#ffdad6'" onmouseout="this.style.background='transparent'">
            <span class="material-symbols-outlined" style="font-size:22px">logout</span>
            <span>Sign Out</span>
          </a>
        </li>
      </ul>
    </div>`;

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);
}

function renderMobileNav() {
  const active = getActivePage();
  const el = document.getElementById('mobileNav');
  if (!el) return;
  el.style.cssText = 'display:flex;width:100%';
  el.innerHTML = NAV_ITEMS.map(item => {
    const isActive = active === item.href;
    return `
      <a href="${item.href}" style="
        flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;
        padding:8px 4px;text-decoration:none;
        color:${isActive?'#006e25':'#3e4a3c'};
        font-family:'Roboto Mono',monospace;font-size:10px;font-weight:${isActive?'700':'500'};
        border-top:${isActive?'2px solid #006e25':'2px solid transparent'};
        transition:color 0.15s;
      ">
        <span class="material-symbols-outlined" style="font-size:22px;font-variation-settings:'FILL' ${isActive?1:0}">${item.icon}</span>
        <span>${item.label}</span>
      </a>`;
  }).join('');
}

function updateUserInfo() {
  const el = document.getElementById('userInitial');
  if (el && currentUser) el.textContent = currentUser.fullName.charAt(0).toUpperCase();
}

async function logout(e) {
  e.preventDefault();
  await fetch('/api/logout', { method: 'POST' });
  window.location.href = '/login';
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.style.background = type === 'success' ? '#006e25' : '#ba1a1a';
  toast.style.display = 'block';
  toast.style.opacity = '1';
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => { toast.style.display = 'none'; }, 300);
  }, 3000);
}

document.addEventListener('DOMContentLoaded', initNav);
