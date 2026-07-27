let state = {
    transaksi: [],
    chartInstance: null,
    currentUser: null
};

const USERS_KEY = 'keuanganUsers';
const SESSION_KEY = 'keuanganSession';

// ============================================
// AUTH
// ============================================
function switchAuthTab(tab) {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
    document.getElementById(tab.dataset.form).classList.add('active');
}

function getUsers() {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : [];
}

function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function register(e) {
    e.preventDefault();
    const username = document.getElementById('registerUsername').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirm = document.getElementById('registerConfirm').value;

    if (!username || !password) {
        showToast('Mohon isi semua field!', 'error');
        return;
    }
    if (password.length < 3) {
        showToast('Password minimal 3 karakter!', 'error');
        return;
    }
    if (password !== confirm) {
        showToast('Password tidak cocok!', 'error');
        return;
    }

    const users = getUsers();
    if (users.find(u => u.username === username)) {
        showToast('Username sudah terdaftar!', 'error');
        return;
    }

    users.push({ username, password });
    saveUsers(users);
    showToast('Registrasi berhasil! Silakan login.', 'success');

    document.getElementById('registerForm').reset();
    document.querySelector('.auth-tab[data-form="loginForm"]').click();
}

function login(e) {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!username || !password) {
        showToast('Mohon isi username dan password!', 'error');
        return;
    }

    const users = getUsers();
    const user = users.find(u => u.username === username && u.password === password);
    if (!user) {
        showToast('Username atau password salah!', 'error');
        return;
    }

    state.currentUser = username;
    localStorage.setItem(SESSION_KEY, JSON.stringify({ username }));
    document.getElementById('loginForm').reset();
    enterApp();
}

function logout() {
    state.currentUser = null;
    localStorage.removeItem(SESSION_KEY);
    document.getElementById('authSection').style.display = 'flex';
    document.getElementById('appSection').style.display = 'none';
    showToast('Berhasil logout!', 'success');
}

function checkSession() {
    const session = localStorage.getItem(SESSION_KEY);
    if (session) {
        const { username } = JSON.parse(session);
        const users = getUsers();
        if (users.find(u => u.username === username)) {
            state.currentUser = username;
            enterApp();
            return true;
        }
    }
    document.getElementById('authSection').style.display = 'flex';
    document.getElementById('appSection').style.display = 'none';
    return false;
}

function enterApp() {
    document.getElementById('authSection').style.display = 'none';
    document.getElementById('appSection').style.display = 'block';
    document.getElementById('userDisplay').textContent = state.currentUser;
    initDashboard();
    loadData();
}

// ============================================
// INIT
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        updateDarkIcon(true);
    }

    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.addEventListener('click', function() { switchAuthTab(this); });
    });

    document.getElementById('loginForm').addEventListener('submit', login);
    document.getElementById('registerForm').addEventListener('submit', register);
    document.getElementById('btnLogout').addEventListener('click', logout);

    const toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);

    if (!checkSession()) return;
});

function initDashboard() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('inputTanggal').value = today;

    const tahunSekarang = new Date().getFullYear();
    const selectTahun = document.getElementById('filterTahun');
    selectTahun.innerHTML = '';
    for (let y = tahunSekarang - 3; y <= tahunSekarang + 1; y++) {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        if (y === tahunSekarang) opt.selected = true;
        selectTahun.appendChild(opt);
    }

    const bulanSekarang = String(new Date().getMonth() + 1).padStart(2, '0');
    document.getElementById('filterBulan').value = bulanSekarang;

    document.getElementById('formTransaksi').addEventListener('submit', function(e) {
        e.preventDefault();
        tambahTransaksi();
    });

    document.getElementById('formEdit').addEventListener('submit', function(e) {
        e.preventDefault();
        simpanEdit();
    });

    document.getElementById('darkModeToggle').addEventListener('click', toggleDarkMode);

    document.getElementById('filterBulan').addEventListener('change', renderLaporan);
    document.getElementById('filterTahun').addEventListener('change', renderLaporan);

    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        updateDarkIcon(true);
    }
}

// ============================================
// DATA PERSISTENCE
// ============================================
function getDataKey() {
    return `keuanganData_${state.currentUser}`;
}

function loadData() {
    const saved = localStorage.getItem(getDataKey());
    state.transaksi = saved ? JSON.parse(saved) : [];
    renderTabel();
    updateSaldo();
    renderLaporan();
}

function saveData() {
    localStorage.setItem(getDataKey(), JSON.stringify(state.transaksi));
}

function getTransaksiAktif() {
    return state.transaksi;
}

// ============================================
// CRUD TRANSAKSI
// ============================================
function tambahTransaksi() {
    const tanggal = document.getElementById('inputTanggal').value;
    const jenis = document.getElementById('inputJenis').value;
    const kategori = document.getElementById('inputKategori').value;
    const keterangan = document.getElementById('inputKeterangan').value.trim();
    const nominal = parseInt(document.getElementById('inputNominal').value.replace(/\./g, ''));

    if (!tanggal || !keterangan || !nominal || nominal <= 0) {
        showToast('Mohon lengkapi semua data dengan benar!', 'error');
        return;
    }

    state.transaksi.push({
        id: Date.now().toString(),
        tanggal, jenis, kategori, keterangan, nominal
    });
    saveData();

    document.getElementById('inputKeterangan').value = '';
    document.getElementById('inputNominal').value = '';
    document.getElementById('inputTanggal').value = new Date().toISOString().split('T')[0];

    renderTabel();
    updateSaldo();
    renderLaporan();
    showToast('Transaksi berhasil ditambahkan!', 'success');
}

