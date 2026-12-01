import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BookingItem,
  PackageItem,
  STATUS_LABELS,
  formatRupiah,
} from '../data/photoboothData';

export interface ExportBookingsPdfParams {
  bookings: BookingItem[];
  packages: PackageItem[];
  statusFilterLabel: string;
  searchQuery?: string;
}

export function exportBookingsToPdf({
  bookings,
  packages,
  statusFilterLabel,
  searchQuery,
}: ExportBookingsPdfParams): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const now = new Date();
  const dateStamp = now.toISOString().slice(0, 10);
  const printedAt = now.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Top dark header banner
  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, pageWidth, 27, 'F');
  doc.setFillColor(201, 162, 39);
  doc.rect(0, 27, pageWidth, 1.2, 'F');

  doc.setTextColor(201, 162, 39);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('ESSENTIAL PHOTOBOOTH', marginX, 9.5);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text('Laporan Data Pelanggan & Booking', marginX, 17.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  const filterInfo = searchQuery
    ? `Filter: ${statusFilterLabel} | Pencarian: "${searchQuery}"`
    : `Filter: ${statusFilterLabel}`;
  doc.text(filterInfo, marginX, 23);

  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text(`Dicetak: ${printedAt}`, pageWidth - marginX, 12, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(`Total Data: ${bookings.length} Booking`, pageWidth - marginX, 18.5, {
    align: 'right',
  });

  // Summary KPI cards
  const confirmedOrDoneCount = bookings.filter(
    (b) => b.status === 'confirmed' || b.status === 'done'
  ).length;
  const waitingCount = bookings.filter(
    (b) => b.status === 'pending' || b.status === 'paid'
  ).length;
  const activeRevenue = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.total, 0);

  const kpiCards = [
    { label: 'Total Pelanggan', value: `${bookings.length} Booking` },
    { label: 'Terkonfirmasi / Selesai', value: `${confirmedOrDoneCount} Booking` },
    { label: 'Menunggu Proses', value: `${waitingCount} Booking` },
    { label: 'Total Nilai Booking Aktif', value: formatRupiah(activeRevenue) },
  ];

  const cardGap = 4;
  const cardWidth = (pageWidth - marginX * 2 - cardGap * 3) / 4;
  const cardY = 32;
  const cardH = 16;

  kpiCards.forEach((card, idx) => {
    const x = marginX + idx * (cardWidth + cardGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, cardY, cardWidth, cardH, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(card.label, x + 3.5, cardY + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(card.value, x + 3.5, cardY + 12.2);
  });

  const rows = bookings.map((b, index) => {
    const pkg = packages.find((p) => p.id === b.pkgId);
    const pkgLabel = pkg ? `${pkg.cat}\n${pkg.name}` : '-';
    const payType =
      b.paid === 0.5 ? 'DP 50%' : b.paid === 1 ? 'Lunas' : 'Belum Bayar';
    const payMethod = b.paymentMethod ? `\n${b.paymentMethod}` : '';
    const payAmount =
      typeof b.paymentAmount === 'number' && b.paymentAmount > 0
        ? `\nMasuk: ${formatRupiah(b.paymentAmount)}`
        : '';

    return [
      String(index + 1),
      b.code,
      b.name,
      b.phone,
      pkgLabel,
      `${b.date}\nJam ${b.time}`,
      b.loc || '-',
      `${formatRupiah(b.total)}\n${payType}${payMethod}${payAmount}`,
      STATUS_LABELS[b.status],
      b.notes?.trim() ? b.notes.trim() : '-',
    ];
  });

  autoTable(doc, {
    startY: 53,
    margin: { left: marginX, right: marginX, bottom: 18 },
    head: [
      [
        'No',
        'Kode',
        'Pelanggan',
        'No. WhatsApp',
        'Paket',
        'Jadwal Acara',
        'Lokasi Acara',
        'Pembayaran & Total',
        'Status',
        'Catatan',
      ],
    ],
    body: rows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.6,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      valign: 'top',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [11, 17, 32],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.8,
      cellPadding: 2.5,
      halign: 'left',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 24, fontStyle: 'bold' },
      2: { cellWidth: 30, fontStyle: 'bold' },
      3: { cellWidth: 28 },
      4: { cellWidth: 33 },
      5: { cellWidth: 25 },
      6: { cellWidth: 39 },
      7: { cellWidth: 33 },
      8: { cellWidth: 24, fontStyle: 'bold' },
      9: { cellWidth: 24 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 8) {
        const booking = bookings[data.row.index];
        if (!booking) return;
        if (booking.status === 'confirmed') {
          data.cell.styles.textColor = [4, 120, 87];
        } else if (booking.status === 'paid') {
          data.cell.styles.textColor = [29, 78, 216];
        } else if (booking.status === 'pending') {
          data.cell.styles.textColor = [180, 83, 9];
        } else if (booking.status === 'cancelled') {
          data.cell.styles.textColor = [185, 28, 28];
        } else {
          data.cell.styles.textColor = [71, 85, 105];
        }
      }
    },
  });

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Essential Photobooth · Abadikan Momen Berharga Anda',
      marginX,
      pageHeight - 8
    );
    doc.text(
      `Halaman ${i} dari ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  doc.save(`data-pelanggan-booking-${dateStamp}.pdf`);
}
