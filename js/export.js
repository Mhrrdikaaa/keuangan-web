// ============================================
// EXPORT PDF
// ============================================

function exportPDF() {
    const element = document.getElementById('laporanSection');

    showToast('⏳ Sedang membuat PDF...', 'success');

    const bulanNama = document.getElementById('filterBulan').selectedOptions[0].text;
    const tahun = document.getElementById('filterTahun').value;
    const akunNama = state.akunAktif || 'Utama';

    const opt = {
        margin: [10, 10, 10, 10],
        filename: `Laporan_${akunNama}_${bulanNama}_${tahun}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
            scale: 2,
            useCORS: true,
            letterRendering: true,
            backgroundColor: '#ffffff'
        },
        jsPDF: {
            unit: 'mm',
            format: 'a4',
            orientation: 'portrait'
        },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };

    // Buat container untuk PDF dengan styling khusus
    const container = document.createElement('div');
    container.style.cssText = 'padding:20px;font-family:Segoe UI,sans-serif;background:white;color:#333;';

    // Header
    const header = document.createElement('div');
    header.style.cssText =
        'text-align:center;font-size:20px;font-weight:bold;padding:10px 0;color:#667eea;border-bottom:2px solid #667eea;margin-bottom:10px;';
    header.textContent = '📊 Laporan Keuangan';

    const subHeader = document.createElement('div');
    subHeader.style.cssText = 'text-align:center;font-size:14px;color:#666;margin-bottom:15px;';
    subHeader.textContent = `Akun: ${akunNama} | ${bulanNama} ${tahun}`;

    // Clone element laporan
    const clone = element.cloneNode(true);

    // Hapus tombol dan filter
    clone.querySelectorAll('.no-print, .filter-row, .btn, button').forEach(el => {
        if (el.tagName === 'BUTTON' || el.classList.contains('no-print') || el.closest('.filter-row')) {
            el.remove();
        }
    });

    // Hapus grafik dari clone (karena chart.js tidak bisa di-render di PDF dengan mudah)
    const chartContainer = clone.querySelector('.chart-container');
    if (chartContainer) chartContainer.remove();

    // Rapikan tampilan clone
    clone.style.cssText = 'background:white;padding:10px;';

    // Gabungkan
    container.appendChild(header);
    container.appendChild(subHeader);
    container.appendChild(clone);

    // Tambahkan footer
    const footer = document.createElement('div');
    footer.style.cssText =
        'text-align:center;font-size:11px;color:#999;border-top:1px solid #eee;padding-top:10px;margin-top:15px;';
    footer.textContent = `Dicetak: ${new Date().toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit' })}`;
    container.appendChild(footer);

    html2pdf().set(opt).from(container).save().then(() => {
        showToast('✅ PDF berhasil diekspor!', 'success');
    }).catch((err) => {
        console.error(err);
        showToast('❌ Gagal ekspor PDF: ' + err.message, 'error');
    });
}