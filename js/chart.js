function renderLaporan() {
    const bulan = document.getElementById('filterBulan').value;
    const tahun = document.getElementById('filterTahun').value;
    const filterDate = `${tahun}-${bulan}`;

    const transaksiAktif = getTransaksiAktif();
    const filtered = transaksiAktif.filter(t => t.tanggal.startsWith(filterDate));

    const totalMasuk = filtered.filter(t => t.jenis === 'pemasukan').reduce((s, t) => s + t.nominal, 0);
    const totalKeluar = filtered.filter(t => t.jenis === 'pengeluaran').reduce((s, t) => s + t.nominal, 0);
    const saldo = totalMasuk - totalKeluar;

    document.getElementById('totalPemasukan').textContent = `Rp ${formatRupiah(totalMasuk)}`;
    document.getElementById('totalPengeluaran').textContent = `Rp ${formatRupiah(totalKeluar)}`;
    document.getElementById('saldoBulan').textContent = `Rp ${formatRupiah(Math.abs(saldo))}`;
    document.getElementById('saldoBulan').style.color = saldo >= 0 ? '#22c55e' : '#ef4444';
    if (saldo < 0) document.getElementById('saldoBulan').textContent = `- Rp ${formatRupiah(Math.abs(saldo))}`;
    document.getElementById('jumlahTransaksi').textContent = filtered.length;

    const tbody = document.getElementById('laporanTableBody');
    if (filtered.length === 0) {
        tbody.innerHTML =
            `<tr><td colspan="5" class="empty-state">Tidak ada transaksi pada bulan ini</td></tr>`;
    } else {
        const sorted = [...filtered].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
        tbody.innerHTML = sorted.map(t => {
            const isIncome = t.jenis === 'pemasukan';
            const badgeClass = isIncome ? 'badge badge-pemasukan' : 'badge badge-pengeluaran';
            const iconHref = isIncome ? '#icon-arrow-up' : '#icon-arrow-down';
            const label = isIncome ? 'Pemasukan' : 'Pengeluaran';
            const nominalDisplay = isIncome ? `+ Rp ${formatRupiah(t.nominal)}` : `- Rp ${formatRupiah(t.nominal)}`;
            const nominalClass = isIncome ? 'nominal-plus' : 'nominal-minus';

            return `
                <tr>
                    <td>${formatTanggal(t.tanggal)}</td>
                    <td><span class="${badgeClass}"><svg width="12" height="12"><use href="${iconHref}"/></svg> ${label}</span></td>
                    <td>${t.kategori || '-'}</td>
                    <td>${t.keterangan}</td>
                    <td class="${nominalClass}">${nominalDisplay}</td>
                </tr>
            `;
        }).join('');
    }

    renderChart(filtered);
}

function renderChart(data) {
    const ctx = document.getElementById('grafikBulanan').getContext('2d');

    const map = {};
    data.forEach(t => {
        if (!map[t.tanggal]) map[t.tanggal] = { pemasukan: 0, pengeluaran: 0 };
        if (t.jenis === 'pemasukan') map[t.tanggal].pemasukan += t.nominal;
        else map[t.tanggal].pengeluaran += t.nominal;
    });

    const labels = Object.keys(map).sort();
    const pemasukanData = labels.map(d => map[d].pemasukan);
    const pengeluaranData = labels.map(d => map[d].pengeluaran);

    if (state.chartInstance) {
        state.chartInstance.destroy();
        state.chartInstance = null;
    }

    const textColor = getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#1e293b';
    const gridColor = getComputedStyle(document.documentElement).getPropertyValue('--card-border').trim() || 'rgba(0,0,0,0.05)';

    if (labels.length === 0) {
        state.chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Belum ada data'],
                datasets: [
                    { label: 'Pemasukan', data: [0], backgroundColor: '#22c55e' },
                    { label: 'Pengeluaran', data: [0], backgroundColor: '#ef4444' }
                ]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: { color: textColor }
                    }
                },
                scales: {
                    y: {
                        ticks: { color: textColor },
                        grid: { color: gridColor }
                    },
                    x: {
                        ticks: { color: textColor },
                        grid: { color: gridColor }
                    }
                }
            }
        });
        return;
    }

    state.chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels.map(d => formatTanggal(d)),
            datasets: [{
                label: 'Pemasukan',
                data: pemasukanData,
                backgroundColor: 'rgba(34, 197, 94, 0.7)',
                borderColor: '#22c55e',
                borderWidth: 1
            }, {
                label: 'Pengeluaran',
                data: pengeluaranData,
                backgroundColor: 'rgba(239, 68, 68, 0.7)',
                borderColor: '#ef4444',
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
                    grid: { color: gridColor }
                },
                x: {
                    ticks: { color: textColor },
                    grid: { color: gridColor }
                }
            }
        }
    });
}

document.addEventListener('DOMContentLoaded', function() {
    const observer = new MutationObserver(() => {
        if (state.chartInstance) {
            const textColor = getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#1e293b';
            const gridColor = getComputedStyle(document.documentElement).getPropertyValue('--card-border').trim() || 'rgba(0,0,0,0.05)';
            state.chartInstance.options.plugins.legend.labels.color = textColor;
            state.chartInstance.options.scales.y.ticks.color = textColor;
            state.chartInstance.options.scales.x.ticks.color = textColor;
            state.chartInstance.options.scales.y.grid.color = gridColor;
            state.chartInstance.options.scales.x.grid.color = gridColor;
            state.chartInstance.update('none');
        }
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
});
