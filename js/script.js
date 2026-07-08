// ============================================
// DATA & STATE
// ============================================
let state = {
    akun: [],
    akunAktif: null,
    transaksi: [],
    chartInstance: null
};

const STORAGE_KEY = 'keuanganMultiAkun';

// ============================================
// INIT
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    // Set tanggal hari ini
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('inputTanggal').value = today;

    // Isi dropdown tahun
    const tahunSekarang = new Date().getFullYear();
    const selectTahun = document.getElementById('filterTahun');
    for (let y = tahunSekarang - 3; y <= tahunSekarang + 1; y++) {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        if (y === tahunSekarang) opt.selected = true;
        selectTahun.appendChild(opt);
    }

    // Set bulan saat ini
    const bulanSekarang = String(new Date().getMonth() + 1).padStart(2, '0');
    document.getElementById('filterBulan').value = bulanSekarang;

    // Load data
    loadData();

    // Event form tambah
    document.getElementById('formTransaksi').addEventListener('submit', function(e) {
        e.preventDefault();
        tambahTransaksi();
    });

    // Event form edit
    document.getElementById('formEdit').addEventListener('submit', function(e) {
        e.preventDefault();
        simpanEdit();
    });

    // Event change akun
    document.getElementById('pilihAkun').addEventListener('change', function() {
        pilihAkun(this.value);
    });

    // Dark mode toggle
    document.getElementById('darkModeToggle').addEventListener('click', toggleDarkMode);

    // Auto render laporan saat filter berubah
    document.getElementById('filterBulan').addEventListener('change', renderLaporan);
    document.getElementById('filterTahun').addEventListener('change', renderLaporan);

    // Load dark mode preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.getElementById('darkModeToggle').textContent = '☀️';
    }
});

// ============================================
// DATA PERSISTENCE
// ============================================
function loadData() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        const data = JSON.parse(saved);
        state.akun = data.akun || [];
        state.akunAktif = data.akunAktif || null;
        state.transaksi = data.transaksi || {};
    } else {
        // Default akun
        state.akun = ['Utama'];
        state.akunAktif = 'Utama';
        state.transaksi = { 'Utama': [] };
        saveData();
    }
    renderAkunSelect();
    renderTabel();
    updateSaldo();
    renderLaporan();
}

