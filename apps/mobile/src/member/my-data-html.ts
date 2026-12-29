import type { MyData } from '@sportex/shared';
import type { TFunction } from 'i18next';

const entities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const escape = (text: string) => text.replace(/[&<>"']/g, (sign) => entities[sign] as string);
const words = (key: string) =>
  key.charAt(0).toUpperCase() + key.slice(1).replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`);
/** MEDICAL_HOLD reads better as Medical hold. Names and numbers stay as they are. */
const readable = (value: string) =>
  /^[A-Z]+(_[A-Z0-9]+)*$/.test(value) && value.length > 3
    ? value.charAt(0) + value.slice(1).toLowerCase().replaceAll('_', ' ')
    : value;

type Rows = MyData['people'][number]['sections'][string];

/** The page that becomes the PDF. */
export function myDataHtml(data: MyData, t: TFunction): string {
  const show = (value: Rows[number][string]) =>
    value === null || value === undefined
      ? ''
      : typeof value === 'boolean'
        ? t(value ? 'myData.yes' : 'myData.no')
        : readable(String(value));
  const name = (key: string) => escape(t(`myData.fields.${key}`, { defaultValue: words(key) }));
  const cell = (row: Rows[number], key: string) => `<td dir="auto">${escape(show(row[key]))}</td>`;
  const table = (rows: Rows) => {
    // Columns that nobody filled in are left out.
    const keys = [...new Set(rows.flatMap(Object.keys))].filter((key) =>
      rows.some((row) => show(row[key]) !== ''),
    );
    // One long row reads better from top to bottom.
    return rows.length === 1 && keys.length > 6
      ? `<table>${keys.map((key) => `<tr><th>${name(key)}</th>${cell(rows[0] as Rows[number], key)}</tr>`).join('')}</table>`
      : `<table><thead><tr>${keys.map((key) => `<th>${name(key)}</th>`).join('')}</tr></thead>${rows
          .map((row) => `<tr>${keys.map((key) => cell(row, key)).join('')}</tr>`)
          .join('')}</table>`;
  };
  const people = data.people.map(
    (person) =>
      `<h1>${escape(person.name)}</h1>${Object.entries(person.sections)
        .filter(([, rows]) => rows.length)
        .map(
          ([key, rows]) =>
            `<h2>${escape(t(`myData.sections.${key}`, { defaultValue: words(key) }))}</h2>${table(rows)}`,
        )
        .join('')}<p>${escape(t('myData.empty'))}</p>`,
  );
  const made = t('myData.created', {
    date: data.createdAt.slice(0, 10),
    club: data.club,
    interpolation: { escapeValue: false },
  });
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escape(t('myData.title'))}</title><style>
body{font:12px/1.45 Cairo,Arial,sans-serif;color:#10182D;margin:28px}
h1{font-size:22px;margin:32px 0 0;border-bottom:3px solid #176BFF}
h2{font-size:15px;margin:20px 0 6px;color:#1257D6;break-after:avoid}
p{color:#56647A;margin:16px 0 0}
table{width:100%;border-collapse:collapse}
tr{break-inside:avoid}
th,td{padding:4px 8px 4px 0;border-bottom:1px solid #DDE4EA;text-align:start;vertical-align:top;overflow-wrap:break-word}
th{font-size:11px;font-weight:600;color:#56647A}
</style></head><body><p>${escape(made)}</p>${people.join('')}</body></html>`;
}
