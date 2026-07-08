// ============================================
// CHART - GRAFIK BULANAN
// ============================================

function renderLaporan() {
    const bulan = document.getElementById('filterBulan').value;
    const tahun = document.getElementById('filterTahun').value;
    const filterDate = `${tahun}-${bulan}`;

    const transaksiAktif = getTransaksiAktif();
    const filtered = transaksiAktif.filter(t => t.tanggal.startsWith(filterDate));

    // Ringkasan
    const totalMasuk = filtered.filter(t => t.jenis === 'pemasukan').reduce((s, t) => s + t.nominal, 0);
    const totalKeluar = filtered.filter(t => t.jenis === 'pengeluaran').reduce((s, t) => s + t.nominal, 0);
    const saldo = totalMasuk - totalKeluar;

    document.getElementById('totalPemasukan').textContent = `Rp ${formatRupiah(totalMasuk)}`;
    document.getElementById('totalPengeluaran').textContent = `Rp ${formatRupiah(totalKeluar)}`;
    document.getElementById('saldoBulan').textContent = `Rp ${formatRupiah(Math.abs(saldo))}`;
    document.getElementById('saldoBulan').style.color = saldo >= 0 ? '#4caf50' : '#ff6b6b';
    if (saldo < 0) document.getElementById('saldoBulan').textContent = `- Rp ${formatRupiah(Math.abs(saldo))}`;
    document.getElementById('jumlahTransaksi').textContent = filtered.length;

    // Tabel laporan
    const tbody = document.getElementById('laporanTableBody');
    if (filtered.length === 0) {
        tbody.innerHTML =
            `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:30px;">Tidak ada transaksi pada bulan ini</td></tr>`;
    } else {
        const sorted = [...filtered].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
        tbody.innerHTML = sorted.map(t => {
            const nominalDisplay = t.jenis === 'pemasukan' ?
                `+ Rp ${formatRupiah(t.nominal)}` :
                `- Rp ${formatRupiah(t.nominal)}`;
            const nominalClass = t.jenis === 'pemasukan' ? 'nominal-plus' : 'nominal-minus';
            const jenisLabel = t.jenis === 'pemasukan' ?
                `<span class="badge-pemasukan">Pemasukan</span>` :
                `<span class="badge-pengeluaran">Pengeluaran</span>`;
            return `
                <tr>
                    <td>${formatTanggal(t.tanggal)}</td>
                    <td>${jenisLabel}</td>
                    <td>${t.kategori || '-'}</td>
                    <td>${t.keterangan}</td>
                    <td class="${nominalClass}">${nominalDisplay}</td>
                </tr>
            `;
        }).join('');
    }

    // Grafik
    renderChart(filtered);
}

function renderChart(data) {
    const ctx = document.getElementById('grafikBulanan').getContext('2d');

    // Kelompokkan per tanggal
    const map = {};
    data.forEach(t => {
        if (!map[t.tanggal]) map[t.tanggal] = { pemasukan: 0, pengeluaran: 0 };
        if (t.jenis === 'pemasukan') map[t.tanggal].pemasukan += t.nominal;
        else map[t.tanggal].pengeluaran += t.nominal;
    });

    const labels = Object.keys(map).sort();
    const pemasukanData = labels.map(d => map[d].pemasukan);
    const pengeluaranData = labels.map(d => map[d].pengeluaran);

    // Hapus chart sebelumnya
    if (state.chartInstance) {
        state.chartInstance.destroy();
        state.chartInstance = null;
    }

    if (labels.length === 0) {
        state.chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Belum ada data'],
                datasets: [
                    { label: 'Pemasukan', data: [0], backgroundColor: '#4caf50' },
                    { label: 'Pengeluaran', data: [0], backgroundColor: '#ff6b6b' }
                ]
            },
            options: {
                responsive: true,
                plugins: { 
                    legend: { 
                        position: 'top',
                        labels: { color: getComputedStyle(document.documentElement).getPropertyValue('--text-primary').trim() || '#333' }
                    } 
                }
            }
        });
        return;
    }

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#e0e0e0' : '#333333';

    state.chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels.map(d => formatTanggal(d)),
            datasets: [{
                label: 'Pemasukan',
                data: pemasukanData,
                backgroundColor: 'rgba(76, 175, 80, 0.7)',
                borderColor: '#4caf50',
                borderWidth: 1
            }, {
                label: 'Pengeluaran',
                data: pengeluaranData,
                backgroundColor: 'rgba(255, 107, 107, 0.7)',
                borderColor: '#ff6b6b',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'top',
                    labels: { color: textColor }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': Rp ' + formatRupiah(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: textColor,
                        callback: function(value) { return 'Rp ' + formatRupiah(value); }
                    },
                    grid: {
                        color: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'
                    }
                },
                x: {
                    ticks: {
                        color: textColor
                    },
                    grid: {
                        color: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'
                    }
                }
            }
        }
    });
}

// Update chart saat dark mode berubah
document.addEventListener('DOMContentLoaded', function() {
    const observer = new MutationObserver(() => {
        if (state.chartInstance) {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            const textColor = isDark ? '#e0e0e0' : '#333333';
            state.chartInstance.options.plugins.legend.labels.color = textColor;
            state.chartInstance.options.scales.y.ticks.color = textColor;
            state.chartInstance.options.scales.x.ticks.color = textColor;
            state.chartInstance.update();
        }
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
});