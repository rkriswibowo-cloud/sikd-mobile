import type {
  AttendanceRecord,
  MeetingInvitation,
  MeetingMinutes,
  MeetingPhoto,
} from '../types';
import {
  LOGO_AKREDITASI_FOOTER_DATA_URI,
  LOGO_UAM_KOP_DATA_URI,
} from './logoUamBase64';

function escapeHtml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface BeritaAcaraData {
  invitation: MeetingInvitation;
  minutes?: MeetingMinutes;
  attendance: AttendanceRecord[];
  photos: MeetingPhoto[];
  dekanName: string;
  dekanSubtitle?: string;
}

function renderKopHtml(): string {
  return `
    <div class="kop">
      <div class="kop-left">
        <img src="${LOGO_UAM_KOP_DATA_URI}" alt="Logo Universitas Anwar Medika" />
      </div>
      <div class="kop-right">
        <strong>UNIVERSITAS ANWAR MEDIKA</strong><br />
        Jalan Raya By Pass Krian KM. 33<br />
        Balongbendo Sidoarjo 61263<br />
        Telp. (031) 99892096 - 082233362014<br />
        Laman : www.uam.ac.id<br />
        Surel : univ.anwarmedika@uam.ac.id
      </div>
    </div>
  `;
}

function renderFooterHtml(): string {
  return `
    <div class="doc-footer">
      <span>Diakreditasi oleh :</span>
      <img src="${LOGO_AKREDITASI_FOOTER_DATA_URI}" alt="BAN-PT ISO 9001 JAS-ANZ KAN" style="height: 30px; width: auto; object-fit: contain; display: block;" />
    </div>
  `;
}

