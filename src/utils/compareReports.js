export function comparePendingRows(fileA, fileB) {
  if (fileA.fpsNo !== fileB.fpsNo) {
    throw new Error(`Files belong to different FPS (${fileA.fpsNo} and ${fileB.fpsNo}). Upload reports for the same FPS.`);
  }

  const keyA = fileA.year * 12 + fileA.monthIndex;
  const keyB = fileB.year * 12 + fileB.monthIndex;

  if (keyA === keyB) {
    throw new Error('Both files are for the same month. Upload reports from two different months.');
  }

  const [older, newer] = keyA < keyB ? [fileA, fileB] : [fileB, fileA];

  const newerRcSet = new Set(newer.rows.map((r) => r[1]));
  const pendingRows = older.rows
    .filter((r) => !newerRcSet.has(r[1]))
    .map((r, i) => [String(i + 1), ...r.slice(1)]);

  return {
    fpsNo: older.fpsNo,
    olderMonth: { name: older.monthName, year: older.year },
    newerMonth: { name: newer.monthName, year: newer.year },
    totalOlder: older.rows.length,
    totalNewer: newer.rows.length,
    pendingCount: pendingRows.length,
    pendingRows,
    generatedAt: Date.now(),
  };
}
