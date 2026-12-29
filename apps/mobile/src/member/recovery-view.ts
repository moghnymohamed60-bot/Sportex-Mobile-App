import type { Recovery, RecoveryPlan } from '@sportex/shared';

const DAY = 24 * 60 * 60_000;
const between = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/** Where the player is on the way back. The day before the plan starts counts as day 1. */
export function progress(
  { startsOn, returnOn, sections }: Pick<RecoveryPlan, 'startsOn' | 'returnOn' | 'sections'>,
  today: string,
) {
  const day = Math.max(1, between(startsOn, today) + 1);
  const total = returnOn ? Math.max(1, between(startsOn, returnOn)) : null;
  const later = sections.roadmap.findIndex(({ from }) => from > today);
  const step = later === -1 ? sections.roadmap.length - 1 : Math.max(0, later - 1);
  return {
    day,
    total,
    share: total ? Math.min(1, day / total) : 0,
    step,
    weeksLeft: returnOn ? Math.max(0, Math.round(between(today, returnOn) / 7)) : null,
  };
}

export const dayOfPlan = (startsOn: string, day: string) => between(startsOn, day) + 1;

export const tasksDone = ({ sections, done }: Pick<RecoveryPlan, 'sections' | 'done'>) =>
  sections.treatment.filter((task, index) => (done[index] ?? 0) >= (task.timesPerDay ?? 1)).length;

/** The same answer with one task changed, so that a tick shows before the server answers. */
export const withTask = (data: Recovery, index: number, done: number): Recovery =>
  data.plan
    ? {
        ...data,
        plan: { ...data.plan, done: data.plan.done.map((was, i) => (i === index ? done : was)) },
      }
    : data;

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escape = (text: string) => text.replace(/[&<>"]/g, (sign) => entities[sign] as string);

/** A plain page for printing. Everything a person typed is escaped. */
export function recoveryHtml(page: {
  title: string;
  subtitle: string;
  intro: string;
  parts: { heading: string; lines: string[] }[];
  footer: string;
}) {
  const parts = page.parts
    .filter(({ lines }) => lines.length > 0)
    .map(
      ({ heading, lines }) =>
        `<h2>${escape(heading)}</h2><ul>${lines.map((line) => `<li>${escape(line)}</li>`).join('')}</ul>`,
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escape(page.title)}</title><style>
body{font:14px/1.5 Cairo,system-ui,sans-serif;color:#101b2d;margin:40px}
h1{font-size:24px;margin:0}h2{font-size:16px;margin:20px 0 4px}
ul{margin:0;padding-inline-start:20px}p{margin:4px 0}small{color:#56647a}
</style></head><body><h1>${escape(page.title)}</h1><p>${escape(page.subtitle)}</p><p>${escape(page.intro)}</p>${parts}<p><small>${escape(page.footer)}</small></p></body></html>`;
}