function hapusTransaksi(id) {
    if (!confirm('Yakin ingin menghapus transaksi ini?')) return;
    state.transaksi = state.transaksi.filter(t => t.id !== id);
    saveData();
    renderTabel();
    updateSaldo();
    renderLaporan();
    showToast('Transaksi dihapus!', 'success');
}

function editTransaksi(id) {
    const item = state.transaksi.find(t => t.id === id);
    if (!item) return;

    document.getElementById('editIdHidden').value = id;
    document.getElementById('editTanggal').value = item.tanggal;
    document.getElementById('editJenis').value = item.jenis;
    document.getElementById('editKategori').value = item.kategori;
    document.getElementById('editKeterangan').value = item.keterangan;
    document.getElementById('editNominal').value = formatRupiah(item.nominal);

    document.getElementById('modalEdit').classList.add('active');
}

function simpanEdit() {
    const id = document.getElementById('editIdHidden').value;
    const index = state.transaksi.findIndex(t => t.id === id);
    if (index === -1) return;

    state.transaksi[index] = {
        id,
        tanggal: document.getElementById('editTanggal').value,
        jenis: document.getElementById('editJenis').value,
        kategori: document.getElementById('editKategori').value,
        keterangan: document.getElementById('editKeterangan').value.trim(),
        nominal: parseInt(document.getElementById('editNominal').value.replace(/\./g, ''))
    };
    saveData();

    closeModal();
    renderTabel();
    updateSaldo();
    renderLaporan();
    showToast('Transaksi berhasil diupdate!', 'success');
}

function closeModal() {
    document.getElementById('modalEdit').classList.remove('active');
}

document.getElementById('modalEdit').addEventListener('click', function(e) {
    if (e.target === this) closeModal();
});

// ============================================
// RENDER
// ============================================
function renderTabel() {
    const tbody = document.getElementById('tabelBody');

    if (state.transaksi.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-state">Belum ada transaksi</td></tr>`;
        return;
    }

    const sorted = [...state.transaksi].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id.localeCompare(a.id));

    tbody.innerHTML = sorted.map(t => {
        const isIncome = t.jenis === 'pemasukan';
        const badgeClass = isIncome ? 'badge-pemasukan' : 'badge-pengeluaran';
        const iconHref = isIncome ? '#icon-arrow-up' : '#icon-arrow-down';
        const label = isIncome ? 'Pemasukan' : 'Pengeluaran';
        const nominalClass = isIncome ? 'nominal-plus' : 'nominal-minus';
        const sign = isIncome ? '+' : '-';

        return `
            <tr>
                <td>${formatTanggal(t.tanggal)}</td>
                <td><span class="badge ${badgeClass}"><svg width="12" height="12"><use href="${iconHref}"/></svg> ${label}</span></td>
                <td>${t.kategori || '-'}</td>
                <td>${t.keterangan}</td>
                <td class="${nominalClass}">${sign} Rp ${formatRupiah(t.nominal)}</td>
                <td class="no-print" style="white-space:nowrap">
                    <button class="action-btn edit" onclick="editTransaksi('${t.id}')" title="Edit">
                        <svg width="16" height="16"><use href="#icon-edit"/></svg>
                    </button>
                    <button class="action-btn delete" onclick="hapusTransaksi('${t.id}')" title="Hapus">
                        <svg width="16" height="16"><use href="#icon-trash"/></svg>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function updateSaldo() {
    const total = state.transaksi.reduce((sum, t) => {
        return t.jenis === 'pemasukan' ? sum + t.nominal : sum - t.nominal;
    }, 0);

    const el = document.getElementById('saldoAkhir');
    const abs = Math.abs(total);
    el.textContent = (total < 0 ? '- ' : '') + 'Rp ' + formatRupiah(abs);

    const ring = document.getElementById('saldoRing');
    const all = state.transaksi.reduce((s, t) => s + t.nominal, 0);
    const totalIn = state.transaksi.filter(t => t.jenis === 'pemasukan').reduce((s, t) => s + t.nominal, 0);
    const pct = totalIn > 0 ? Math.min((total / totalIn) * 100, 100) : 0;
    ring.setAttribute('stroke-dasharray', Math.max(pct, 0) + ', 100');

    const persen = document.getElementById('saldoPersen');
    if (persen) persen.textContent = Math.round(pct) + '%';
}

// ============================================
// DARK MODE
// ============================================
function updateDarkIcon(isDark) {
    const btn = document.getElementById('darkModeToggle');
    const icon = btn.querySelector('use');
    icon.setAttribute('href', isDark ? '#icon-sun' : '#icon-moon');
}

function toggleDarkMode() {
    const html = document.documentElement;
    const isDark = html.getAttribute('data-theme') === 'dark';

    if (isDark) {
        html.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
    } else {
        html.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
    }
    updateDarkIcon(!isDark);
}

// ============================================
// UTILITY
// ============================================
function togglePassword(btn, inputId) {
    const input = document.getElementById(inputId);
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    const icon = btn.querySelector('use');
    icon.setAttribute('href', isPassword ? '#icon-eye-off' : '#icon-eye');
}

function formatRupiah(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function formatNominalInput(input) {
    let value = input.value.replace(/[^0-9]/g, '');
    if (value) {
        input.value = formatRupiah(parseInt(value, 10));
    } else {
        input.value = '';
    }
}

function formatTanggal(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric'
    });
}

function showToast(message, type = 'success') {
    const container = document.querySelector('.toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast ' + type;

    const iconHref = type === 'success' ? '#icon-check' : '#icon-alert';
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('width', '20');
    icon.setAttribute('height', '20');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', iconHref);
    icon.appendChild(use);

    const text = document.createElement('span');
    text.textContent = message;

    toast.appendChild(icon);
    toast.appendChild(text);
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-out');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeModal();
});
