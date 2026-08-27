import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { COLUMN_HEADERS } from './mhtParser';

function getTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

export function generatePendingListPdf(result) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const headers = result.headers || COLUMN_HEADERS;

  doc.setFontSize(14);
  doc.text(`Pending Ration List - FPS ${result.fpsNo}`, 40, 40);

  doc.setFontSize(10);
  doc.text(
    result.sameMonth
      ? `Compared earlier and later ${result.olderMonth.name} ${result.olderMonth.year} report snapshots`
      : `Collected in ${result.olderMonth.name} ${result.olderMonth.year}, not yet collected in ${result.newerMonth.name} ${result.newerMonth.year}`,
    40, 58
  );
  doc.text(`Total Cards (${result.olderMonth.name}): ${result.totalOlder}`, 40, 74);
  doc.text(`Total Cards (${result.newerMonth.name}): ${result.totalNewer}`, 40, 88);
  doc.text(`Pending: ${result.pendingCount}`, 40, 102);
  doc.text(`Generated: ${new Date(result.generatedAt).toLocaleString('en-IN')}`, 40, 116);

  autoTable(doc, {
    head: [headers],
    body: result.pendingRows,
    startY: 130,
    styles: { fontSize: 7, cellPadding: 3 },
    headStyles: { fillColor: [22, 101, 52] },
  });

  const fileName = `${result.fpsNo}_${result.newerMonth.name}${result.newerMonth.year}_${getTimestamp()}.pdf`;
  doc.save(fileName);
}
