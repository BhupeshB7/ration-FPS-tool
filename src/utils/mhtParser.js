export const COLUMN_HEADERS = [
  'Sl No', 'RC No', 'Scheme', 'Avail Type', 'Receipt No', 'Date',
  'Wheat (Kg)', 'Rice (Kg)', 'Non-Fortified Arwa Rice (Kg)',
  'Fortified Parboiled Rice (Kg)', 'F Rice (Kg)', 'Amount (Rs.)',
  'Portability', 'Auth Trans Time',
];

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

  const captionEl =
    doc.querySelector('thead tr.tableheader th[colspan="14"]') ||
    Array.from(doc.querySelectorAll('thead th')).find((th) =>
      /Transaction Details for/i.test(th.textContent)
    );

  if (!captionEl) {
    throw new Error(`${file.name}: Could not find an FPS transaction report inside this file`);
  }

  const captionText = captionEl.textContent.replace(/\s+/g, ' ').trim();
  const metaMatch = captionText.match(/FPS\s+(\S+)\s+in\s+([A-Za-z]+)'(\d{4})/i);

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

  const tbody = doc.querySelector('tbody[role="alert"]');
  if (!tbody) {
    throw new Error(`${file.name}: Could not find transaction table inside this file`);
  }

  const rows = [];
  tbody.querySelectorAll('tr').forEach((tr) => {
    const cells = Array.from(tr.querySelectorAll('td')).map((td) =>
      td.textContent.replace(/\s+/g, ' ').trim()
    );
    if (cells.length === COLUMN_HEADERS.length && cells[1]) {
      rows.push(cells);
    }
  });

  if (rows.length === 0) {
    throw new Error(`${file.name}: No transaction rows found in this file`);
  }

  return { fileName: file.name, fpsNo, monthName, monthIndex, year, rows };
}
