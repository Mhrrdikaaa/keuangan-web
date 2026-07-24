function exportPDF() {
    const element = document.getElementById('laporanSection');

    showToast('Membuat PDF...', 'success');

    const bulanNama = document.getElementById('filterBulan').selectedOptions[0].text;
    const tahun = document.getElementById('filterTahun').value;
    const akunNama = state.currentUser || 'Akun';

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

    const container = document.createElement('div');
    container.style.cssText = 'padding:20px;font-family:Inter,system-ui,sans-serif;background:white;color:#1e293b;';

    const header = document.createElement('div');
    header.style.cssText =
        'text-align:center;font-size:20px;font-weight:bold;padding:10px 0;color:#6366f1;border-bottom:2px solid #6366f1;margin-bottom:10px;';
    header.textContent = 'Laporan Keuangan';

    const subHeader = document.createElement('div');
    subHeader.style.cssText = 'text-align:center;font-size:14px;color:#64748b;margin-bottom:15px;';
    subHeader.textContent = `Akun: ${akunNama} | ${bulanNama} ${tahun}`;

    const clone = element.cloneNode(true);

    clone.querySelectorAll('.no-print, .filter-bar, .btn, button').forEach(el => {
        if (el.tagName === 'BUTTON' || el.classList.contains('no-print') || el.closest('.filter-bar')) {
            el.remove();
        }
    });

    const chartWrap = clone.querySelector('.chart-wrap');
    if (chartWrap) chartWrap.remove();

    clone.style.cssText = 'background:white;padding:10px;';

    container.appendChild(header);
    container.appendChild(subHeader);
    container.appendChild(clone);

    const footer = document.createElement('div');
    footer.style.cssText =
        'text-align:center;font-size:11px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:10px;margin-top:15px;';
    footer.textContent = `Dicetak: ${new Date().toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit' })}`;
    container.appendChild(footer);

    html2pdf().set(opt).from(container).save().then(() => {
        showToast('PDF berhasil diekspor!', 'success');
    }).catch((err) => {
        console.error(err);
        showToast('Gagal ekspor PDF: ' + err.message, 'error');
    });
}
