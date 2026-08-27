export const LEGACY_COLUMN_HEADERS = [
  'Sl No', 'RC No', 'Scheme', 'Avail Type', 'Receipt No', 'Date',
  'Wheat (Kg)', 'Rice (Kg)', 'Non-Fortified Arwa Rice (Kg)',
  'Fortified Parboiled Rice (Kg)', 'F Rice (Kg)', 'Amount (Rs.)',
  'Portability', 'Auth Trans Time',
];

export const SMART_COLUMN_HEADERS = [
  'Sl No', 'RC No', 'Scheme', 'Avail Type', 'Receipt No', 'Date',
  'Wheat (Kg)', 'F Rice (Kg)', 'Amount (Rs.)', 'Portability',
  'Auth Trans Time',
];

// Keep the old export for consumers that still expect the original report schema.
export const COLUMN_HEADERS = LEGACY_COLUMN_HEADERS;

const MONTHS = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

function decodeQuotedPrintable(input) {
  return input
    .replace(/=\r\n/g, '')
    .replace(/=\n/g, '')
    .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function cleanCellText(value) {
  return value
    .replace(/\u00a0/g, ' ')
    .replace(/[\u25b2\u25bc]/g, '')
    .replace(/:\s*activate to sort column (?:ascending|descending)/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getHeaderCellText(cell) {
  const ariaLabel = cell.getAttribute('aria-label');
  return cleanCellText(ariaLabel || cell.textContent);
}

function getColumnHeaders(table, columnCount) {
  const headerRows = Array.from(table.querySelectorAll('thead tr')).filter((row) =>
    !/Transaction Details for/i.test(cleanCellText(row.textContent))
  );
  const grid = [];

  headerRows.forEach((row, rowIndex) => {
    grid[rowIndex] ||= [];
    let columnIndex = 0;
    const cells = Array.from(row.children).filter((cell) =>
      cell.tagName === 'TH' || cell.tagName === 'TD'
    );

    cells.forEach((cell) => {
      while (grid[rowIndex][columnIndex]) columnIndex += 1;

      const rowSpan = Number(cell.getAttribute('rowspan')) || 1;
      const columnSpan = Number(cell.getAttribute('colspan')) || 1;
      const label = getHeaderCellText(cell);

      for (let rowOffset = 0; rowOffset < rowSpan; rowOffset += 1) {
        grid[rowIndex + rowOffset] ||= [];
        for (let columnOffset = 0; columnOffset < columnSpan; columnOffset += 1) {
          grid[rowIndex + rowOffset][columnIndex + columnOffset] = label;
        }
      }

      columnIndex += columnSpan;
    });
  });

  const headers = Array.from({ length: columnCount }, (_, columnIndex) => {
    for (let rowIndex = grid.length - 1; rowIndex >= 0; rowIndex -= 1) {
      if (grid[rowIndex]?.[columnIndex]) return grid[rowIndex][columnIndex];
    }
    return `Column ${columnIndex + 1}`;
  });

  if (columnCount === LEGACY_COLUMN_HEADERS.length) return LEGACY_COLUMN_HEADERS;
  if (columnCount === SMART_COLUMN_HEADERS.length) return SMART_COLUMN_HEADERS;
  return headers;
}

function parseReportDate(value) {
  const match = cleanCellText(value).match(
    /^(\d{1,2})-(\d{1,2})-(\d{4})(?:\s+(\d{1,2}):(\d{2}):(\d{2}))?/
  );
  if (!match) return null;

  const [, day, month, year, hours = '0', minutes = '0', seconds = '0'] = match;
  const timestamp = new Date(
    Number(year), Number(month) - 1, Number(day),
    Number(hours), Number(minutes), Number(seconds)
  ).getTime();

  return Number.isNaN(timestamp) ? null : timestamp;
}

function getSnapshotTimestamp(mhtText, rows, headers) {
  const mhtDate = mhtText.match(/^Date:\s*(.+)$/im);
  const headerTimestamp = mhtDate ? Date.parse(mhtDate[1].trim()) : Number.NaN;
  if (!Number.isNaN(headerTimestamp)) return headerTimestamp;

  const dateIndex = headers.findIndex((header) => /^date$/i.test(header));
  if (dateIndex === -1) return null;

  return rows.reduce((latest, row) => {
    const timestamp = parseReportDate(row[dateIndex]);
    return timestamp && timestamp > (latest || 0) ? timestamp : latest;
  }, null);
}

function findReportTable(doc) {
  return doc.querySelector('table#Report, table#transTable') ||
    Array.from(doc.querySelectorAll('table')).find((table) =>
      Array.from(table.querySelectorAll('thead th')).some((th) =>
        /Transaction Details for/i.test(cleanCellText(th.textContent))
      )
    );
}

export async function parseMhtFile(file) {
  const text = await file.text();

  const boundaryMatch = text.match(/boundary="?([^"\r\n;]+)"?/i);
  if (!boundaryMatch) {
    throw new Error(`${file.name}: This does not look like a valid .mht file`);
  }
  const boundary = boundaryMatch[1].trim();
  const parts = text.split(`--${boundary}`);

  const htmlPart = parts.find((part) => /Content-Type:\s*text\/html/i.test(part));
  if (!htmlPart) {
    throw new Error(`${file.name}: No HTML content found inside this file`);
  }

  const headerEnd = htmlPart.search(/\r?\n\r?\n/);
  if (headerEnd === -1) {
    throw new Error(`${file.name}: Could not read the HTML part inside this file`);
  }
  const partHeaders = htmlPart.slice(0, headerEnd);
  let body = htmlPart.slice(headerEnd).trim();

  const encodingMatch = partHeaders.match(/Content-Transfer-Encoding:\s*([\w-]+)/i);
  const encoding = encodingMatch ? encodingMatch[1].toLowerCase() : 'binary';

  if (encoding === 'quoted-printable') {
    body = decodeQuotedPrintable(body);
  } else if (encoding === 'base64') {
    body = atob(body.replace(/\s+/g, ''));
  }

  const doc = new DOMParser().parseFromString(body, 'text/html');
  const reportTable = findReportTable(doc);
  const captionEl = reportTable && Array.from(reportTable.querySelectorAll('thead th')).find((th) =>
    /Transaction Details for/i.test(cleanCellText(th.textContent))
  );

  if (!reportTable || !captionEl) {
    throw new Error(`${file.name}: Could not find an FPS transaction report inside this file`);
  }

  const captionText = cleanCellText(captionEl.textContent);
  const metaMatch = captionText.match(
    /FPS(?:\s+Id)?\s*:?\s*(\S+)(?:\s+in)?\s+([A-Za-z]+)[-'](\d{4})\b/i
  );

  if (!metaMatch) {
    throw new Error(`${file.name}: Could not read FPS number / month from this file`);
  }

  const [, fpsNo, monthNameRaw, yearStr] = metaMatch;
  const monthName = monthNameRaw.charAt(0).toUpperCase() + monthNameRaw.slice(1).toLowerCase();
  const monthIndex = MONTHS[monthName.toLowerCase()];
  const year = parseInt(yearStr, 10);

  if (!monthIndex) {
    throw new Error(`${file.name}: Unrecognized month "${monthNameRaw}"`);
  }

  const tbody = reportTable.querySelector('tbody');
  if (!tbody) {
    throw new Error(`${file.name}: Could not find transaction table inside this file`);
  }

  const rows = [];
  let columnCount = null;
  tbody.querySelectorAll('tr').forEach((tr) => {
    const cells = Array.from(tr.querySelectorAll('td')).map((td) => cleanCellText(td.textContent));
    if (columnCount === null && cells.length > 1) columnCount = cells.length;
    if (cells.length === columnCount && cells[1]) rows.push(cells);
  });

  if (rows.length === 0) {
    throw new Error(`${file.name}: No transaction rows found in this file`);
  }

  const headers = getColumnHeaders(reportTable, columnCount);
  const rcIndex = headers.findIndex((header) => /^rc\s*no$/i.test(header.replace(/\s+/g, '')));
  if (rcIndex === -1) {
    throw new Error(`${file.name}: Could not find the ration card number column inside this file`);
  }

  return {
    fileName: file.name,
    fpsNo,
    monthName,
    monthIndex,
    year,
    headers,
    rcIndex,
    snapshotAt: getSnapshotTimestamp(text, rows, headers),
    rows,
  };
}
