import JSZip from 'jszip';

export type XlsxCell = string | number | null | undefined;

export interface XlsxColumn {
  header: string;
  /** Column width in characters. Auto-sized from content when omitted. */
  width?: number;
  /** Number format for numeric cells in this column, e.g. '#,##0.00'. */
  numberFormat?: 'money' | 'integer';
}

export interface XlsxExportOptions {
  /** Download file name; '.xlsx' is appended when missing. */
  filename: string;
  sheetName?: string;
  columns: XlsxColumn[];
  rows: XlsxCell[][];
}

// Khmer needs a font with Khmer glyphs; "Khmer UI" ships with Windows and Excel
// substitutes a Khmer font on other systems.
const DEFAULT_FONT = 'Khmer UI';

// Style indexes into cellXfs below.
const STYLE_TEXT = 0;
const STYLE_HEADER = 1;
const STYLE_MONEY = 2;
const STYLE_INTEGER = 3;

function escapeXml(value: string): string {
  return value
    // Strip control characters that are illegal in XML 1.0.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function columnLetter(index: number): string {
  let n = index + 1;
  let s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function sanitizeSheetName(name: string): string {
  const cleaned = name.replace(/[\[\]:*?\/\\]/g, ' ').trim();
  return (cleaned || 'Sheet1').slice(0, 31);
}

function textCell(ref: string, value: string, style: number): string {
  return `<c r="${ref}" t="inlineStr" s="${style}"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
}

function buildSheetXml(columns: XlsxColumn[], rows: XlsxCell[][]): string {
  const widths = columns.map((col, ci) => {
    if (col.width) return col.width;
    const longest = rows.reduce((max, row) => {
      const v = row[ci];
      return Math.max(max, v === null || v === undefined ? 0 : String(v).length);
    }, col.header.length);
    return Math.min(60, Math.max(10, Math.ceil(longest * 1.2) + 2));
  });

  const cols = widths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  const headerRow =
    `<row r="1">` +
    columns.map((col, ci) => textCell(`${columnLetter(ci)}1`, col.header, STYLE_HEADER)).join('') +
    `</row>`;

  const bodyRows = rows
    .map((row, ri) => {
      const r = ri + 2;
      const cells = columns
        .map((col, ci) => {
          const v = row[ci];
          const ref = `${columnLetter(ci)}${r}`;
          if (v === null || v === undefined || v === '') return '';
          if (typeof v === 'number' && Number.isFinite(v)) {
            const style =
              col.numberFormat === 'money' ? STYLE_MONEY : col.numberFormat === 'integer' ? STYLE_INTEGER : STYLE_TEXT;
            return `<c r="${ref}" s="${style}"><v>${v}</v></c>`;
          }
          return textCell(ref, String(v), STYLE_TEXT);
        })
        .join('');
      return `<row r="${r}">${cells}</row>`;
    })
    .join('');

  const lastRef = `${columnLetter(Math.max(0, columns.length - 1))}${rows.length + 1}`;

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
    `<sheetFormatPr defaultRowHeight="20"/>` +
    `<cols>${cols}</cols>` +
    `<sheetData>${headerRow}${bodyRows}</sheetData>` +
    `<autoFilter ref="A1:${lastRef}"/>` +
    `</worksheet>`
  );
}

const STYLES_XML =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
  `<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts>` +
  `<fonts count="2">` +
  `<font><sz val="11"/><name val="${DEFAULT_FONT}"/></font>` +
  `<font><b/><sz val="11"/><color rgb="FF1A2A4F"/><name val="${DEFAULT_FONT}"/></font>` +
  `</fonts>` +
  `<fills count="3">` +
  `<fill><patternFill patternType="none"/></fill>` +
  `<fill><patternFill patternType="gray125"/></fill>` +
  `<fill><patternFill patternType="solid"><fgColor rgb="FFFDE9A8"/><bgColor indexed="64"/></patternFill></fill>` +
  `</fills>` +
  `<borders count="2">` +
  `<border><left/><right/><top/><bottom/><diagonal/></border>` +
  `<border><left/><right/><top/><bottom style="thin"><color rgb="FFC9A227"/></bottom><diagonal/></border>` +
  `</borders>` +
  `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
  `<cellXfs count="4">` +
  `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>` +
  `<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>` +
  `<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top"/></xf>` +
  `<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top"/></xf>` +
  `</cellXfs>` +
  `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
  `</styleSheet>`;

/** Builds a single-sheet .xlsx workbook. Cells are stored as UTF-8 XML, so Khmer text opens correctly in Excel. */
export async function buildXlsxBlob(options: XlsxExportOptions): Promise<Blob> {
  const sheetName = escapeXml(sanitizeSheetName(options.sheetName || 'Sheet1'));
  // createFolders: false keeps the package free of bare directory entries, which strict readers dislike.
  const zip = new JSZip();
  const addFile = (path: string, content: string) => zip.file(path, content, { createFolders: false });

  addFile(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
      `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
      `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
      `</Types>`
  );
  addFile(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
      `</Relationships>`
  );
  addFile(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
      `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      `<sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets>` +
      `<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${sheetName.replace(/'/g, "''")}'!$A$1:$${columnLetter(Math.max(0, options.columns.length - 1))}$${options.rows.length + 1}</definedName></definedNames>` +
      `</workbook>`
  );
  addFile(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
      `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      `</Relationships>`
  );
  addFile('xl/styles.xml', STYLES_XML);
  addFile('xl/worksheets/sheet1.xml', buildSheetXml(options.columns, options.rows));

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    compression: 'DEFLATE'
  });
}

/** Builds the workbook and triggers a browser download. */
export async function exportXlsx(options: XlsxExportOptions): Promise<void> {
  const blob = await buildXlsxBlob(options);
  const filename = options.filename.toLowerCase().endsWith('.xlsx') ? options.filename : `${options.filename}.xlsx`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
