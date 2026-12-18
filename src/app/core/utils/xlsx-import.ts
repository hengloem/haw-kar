import JSZip from 'jszip';

const NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

function parseXml(text: string): Document {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('Invalid XML inside the .xlsx file');
  }
  return doc;
}

/** Elements by local name, whatever namespace prefix the writer used (e.g. "c" or "x:c"). */
function byTag(root: Document | Element, localName: string): Element[] {
  return Array.from(root.getElementsByTagNameNS('*', localName));
}

/** Joins the text runs of an <si> or <is> element, ignoring phonetic (<rPh>) runs. */
function richText(el: Element): string {
  return byTag(el, 't')
    .filter(t => t.parentElement?.localName !== 'rPh')
    .map(t => t.textContent ?? '')
    .join('');
}

function columnIndex(ref: string): number {
  const letters = ref.replace(/[^A-Z]/gi, '').toUpperCase();
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function resolvePath(target: string): string {
  // Targets are relative to xl/ unless absolute ("/xl/worksheets/sheet1.xml").
  if (target.startsWith('/')) return target.slice(1);
  return `xl/${target.replace(/^\.\//, '')}`;
}

/**
 * Reads the first worksheet of an .xlsx file into rows of strings.
 * Handles shared strings, inline strings, numbers and booleans; empty rows are dropped.
 */
export async function readXlsxRows(data: ArrayBuffer | Blob): Promise<string[][]> {
  const zip = await JSZip.loadAsync(data);
  const read = async (path: string) => {
    const f = zip.file(path);
    return f ? f.async('string') : null;
  };

  const workbookXml = await read('xl/workbook.xml');
  if (!workbookXml) throw new Error('Not an Excel .xlsx workbook');
  const workbook = parseXml(workbookXml);
  const firstSheet = byTag(workbook, 'sheet')[0];
  if (!firstSheet) throw new Error('The workbook has no sheets');

  let sheetPath = 'xl/worksheets/sheet1.xml';
  const relId = firstSheet.getAttributeNS(NS_REL, 'id') || firstSheet.getAttribute('r:id');
  const relsXml = await read('xl/_rels/workbook.xml.rels');
  if (relId && relsXml) {
    const rel = byTag(parseXml(relsXml), 'Relationship').find(r => r.getAttribute('Id') === relId);
    const target = rel?.getAttribute('Target');
    if (target) sheetPath = resolvePath(target);
  }

  const sharedXml = await read('xl/sharedStrings.xml');
  const shared = sharedXml ? byTag(parseXml(sharedXml), 'si').map(richText) : [];

  const sheetXml = await read(sheetPath);
  if (!sheetXml) throw new Error('Could not find the first worksheet');
  const sheet = parseXml(sheetXml);

  const rows: string[][] = [];
  for (const rowEl of byTag(sheet, 'row')) {
    const row: string[] = [];
    let nextCol = 0;
    for (const c of byTag(rowEl, 'c')) {
      const ref = c.getAttribute('r');
      const col = ref ? columnIndex(ref) : nextCol;
      nextCol = col + 1;

      const type = c.getAttribute('t');
      const v = byTag(c, 'v')[0]?.textContent ?? '';
      let value: string;
      if (type === 's') value = shared[parseInt(v, 10)] ?? '';
      else if (type === 'inlineStr') value = byTag(c, 'is')[0] ? richText(byTag(c, 'is')[0]) : '';
      else if (type === 'b') value = v === '1' ? 'TRUE' : 'FALSE';
      else value = v;

      while (row.length < col) row.push('');
      row[col] = value.trim();
    }
    if (row.some(cell => cell !== '')) rows.push(row);
  }
  return rows;
}
