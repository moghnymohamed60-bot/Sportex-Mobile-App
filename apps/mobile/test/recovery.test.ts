import { expect, it } from 'vitest';
import { progress, recoveryHtml, tasksDone } from '../src/member/recovery-view';

const sections = {
  roadmap: [
    { title: 'Rest', from: '2026-12-05', to: '2026-12-11' },
    { title: 'Rehab', from: '2026-12-12' },
  ],
  treatment: [{ title: 'Ice', timesPerDay: 3 }, { title: 'Bandage' }],
  canDo: [],
  avoid: [],
  contactIf: [],
};
const plan = { startsOn: '2026-12-05', returnOn: '2026-12-26', sections };

it('says where the player is on the way back', () => {
  expect(progress(plan, '2026-12-07')).toMatchObject({ day: 3, total: 21, step: 0, weeksLeft: 3 });
  expect(progress(plan, '2026-12-04')).toMatchObject({ day: 1, step: 0 });
  expect(progress(plan, '2026-12-12')).toMatchObject({ day: 8, step: 1, weeksLeft: 2 });
  expect(progress(plan, '2027-01-05')).toMatchObject({ share: 1, step: 1, weeksLeft: 0 });
  expect(progress({ ...plan, returnOn: null }, '2026-12-07')).toMatchObject({
    total: null,
    weeksLeft: null,
  });
});

it('counts a task only when it was done often enough', () => {
  expect(tasksDone({ sections, done: [2, 1] })).toBe(1);
  expect(tasksDone({ sections, done: [3, 1] })).toBe(2);
});

it('escapes what people typed in the PDF', () => {
  const html = recoveryHtml({
    title: '<b>',
    subtitle: '',
    intro: '"&',
    parts: [
      { heading: 'Do', lines: ['<script>'] },
      { heading: 'Empty', lines: [] },
    ],
    footer: '',
  });
  expect(html).toContain('&lt;script&gt;');
  expect(html).not.toMatch(/<script>|<b>|Empty/);
});