export function buildBeritaAcaraHtml(data: BeritaAcaraData): string {
  const { invitation, minutes, attendance, photos, dekanName, dekanSubtitle } =
    data;

  const tabelRows = minutes?.tabelNotulensi ?? [];
  const keputusanList = minutes?.keputusan ?? [];
  const actionList = minutes?.tindakLanjut ?? [];

  // Build 6-column rows for NOTULEN RAPAT
  let notulenRowsHtml = '';
  if (tabelRows.length > 0) {
    notulenRowsHtml = tabelRows
      .map((row, idx) => {
        const hasilItems =
          idx === 0 && keputusanList.length > 0
            ? `<ul>${keputusanList.map((k) => `<li>${escapeHtml(k)}</li>`).join('')}</ul>`
            : row.selesai
              ? 'Telah disepakati &amp; selesai.'
              : 'Dalam proses pembahasan / tindak lanjut.';

        const extraActions =
          idx === 0 && actionList.length > 0
            ? actionList
                .map(
                  (a) =>
                    `<li>${escapeHtml(a.tugas)}${a.tenggat && a.tenggat !== '-' ? ` (Tenggat: ${escapeHtml(a.tenggat)})` : ''} — <strong>${a.selesai ? 'Selesai' : 'Berjalan'}</strong></li>`
                )
                .join('')
            : '';

        const rtlHtml = `<ul><li>${escapeHtml(row.rencanaTindakLanjut || '-')}</li>${extraActions}</ul>`;

        return `
          <tr>
            <td class="center">${idx + 1}.</td>
            <td><strong>${escapeHtml(row.agenda)}</strong></td>
            <td>${escapeHtml(row.pembahasan)}</td>
            <td>${hasilItems}</td>
            <td>${rtlHtml}</td>
            <td class="center">${escapeHtml(row.pic || '-')}</td>
          </tr>
        `;
      })
      .join('');
  } else {
    const hasilHtml =
      keputusanList.length > 0
        ? `<ul>${keputusanList.map((k) => `<li>${escapeHtml(k)}</li>`).join('')}</ul>`
        : '-';
    const rtlHtml =
      actionList.length > 0
        ? `<ul>${actionList
            .map(
              (a) =>
                `<li>${escapeHtml(a.tugas)}${a.tenggat && a.tenggat !== '-' ? ` (Tenggat: ${escapeHtml(a.tenggat)})` : ''} — <strong>${a.selesai ? 'Selesai' : 'Berjalan'}</strong></li>`
            )
            .join('')}</ul>`
        : '-';
    const picText =
      actionList.length > 0
        ? Array.from(
            new Set(actionList.map((a) => a.penanggungJawab).filter(Boolean))
          ).join(', ')
        : minutes?.notulis || '-';

    notulenRowsHtml = `
      <tr>
        <td class="center">1.</td>
        <td><strong>${escapeHtml(invitation.judul)}</strong></td>
        <td>${escapeHtml(minutes?.ringkasan || invitation.agenda || '-')}</td>
        <td>${hasilHtml}</td>
        <td>${rtlHtml}</td>
        <td class="center">${escapeHtml(picText || '-')}</td>
      </tr>
    `;
  }

  // Photos section: 1 photo per A4 Landscape page (matching PDF output)
  const photoPagesHtml =
    photos.length === 0
      ? `
        <div class="page">
          <div>
            ${renderKopHtml()}
            <div class="doc-title">DOKUMENTASI KEGIATAN RAPAT</div>
            <table class="meta-table" style="margin-bottom: 12px;">
              <tr>
                <td class="label">Agenda</td>
                <td class="colon">:</td>
                <td>${escapeHtml(invitation.judul)}</td>
              </tr>
              <tr>
                <td class="label">Hari / Tanggal</td>
                <td class="colon">:</td>
                <td>${escapeHtml(invitation.tanggal || '-')} &nbsp;|&nbsp; <strong>Waktu:</strong> ${escapeHtml(invitation.waktu || '-')} &nbsp;|&nbsp; <strong>Tempat:</strong> ${escapeHtml(invitation.lokasi || '-')}</td>
              </tr>
            </table>
            <div class="photo-box">
              <div class="photo-placeholder">
                <strong>Belum ada foto dokumentasi yang diunggah untuk rapat ini.</strong>
                <span>Unggah foto melalui tab &ldquo;Foto Rapat&rdquo; agar tampil otomatis di halaman ini.</span>
              </div>
            </div>
          </div>
          ${renderFooterHtml()}
        </div>
      `
      : photos
          .map((p, idx) => {
            const isDisplayable =
              p.uri.startsWith('data:') ||
              p.uri.startsWith('http://') ||
              p.uri.startsWith('https://');
            return `
              <div class="page">
                <div>
                  ${renderKopHtml()}
                  <div class="doc-title">DOKUMENTASI KEGIATAN RAPAT</div>
                  <table class="meta-table" style="margin-bottom: 12px;">
                    <tr>
                      <td class="label">Agenda</td>
                      <td class="colon">:</td>
                      <td>${escapeHtml(invitation.judul)}</td>
                    </tr>
                    <tr>
                      <td class="label">Hari / Tanggal</td>
                      <td class="colon">:</td>
                      <td>${escapeHtml(invitation.tanggal || '-')} &nbsp;|&nbsp; <strong>Waktu:</strong> ${escapeHtml(invitation.waktu || '-')} &nbsp;|&nbsp; <strong>Tempat:</strong> ${escapeHtml(invitation.lokasi || '-')}</td>
                    </tr>
                  </table>
                  <div class="photo-box">
                    ${
                      isDisplayable
                        ? `<img src="${escapeHtml(p.uri)}" alt="Foto ${idx + 1}" style="width:100%;max-height:430px;object-fit:contain;" />`
                        : `<div class="photo-placeholder"><strong>Foto tidak tersedia untuk cetak</strong><span>${escapeHtml(p.caption || 'Unggah ulang foto agar sinkron lintas perangkat')}</span></div>`
                    }
                    <div class="photo-caption">Gambar ${idx + 1}. ${escapeHtml(p.caption || 'Dokumentasi kegiatan rapat')}${p.uploadedAt ? ` (${escapeHtml(p.uploadedAt)})` : ''}</div>
                  </div>
                </div>
                ${renderFooterHtml()}
              </div>
            `;
          })
          .join('');

  // Attendance table (minimum 10 rows, zig-zag TTD column)
  const minRows = Math.max(10, attendance.length);
  const hadirRowsHtml = Array.from({ length: minRows }, (_, idx) => {
    const rec = attendance[idx];
    const rowNum = idx + 1;
    const isOdd = rowNum % 2 === 1;
    const statusLabel = rec
      ? rec.status === 'Hadir'
        ? `<span class="ttd-signed">Hadir${rec.waktuCheckIn ? ` (${escapeHtml(rec.waktuCheckIn)})` : ''}</span>`
        : rec.status === 'Izin'
          ? `<span class="ttd-signed" style="color:#b45309;">Izin</span>`
          : rec.status === 'Tidak Hadir'
            ? `<span class="ttd-signed" style="color:#b91c1c;">Tidak Hadir</span>`
            : ''
      : '';

    return `
      <tr>
        <td style="text-align:center;">${rowNum}</td>
        <td>${rec ? escapeHtml(rec.nama) : '&nbsp;'}</td>
        <td>${rec ? escapeHtml(rec.jabatan) : '&nbsp;'}</td>
        <td class="ttd-num">${isOdd ? `${rowNum}. ${statusLabel}` : ''}</td>
        <td class="ttd-num">${!isOdd ? `${rowNum}. ${statusLabel}` : ''}</td>
      </tr>
    `;
  }).join('');

  const pimpinanRapatLabel = invitation.pimpinanRapat || '-';
  const pesertaText =
    attendance.length > 0
      ? `${attendance.length} Peserta Tercatat${invitation.jumlahUndangan ? ` (${invitation.jumlahUndangan} Undangan)` : ''}`
      : invitation.jumlahUndangan
        ? `Pimpinan Fakultas, Kaprodi, Sekprodi &amp; Dosen (${invitation.jumlahUndangan} Undangan)`
        : 'Pimpinan Fakultas, Kaprodi, Sekprodi &amp; Dosen';

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Berita Acara Rapat — ${escapeHtml(invitation.judul)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  @page {
    size: A4 landscape;
    margin: 10mm 12mm;
  }
  body {
    font-family: "Times New Roman", Georgia, serif;
    background: #e5e7eb;
    color: #111827;
    padding: 16px;
    line-height: 1.38;
  }
  .page {
    background: #ffffff;
    box-shadow: 0 6px 24px rgba(0,0,0,0.12);
    margin: 0 auto 20px auto;
    padding: 22px 32px 24px 32px;
    width: 100%;
    max-width: 1120px;
    min-height: 680px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .kop {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2.5px solid #1f2937;
    padding-bottom: 8px;
    margin-bottom: 14px;
    gap: 16px;
  }
  .kop-left img {
    height: 66px;
    width: auto;
    max-width: 260px;
    object-fit: contain;
    display: block;
  }
  .kop-right {
    text-align: right;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10px;
    color: #374151;
    line-height: 1.36;
  }
  .kop-right strong {
    font-size: 10.5px;
    color: #111827;
  }
  .doc-title {
    text-align: center;
    font-size: 14.5px;
    font-weight: 700;
    text-decoration: underline;
    letter-spacing: 0.7px;
    margin-bottom: 10px;
    text-transform: uppercase;
  }
  .doc-title.no-underline {
    text-decoration: none;
    line-height: 1.35;
  }
  .meta-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 10px;
    font-size: 12px;
  }
  .meta-table td {
    padding: 2px 4px;
    vertical-align: top;
  }
  .meta-table td.label {
    width: 118px;
    font-weight: 700;
  }
  .meta-table td.colon {
    width: 14px;
    text-align: center;
  }
  .notulen-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 11.5px;
    margin-bottom: 18px;
  }
  .notulen-table th,
  .notulen-table td {
    border: 1px solid #1f2937;
    padding: 6px 8px;
    vertical-align: top;
  }
  .notulen-table th {
    background: #f3f4f6;
    text-align: center;
    font-weight: 700;
    font-size: 11.5px;
  }
  .notulen-table td.center {
    text-align: center;
  }
  .notulen-table ul {
    margin-left: 15px;
    padding-left: 0;
  }
  .notulen-table li {
    margin-bottom: 3px;
  }
  .sign-section {
    display: flex;
    justify-content: space-between;
    margin-top: 22px;
    padding: 0 32px;
    font-size: 12px;
  }
  .sign-col {
    width: 290px;
    text-align: center;
  }
  .sign-space {
    height: 60px;
  }
  .sign-name {
    font-weight: 700;
    text-decoration: underline;
  }
  .sign-sub {
    font-size: 11px;
    color: #374151;
    margin-top: 2px;
  }
  .doc-footer {
    border-top: 1px solid #d1d5db;
    margin-top: 16px;
    padding-top: 7px;
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 8px;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9px;
    color: #6b7280;
  }
  .accred-pill {
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    padding: 2px 6px;
    font-weight: 700;
    color: #0b2347;
    font-size: 8.5px;
    background: #f8fafc;
  }
  .photo-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    margin-top: 8px;
  }
  .photo-box {
    border: 1px solid #d1d5db;
    padding: 8px;
    border-radius: 4px;
    text-align: center;
    break-inside: avoid;
  }
  .photo-box img {
    width: 100%;
    height: 235px;
    object-fit: cover;
    border-radius: 2px;
  }
  .photo-placeholder {
    background: #f1f5f9;
    border: 1.5px dashed #94a3b8;
    height: 210px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: #475569;
    font-family: system-ui, sans-serif;
    font-size: 12px;
    gap: 5px;
    padding: 12px;
  }
  .photo-caption {
    margin-top: 6px;
    font-size: 11px;
    font-style: italic;
    color: #374151;
  }
  .hadir-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 11.5px;
    margin-top: 6px;
  }
  .hadir-table th,
  .hadir-table td {
    border: 1px solid #1f2937;
    padding: 5px 8px;
    vertical-align: middle;
  }
  .hadir-table th {
    background: #f3f4f6;
    text-align: center;
    font-weight: 700;
  }
  .hadir-table tr {
    height: 33px;
  }
  .ttd-num {
    font-size: 9.5px;
    color: #4b5563;
    vertical-align: top !important;
    width: 195px;
  }
  .ttd-signed {
    font-style: italic;
    font-size: 10.5px;
    color: #0b2347;
    font-family: system-ui, sans-serif;
  }
  @media print {
    body { background: #fff; padding: 0; }
    .page {
      box-shadow: none;
      margin: 0;
      padding: 4mm 6mm;
      page-break-after: always;
      max-width: none !important;
      min-height: 185mm;
    }
    .page:last-of-type {
      page-break-after: auto;
    }
  }
</style>
</head>
<body>
  <!-- HALAMAN 1: NOTULEN RAPAT -->
  <div class="page">
    <div>
      ${renderKopHtml()}
      <div class="doc-title">NOTULEN RAPAT</div>
      <table class="meta-table">
        <tr>
          <td class="label">Unit</td>
          <td class="colon">:</td>
          <td>Fakultas Teknologi dan Bisnis (FTB)</td>
        </tr>
        <tr>
          <td class="label">Nomor Surat</td>
          <td class="colon">:</td>
          <td>${escapeHtml(invitation.nomorSurat || '-')}</td>
        </tr>
        <tr>
          <td class="label">Tempat</td>
          <td class="colon">:</td>
          <td>${escapeHtml(invitation.lokasi || '-')}</td>
        </tr>
        <tr>
          <td class="label">Tanggal</td>
          <td class="colon">:</td>
          <td>${escapeHtml(invitation.tanggal || '-')}</td>
        </tr>
        <tr>
          <td class="label">Waktu</td>
          <td class="colon">:</td>
          <td>${escapeHtml(invitation.waktu || '-')}</td>
        </tr>
        <tr>
          <td class="label">Peserta</td>
          <td class="colon">:</td>
          <td>${pesertaText}</td>
        </tr>
      </table>

      <table class="notulen-table">
        <thead>
          <tr>
            <th style="width: 4%;">No.</th>
            <th style="width: 17%;">Agenda</th>
            <th style="width: 21%;">Pembahasan</th>
            <th style="width: 23%;">Hasil Pembahasan</th>
            <th style="width: 22%;">Rencana Tindak Lanjut</th>
            <th style="width: 13%;">PIC</th>
          </tr>
        </thead>
        <tbody>
          ${notulenRowsHtml}
        </tbody>
      </table>

      <div class="sign-section">
        <div class="sign-col">
          <div>&nbsp;</div>
          <div>Mengetahui,</div>
          <div>${escapeHtml(dekanSubtitle || 'Dekan Fakultas Teknologi dan Bisnis')}</div>
          <div class="sign-space"></div>
          <div class="sign-name">(${escapeHtml(dekanName)})</div>
        </div>
        <div class="sign-col">
          <div>Sidoarjo, ${escapeHtml(invitation.tanggal || '-')}</div>
          <div>Pemimpin Rapat,</div>
          <div>&nbsp;</div>
          <div class="sign-space"></div>
          <div class="sign-name">(${escapeHtml(pimpinanRapatLabel)})</div>
        </div>
      </div>
    </div>
    ${renderFooterHtml()}
  </div>

  <!-- HALAMAN DOKUMENTASI FOTO: 1 FOTO PER HALAMAN -->
  ${photoPagesHtml}

  <!-- HALAMAN 3: DAFTAR HADIR RAPAT -->
  <div class="page">
    <div>
      ${renderKopHtml()}
      <div class="doc-title no-underline">
        DAFTAR HADIR RAPAT<br />
        UNIVERSITAS ANWAR MEDIKA
      </div>
      <table class="meta-table">
        <tr>
          <td class="label">Hari/tanggal</td>
          <td class="colon">:</td>
          <td>${escapeHtml(invitation.tanggal || '-')}</td>
          <td class="label">Tempat</td>
          <td class="colon">:</td>
          <td>${escapeHtml(invitation.lokasi || '-')}</td>
        </tr>
        <tr>
          <td class="label">Waktu</td>
          <td class="colon">:</td>
          <td>${escapeHtml(invitation.waktu || '-')}</td>
          <td class="label">Agenda</td>
          <td class="colon">:</td>
          <td>${escapeHtml(invitation.judul)}</td>
        </tr>
      </table>

      <table class="hadir-table">
        <thead>
          <tr>
            <th style="width: 5%;">NO.</th>
            <th style="width: 35%;">NAMA</th>
            <th style="width: 18%;">JABATAN</th>
            <th colspan="2" style="width: 42%;">TTD</th>
          </tr>
        </thead>
        <tbody>
          ${hadirRowsHtml}
        </tbody>
      </table>
    </div>
    ${renderFooterHtml()}
  </div>
</body>
</html>`;
}