function saveData() {
    const data = {
        akun: state.akun,
        akunAktif: state.akunAktif,
        transaksi: state.transaksi
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getTransaksiAktif() {
    if (!state.akunAktif || !state.transaksi[state.akunAktif]) {
        return [];
    }
    return state.transaksi[state.akunAktif];
}

function setTransaksiAktif(data) {
    state.transaksi[state.akunAktif] = data;
    saveData();
}

// ============================================
// MULTI AKUN
// ============================================
function renderAkunSelect() {
    const select = document.getElementById('pilihAkun');
    select.innerHTML = '';
    state.akun.forEach(akun => {
        const opt = document.createElement('option');
        opt.value = akun;
        opt.textContent = akun;
        if (akun === state.akunAktif) opt.selected = true;
        select.appendChild(opt);
    });
}

function tambahAkun() {
    const input = document.getElementById('inputAkunBaru');
    const nama = input.value.trim();
    if (!nama) {
        showToast('Masukkan nama akun!', 'error');
        return;
    }
    if (state.akun.includes(nama)) {
        showToast('Akun sudah ada!', 'error');
        return;
    }
    state.akun.push(nama);
    state.transaksi[nama] = [];
    state.akunAktif = nama;
    saveData();
    renderAkunSelect();
    renderTabel();
    updateSaldo();
    renderLaporan();
    input.value = '';
    showToast(`✅ Akun "${nama}" berhasil ditambahkan!`, 'success');
}

function hapusAkun() {
    if (state.akun.length <= 1) {
        showToast('Minimal harus ada 1 akun!', 'error');
        return;
    }
    const akun = state.akunAktif;
    if (!confirm(`Yakin ingin menghapus akun "${akun}" beserta semua transaksinya?`)) return;

    state.akun = state.akun.filter(a => a !== akun);
    delete state.transaksi[akun];
    state.akunAktif = state.akun[0];
    saveData();
    renderAkunSelect();
    renderTabel();
    updateSaldo();
    renderLaporan();
    showToast(`🗑️ Akun "${akun}" dihapus!`, 'success');
}

function pilihAkun(nama) {
    if (nama === state.akunAktif) return;
    state.akunAktif = nama;
    saveData();
    renderTabel();
    updateSaldo();
    renderLaporan();
    showToast(`📁 Berpindah ke akun "${nama}"`, 'success');
}

// ============================================
// CRUD TRANSAKSI
// ============================================
function tambahTransaksi() {
    const tanggal = document.getElementById('inputTanggal').value;
    const jenis = document.getElementById('inputJenis').value;
    const kategori = document.getElementById('inputKategori').value;
    const keterangan = document.getElementById('inputKeterangan').value.trim();
    const nominal = parseInt(document.getElementById('inputNominal').value);

    if (!tanggal || !keterangan || !nominal || nominal <= 0) {
        showToast('Mohon lengkapi semua data dengan benar!', 'error');
        return;
    }

    const transaksiAktif = getTransaksiAktif();
    const id = Date.now().toString();
    transaksiAktif.push({
        id,
        tanggal,
        jenis,
        kategori,
        keterangan,
        nominal
    });
    setTransaksiAktif(transaksiAktif);

    // Reset form
    document.getElementById('inputKeterangan').value = '';
    document.getElementById('inputNominal').value = '';
    document.getElementById('inputTanggal').value = new Date().toISOString().split('T')[0];

    renderTabel();
    updateSaldo();
    renderLaporan();
    showToast('✅ Transaksi berhasil ditambahkan!', 'success');
}

function hapusTransaksi(id) {
    if (!confirm('Yakin ingin menghapus transaksi ini?')) return;
    let transaksiAktif = getTransaksiAktif();
    transaksiAktif = transaksiAktif.filter(t => t.id !== id);
    setTransaksiAktif(transaksiAktif);
    renderTabel();
    updateSaldo();
    renderLaporan();
    showToast('🗑️ Transaksi dihapus!', 'success');
}

function editTransaksi(id) {
    const transaksiAktif = getTransaksiAktif();
    const item = transaksiAktif.find(t => t.id === id);
    if (!item) return;

    document.getElementById('editIdHidden').value = id;
    document.getElementById('editTanggal').value = item.tanggal;
    document.getElementById('editJenis').value = item.jenis;
    document.getElementById('editKategori').value = item.kategori;
    document.getElementById('editKeterangan').value = item.keterangan;
    document.getElementById('editNominal').value = item.nominal;

    document.getElementById('modalEdit').classList.add('active');
}

function simpanEdit() {
    const id = document.getElementById('editIdHidden').value;
    let transaksiAktif = getTransaksiAktif();
    const index = transaksiAktif.findIndex(t => t.id === id);
    if (index === -1) return;

    transaksiAktif[index] = {
        id,
        tanggal: document.getElementById('editTanggal').value,
        jenis: document.getElementById('editJenis').value,
        kategori: document.getElementById('editKategori').value,
        keterangan: document.getElementById('editKeterangan').value.trim(),
        nominal: parseInt(document.getElementById('editNominal').value)
    };
    setTransaksiAktif(transaksiAktif);

    closeModal();
    renderTabel();
    updateSaldo();
    renderLaporan();
    showToast('✅ Transaksi berhasil diupdate!', 'success');
}

function closeModal() {
    document.getElementById('modalEdit').classList.remove('active');
}

// Klik di luar modal untuk menutup
document.getElementById('modalEdit').addEventListener('click', function(e) {
    if (e.target === this) closeModal();
});

// ============================================
// RENDER
// ============================================
function renderTabel() {
    const tbody = document.getElementById('tabelBody');
    const transaksiAktif = getTransaksiAktif();

    if (transaksiAktif.length === 0) {
        tbody.innerHTML =
            `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:30px;">Belum ada transaksi di akun ini</td></tr>`;
        return;
    }

    const sorted = [...transaksiAktif].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id.localeCompare(a.id));

    tbody.innerHTML = sorted.map(t => {
        const jenisLabel = t.jenis === 'pemasukan' ?
            `<span class="badge-pemasukan">⬆ Pemasukan</span>` :
            `<span class="badge-pengeluaran">⬇ Pengeluaran</span>`;

        const nominalClass = t.jenis === 'pemasukan' ? 'nominal-plus' : 'nominal-minus';
        const nominalDisplay = t.jenis === 'pemasukan' ?
            `+ Rp ${formatRupiah(t.nominal)}` :
            `- Rp ${formatRupiah(t.nominal)}`;

        const tgl = formatTanggal(t.tanggal);

        return `
            <tr>
                <td>${tgl}</td>
                <td>${jenisLabel}</td>
                <td>${t.kategori || '-'}</td>
                <td>${t.keterangan}</td>
                <td class="${nominalClass}">${nominalDisplay}</td>
                <td class="no-print">
                    <button class="action-btn edit" onclick="editTransaksi('${t.id}')">✏️ Edit</button>
                    <button class="action-btn delete" onclick="hapusTransaksi('${t.id}')">🗑️</button>
                </td>
            </tr>
        `;
    }).join('');
}

function updateSaldo() {
    const transaksiAktif = getTransaksiAktif();
    const total = transaksiAktif.reduce((sum, t) => {
        return t.jenis === 'pemasukan' ? sum + t.nominal : sum - t.nominal;
    }, 0);

    const el = document.getElementById('saldoAkhir');
    el.textContent = `Rp ${formatRupiah(Math.abs(total))}`;
    el.className = 'saldo-akhir ' + (total >= 0 ? 'positif' : 'negatif');
    if (total < 0) el.textContent = `- Rp ${formatRupiah(Math.abs(total))}`;
}

// ============================================
// LAPORAN (dipindah ke laporan.js)
// ============================================
// Fungsi renderLaporan() dan renderChart() ada di chart.js
// Fungsi exportPDF() ada di export.js

// ============================================
// DARK MODE
// ============================================
function toggleDarkMode() {
    const html = document.documentElement;
    const btn = document.getElementById('darkModeToggle');
    const isDark = html.getAttribute('data-theme') === 'dark';

    if (isDark) {
        html.removeAttribute('data-theme');
        btn.textContent = '🌙';
        localStorage.setItem('theme', 'light');
    } else {
        html.setAttribute('data-theme', 'dark');
        btn.textContent = '☀️';
        localStorage.setItem('theme', 'dark');
    }
}

// ============================================
// UTILITY
// ============================================
function formatRupiah(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function formatTanggal(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

function showToast(message, type = 'success') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(20px)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============================================
// KEYBOARD SHORTCUT
// ============================================
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeModal();
});