import { LEGACY_COLUMN_HEADERS, SMART_COLUMN_HEADERS } from './mhtParser';

export function comparePendingRows(fileA, fileB) {
  if (fileA.fpsNo !== fileB.fpsNo) {
    throw new Error(`Files belong to different FPS (${fileA.fpsNo} and ${fileB.fpsNo}). Upload reports for the same FPS.`);
  }

  const keyA = fileA.year * 12 + fileA.monthIndex;
  const keyB = fileB.year * 12 + fileB.monthIndex;
  let older;
  let newer;

  if (keyA !== keyB) {
    [older, newer] = keyA < keyB ? [fileA, fileB] : [fileB, fileA];
  } else if (fileA.snapshotAt && fileB.snapshotAt && fileA.snapshotAt !== fileB.snapshotAt) {
    [older, newer] = fileA.snapshotAt < fileB.snapshotAt ? [fileA, fileB] : [fileB, fileA];
  } else {
    throw new Error('Both files have the same report period and capture time. Upload two different report snapshots.');
  }

  const newerRcSet = new Set(newer.rows.map((row) => row[newer.rcIndex ?? 1]));
  const pendingRows = older.rows
    .filter((row) => !newerRcSet.has(row[older.rcIndex ?? 1]))
    .map((r, i) => [String(i + 1), ...r.slice(1)]);

  return {
    fpsNo: older.fpsNo,
    olderMonth: { name: older.monthName, year: older.year },
    newerMonth: { name: newer.monthName, year: newer.year },
    totalOlder: older.rows.length,
    totalNewer: newer.rows.length,
    pendingCount: pendingRows.length,
    pendingRows,
    headers: older.headers || (older.rows[0]?.length === SMART_COLUMN_HEADERS.length
      ? SMART_COLUMN_HEADERS
      : LEGACY_COLUMN_HEADERS),
    sameMonth: keyA === keyB,
    olderSnapshotAt: older.snapshotAt || null,
    newerSnapshotAt: newer.snapshotAt || null,
    generatedAt: Date.now(),
  };
}
