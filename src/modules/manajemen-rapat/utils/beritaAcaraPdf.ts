import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { BeritaAcaraData } from './beritaAcaraHtml';
import {
  LOGO_AKREDITASI_FOOTER_DATA_URI,
  LOGO_AKREDITASI_RATIO,
  LOGO_UAM_KOP_DATA_URI,
} from './logoUamBase64';

const PAGE_W = 297; // A4 Landscape width in mm
const PAGE_H = 210; // A4 Landscape height in mm
const MARGIN_X = 14;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

function detectImageFormat(dataUri: string): 'PNG' | 'JPEG' {
  if (dataUri.startsWith('data:image/png')) return 'PNG';
  return 'JPEG';
}

function drawKopSurat(doc: jsPDF): number {
  // Left: UAM horizontal transparent logo (aspect ratio 980 x 348 ≈ 2.816)
  try {
    doc.addImage(LOGO_UAM_KOP_DATA_URI, 'PNG', MARGIN_X, 9, 54, 19.2);
  } catch {
    doc.setFont('times', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(11, 35, 71);
    doc.text('UNIVERSITAS ANWAR MEDIKA', MARGIN_X, 19);
  }

  // Right: Official address block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(17, 24, 39);
  doc.text('UNIVERSITAS ANWAR MEDIKA', PAGE_W - MARGIN_X, 12.5, {
    align: 'right',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(55, 65, 81);
  doc.text('Jalan Raya By Pass Krian KM. 33', PAGE_W - MARGIN_X, 16, {
    align: 'right',
  });
  doc.text('Balongbendo Sidoarjo 61263', PAGE_W - MARGIN_X, 19.2, {
    align: 'right',
  });
  doc.text('Telp. (031) 99892096 - 082233362014', PAGE_W - MARGIN_X, 22.4, {
    align: 'right',
  });
  doc.text('Laman : www.uam.ac.id', PAGE_W - MARGIN_X, 25.6, { align: 'right' });
  doc.text('Surel : univ.anwarmedika@uam.ac.id', PAGE_W - MARGIN_X, 28.8, {
    align: 'right',
  });

  // Divider line
  doc.setDrawColor(31, 41, 55);
  doc.setLineWidth(0.7);
  doc.line(MARGIN_X, 32, PAGE_W - MARGIN_X, 32);

  return 40;
}

function drawFooter(doc: jsPDF, pageNumber: number, totalPages: number) {
  const lineY = PAGE_H - 14.5;
  doc.setDrawColor(209, 213, 219);
  doc.setLineWidth(0.3);
  doc.line(MARGIN_X, lineY, PAGE_W - MARGIN_X, lineY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(107, 114, 128);
  doc.text(`Halaman ${pageNumber} / ${totalPages}`, MARGIN_X, PAGE_H - 8.5);

  const logoH = 9.5;
  const logoW = logoH * LOGO_AKREDITASI_RATIO; // ~34.3 mm
  const logoX = PAGE_W - MARGIN_X - logoW;
  const logoY = lineY + 1.8;

  doc.text('Diakreditasi oleh :', logoX - 2.5, PAGE_H - 8.5, { align: 'right' });
  try {
    doc.addImage(
      LOGO_AKREDITASI_FOOTER_DATA_URI,
      'JPEG',
      logoX,
      logoY,
      logoW,
      logoH
    );
  } catch {
    doc.text(
      'BAN-PT  •  ISO 9001  •  JAS-ANZ  •  KAN',
      PAGE_W - MARGIN_X,
      PAGE_H - 8.5,
      { align: 'right' }
    );
  }
}

export function buildBeritaAcaraPdf(data: BeritaAcaraData): jsPDF {
  const { invitation, minutes, attendance, photos, dekanName, dekanSubtitle } =
    data;

  // Genuine A4 Landscape PDF (297mm x 210mm)
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  // =========================================================
  // HALAMAN 1: NOTULEN RAPAT (A4 LANDSCAPE)
  // =========================================================
  let y = drawKopSurat(doc);

  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(17, 24, 39);
  const titleText = 'NOTULEN RAPAT';
  doc.text(titleText, PAGE_W / 2, y, { align: 'center' });
  const titleW = doc.getTextWidth(titleText);
  doc.setLineWidth(0.4);
  doc.line(PAGE_W / 2 - titleW / 2, y + 1, PAGE_W / 2 + titleW / 2, y + 1);
  y += 8;

  // Metadata block
  const pesertaText =
    attendance.length > 0
      ? `${attendance.length} Peserta Tercatat${invitation.jumlahUndangan ? ` (${invitation.jumlahUndangan} Undangan)` : ''}`
      : invitation.jumlahUndangan
        ? `Pimpinan Fakultas, Kaprodi, Sekprodi & Dosen (${invitation.jumlahUndangan} Undangan)`
        : 'Pimpinan Fakultas, Kaprodi, Sekprodi & Dosen';

  const metaRows = [
    ['Unit', 'Fakultas Teknologi dan Bisnis (FTB)'],
    ['Nomor Surat', invitation.nomorSurat || '-'],
    ['Tempat', invitation.lokasi || '-'],
    ['Tanggal', invitation.tanggal || '-'],
    ['Waktu', invitation.waktu || '-'],
    ['Peserta', pesertaText],
  ];

  doc.setFontSize(9.5);
  metaRows.forEach(([label, val]) => {
    doc.setFont('times', 'bold');
    doc.text(label, MARGIN_X, y);
    doc.setFont('times', 'normal');
    doc.text(':', MARGIN_X + 28, y);
    doc.text(String(val), MARGIN_X + 32, y);
    y += 4.6;
  });
  y += 2;

  // 6-Column Notulen Table
  const tabelRows = minutes?.tabelNotulensi ?? [];
  const keputusanList = minutes?.keputusan ?? [];
  const actionList = minutes?.tindakLanjut ?? [];

  let bodyRows: string[][] = [];
  if (tabelRows.length > 0) {
    bodyRows = tabelRows.map((row, idx) => {
      const hasilText =
        idx === 0 && keputusanList.length > 0
          ? keputusanList.map((k) => `• ${k}`).join('\n')
          : row.selesai
            ? 'Telah disepakati & selesai.'
            : 'Dalam proses pembahasan / tindak lanjut.';

      const extraActions =
        idx === 0 && actionList.length > 0
          ? actionList
              .map(
                (a) =>
                  `• ${a.tugas}${a.tenggat && a.tenggat !== '-' ? ` (Tenggat: ${a.tenggat})` : ''} [${a.selesai ? 'Selesai' : 'Berjalan'}]`
              )
              .join('\n')
          : '';

      const rtlText = extraActions
        ? `• ${row.rencanaTindakLanjut || '-'}\n${extraActions}`
        : `• ${row.rencanaTindakLanjut || '-'}`;

      return [
        `${idx + 1}.`,
        row.agenda || '-',
        row.pembahasan || '-',
        hasilText,
        rtlText,
        row.pic || '-',
      ];
    });
  } else {
    const hasilText =
      keputusanList.length > 0
        ? keputusanList.map((k) => `• ${k}`).join('\n')
        : '-';
    const rtlText =
      actionList.length > 0
        ? actionList
            .map(
              (a) =>
                `• ${a.tugas}${a.tenggat && a.tenggat !== '-' ? ` (Tenggat: ${a.tenggat})` : ''} [${a.selesai ? 'Selesai' : 'Berjalan'}]`
            )
            .join('\n')
        : '-';
    const picText =
      actionList.length > 0
        ? Array.from(
            new Set(actionList.map((a) => a.penanggungJawab).filter(Boolean))
          ).join(', ')
        : minutes?.notulis || '-';

    bodyRows = [
      [
        '1.',
        invitation.judul || '-',
        minutes?.ringkasan || invitation.agenda || '-',
        hasilText,
        rtlText,
        picText || '-',
      ],
    ];
  }

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X, top: 38, bottom: 18 },
    head: [
      [
        'No.',
        'Agenda',
        'Pembahasan',
        'Hasil Pembahasan',
        'Rencana Tindak Lanjut',
        'PIC',
      ],
    ],
    body: bodyRows,
    theme: 'grid',
    styles: {
      font: 'times',
      fontSize: 8.8,
      cellPadding: 2.8,
      textColor: [17, 24, 39],
      lineColor: [31, 41, 55],
      lineWidth: 0.25,
      valign: 'top',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [243, 244, 246],
      textColor: [17, 24, 39],
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
    },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center' },
      1: { cellWidth: 44, fontStyle: 'bold' },
      2: { cellWidth: 56 },
      3: { cellWidth: 62 },
      4: { cellWidth: 62 },
      5: { cellWidth: 34, halign: 'center' },
    },
    didDrawPage: (hookData) => {
      if (hookData.pageNumber > 1) {
        drawKopSurat(doc);
      }
    },
  });

  // Signature block after Notulen table
  const lastTableY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? y + 30;
  let sigY = lastTableY + 10;

  if (sigY + 38 > PAGE_H - 16) {
    doc.addPage('a4', 'landscape');
    sigY = drawKopSurat(doc) + 8;
  }

  const leftSigX = MARGIN_X + 52;
  const rightSigX = PAGE_W - MARGIN_X - 52;
  const pimpinanRapatLabel = invitation.pimpinanRapat || '-';

  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(17, 24, 39);

  // Left: Mengetahui, Dekan
  doc.text('Mengetahui,', leftSigX, sigY + 4, { align: 'center' });
  doc.text(
    dekanSubtitle || 'Dekan Fakultas Teknologi dan Bisnis',
    leftSigX,
    sigY + 8.5,
    { align: 'center' }
  );
  doc.setFont('times', 'bold');
  const dekanLine = `(${dekanName})`;
  doc.text(dekanLine, leftSigX, sigY + 29, { align: 'center' });
  const dekanW = doc.getTextWidth(dekanLine);
  doc.setLineWidth(0.3);
  doc.line(
    leftSigX - dekanW / 2,
    sigY + 29.8,
    leftSigX + dekanW / 2,
    sigY + 29.8
  );

  // Right: Pemimpin Rapat
  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Sidoarjo, ${invitation.tanggal || '-'}`, rightSigX, sigY, {
    align: 'center',
  });
  doc.text('Pemimpin Rapat,', rightSigX, sigY + 4, { align: 'center' });
  doc.setFont('times', 'bold');
  const pimpLine = `(${pimpinanRapatLabel})`;
  doc.text(pimpLine, rightSigX, sigY + 29, { align: 'center' });
  const pimpW = doc.getTextWidth(pimpLine);
  doc.line(
    rightSigX - pimpW / 2,
    sigY + 29.8,
    rightSigX + pimpW / 2,
    sigY + 29.8
  );

  // =========================================================
  // HALAMAN DOKUMENTASI FOTO: 1 FOTO PER HALAMAN (A4 LANDSCAPE)
  // =========================================================
  const renderPhotoPageHeader = (): number => {
    doc.addPage('a4', 'landscape');
    let py = drawKopSurat(doc);

    doc.setFont('times', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(17, 24, 39);
    const fotoTitle = 'DOKUMENTASI KEGIATAN RAPAT';
    doc.text(fotoTitle, PAGE_W / 2, py, { align: 'center' });
    const fotoTitleW = doc.getTextWidth(fotoTitle);
    doc.setLineWidth(0.4);
    doc.line(
      PAGE_W / 2 - fotoTitleW / 2,
      py + 1,
      PAGE_W / 2 + fotoTitleW / 2,
      py + 1
    );
    py += 7.5;

    doc.setFontSize(9.2);
    doc.setFont('times', 'bold');
    doc.text('Agenda', MARGIN_X, py);
    doc.setFont('times', 'normal');
    doc.text(`: ${invitation.judul || '-'}`, MARGIN_X + 26, py);
    py += 4.6;
    doc.setFont('times', 'bold');
    doc.text('Hari / Tanggal', MARGIN_X, py);
    doc.setFont('times', 'normal');
    doc.text(
      `: ${invitation.tanggal || '-'}   |   Waktu: ${invitation.waktu || '-'}   |   Tempat: ${invitation.lokasi || '-'}`,
      MARGIN_X + 26,
      py
    );
    return py + 7;
  };

  if (photos.length === 0) {
    const py = renderPhotoPageHeader();
    doc.setDrawColor(148, 163, 184);
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(MARGIN_X, py, CONTENT_W, 110, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(
      'Belum ada foto dokumentasi yang diunggah untuk rapat ini.',
      PAGE_W / 2,
      py + 52,
      { align: 'center' }
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(
      'Unggah foto melalui tab "Foto Rapat" agar tampil otomatis di halaman ini.',
      PAGE_W / 2,
      py + 59,
      { align: 'center' }
    );
  } else {
    photos.forEach((p, idx) => {
      const py = renderPhotoPageHeader();
      const maxFrameW = CONTENT_W;
      const maxFrameH = PAGE_H - py - 27; // reserve room for caption + footer
      const framePad = 4;

      const isDataImage = p.uri.startsWith('data:image/');
      let drawn = false;
      let drawW = maxFrameW - framePad * 2;
      let drawH = maxFrameH - framePad * 2;
      let drawX = MARGIN_X + framePad;
      let drawY = py + framePad;

      if (isDataImage) {
        try {
          const fmt = detectImageFormat(p.uri);
          const props = doc.getImageProperties(p.uri);
          if (props && props.width > 0 && props.height > 0) {
            const availW = maxFrameW - framePad * 2;
            const availH = maxFrameH - framePad * 2;
            const ratio = Math.min(availW / props.width, availH / props.height);
            drawW = props.width * ratio;
            drawH = props.height * ratio;
            drawX = (PAGE_W - drawW) / 2;
            drawY = py + (maxFrameH - drawH) / 2;
          }
          doc.setDrawColor(209, 213, 219);
          doc.setLineWidth(0.35);
          doc.rect(
            drawX - 2,
            drawY - 2,
            drawW + 4,
            drawH + 4
          );
          doc.addImage(p.uri, fmt, drawX, drawY, drawW, drawH);
          drawn = true;
        } catch {
          drawn = false;
        }
      }

      if (!drawn) {
        doc.setDrawColor(209, 213, 219);
        doc.setFillColor(241, 245, 249);
        doc.rect(MARGIN_X, py, maxFrameW, maxFrameH, 'FD');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        doc.text(
          'Foto tidak dapat disematkan otomatis (unggah ulang di tab Foto Rapat)',
          PAGE_W / 2,
          py + maxFrameH / 2,
          { align: 'center', maxWidth: maxFrameW - 24 }
        );
      }

      doc.setFont('times', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(55, 65, 81);
      const caption = `Gambar ${idx + 1}. ${p.caption || 'Dokumentasi kegiatan rapat'}${p.uploadedAt ? ` (${p.uploadedAt})` : ''}`;
      doc.text(caption, PAGE_W / 2, py + maxFrameH + 7, {
        align: 'center',
        maxWidth: CONTENT_W,
      });
    });
  }

  // =========================================================
  // HALAMAN 3: DAFTAR HADIR RAPAT (A4 LANDSCAPE, TTD ZIG-ZAG)
  // =========================================================
  doc.addPage('a4', 'landscape');
  let hy = drawKopSurat(doc);

  doc.setFont('times', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(17, 24, 39);
  doc.text('DAFTAR HADIR RAPAT', PAGE_W / 2, hy, { align: 'center' });
  doc.text('UNIVERSITAS ANWAR MEDIKA', PAGE_W / 2, hy + 5.2, {
    align: 'center',
  });
  hy += 12;

  doc.setFontSize(9.2);
  doc.setFont('times', 'bold');
  doc.text('Hari/tanggal', MARGIN_X, hy);
  doc.setFont('times', 'normal');
  doc.text(`: ${invitation.tanggal || '-'}`, MARGIN_X + 24, hy);

  doc.setFont('times', 'bold');
  doc.text('Tempat', PAGE_W / 2 + 6, hy);
  doc.setFont('times', 'normal');
  doc.text(`: ${invitation.lokasi || '-'}`, PAGE_W / 2 + 24, hy);
  hy += 4.6;

  doc.setFont('times', 'bold');
  doc.text('Waktu', MARGIN_X, hy);
  doc.setFont('times', 'normal');
  doc.text(`: ${invitation.waktu || '-'}`, MARGIN_X + 24, hy);

  doc.setFont('times', 'bold');
  doc.text('Agenda', PAGE_W / 2 + 6, hy);
  doc.setFont('times', 'normal');
  doc.text(`: ${invitation.judul || '-'}`, PAGE_W / 2 + 24, hy, {
    maxWidth: PAGE_W / 2 - MARGIN_X - 26,
  });
  hy += 7;

  const minRows = Math.max(10, attendance.length);
  const hadirRows = Array.from({ length: minRows }, (_, idx) => {
    const rec = attendance[idx];
    const rowNum = idx + 1;
    const isOdd = rowNum % 2 === 1;
    const statusText = rec
      ? rec.status === 'Hadir'
        ? `Hadir${rec.waktuCheckIn ? ` (${rec.waktuCheckIn})` : ''}`
        : rec.status === 'Izin'
          ? 'Izin'
          : rec.status === 'Tidak Hadir'
            ? 'Tidak Hadir'
            : ''
      : '';
    return [
      String(rowNum),
      rec ? rec.nama : '',
      rec ? rec.jabatan : '',
      isOdd ? `${rowNum}. ${statusText}` : '',
      !isOdd ? `${rowNum}. ${statusText}` : '',
    ];
  });

  autoTable(doc, {
    startY: hy,
    margin: { left: MARGIN_X, right: MARGIN_X, top: 38, bottom: 18 },
    head: [['NO.', 'NAMA', 'JABATAN', { content: 'TTD', colSpan: 2 }]],
    body: hadirRows,
    theme: 'grid',
    styles: {
      font: 'times',
      fontSize: 9,
      cellPadding: 2.5,
      minCellHeight: 10.5,
      textColor: [17, 24, 39],
      lineColor: [31, 41, 55],
      lineWidth: 0.25,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [243, 244, 246],
      textColor: [17, 24, 39],
      fontStyle: 'bold',
      halign: 'center',
      minCellHeight: 8,
    },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: 92 },
      2: { cellWidth: 53 },
      3: { cellWidth: 55, valign: 'top', fontSize: 7.5 },
      4: { cellWidth: 55, valign: 'top', fontSize: 7.5 },
    },
    didDrawPage: (hookData) => {
      if (hookData.pageNumber > 1) {
        drawKopSurat(doc);
      }
    },
  });

  // Draw footers with exact page numbers on EVERY page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    drawFooter(doc, i, totalPages);
  }

  return doc;
}
