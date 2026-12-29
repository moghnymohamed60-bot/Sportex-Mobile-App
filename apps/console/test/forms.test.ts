import { planDraftSchema, planSchema, savePlanSchema, type PlanDraft } from '@sportex/shared';
import { expect, it } from 'vitest';
import {
  nextStepStart,
  planField,
  planInput,
  planValues,
  type PlanValues,
} from '@/doctor/plan-form';
import { lines, number, piastres, schemaResolver } from '@/lib/form';
import { clubFormat, firstName, initials, pounds } from '@/lib/format';
import { safeNext } from '@/lib/session';

const timeZone = 'Africa/Cairo';
const context = { today: '2026-12-05', timeZone, title: 'Your right ankle recovery plan' };
const plan: PlanDraft = {
  title: 'Right ankle sprain',
  summary: 'The ligaments of your ankle were stretched.',
  startsOn: '2026-12-05',
  returnOn: '2026-12-26',
  sections: {
    roadmap: [
      { title: 'Rest', from: '2026-12-05', to: '2026-12-11' },
      { title: 'Back', from: '2026-12-12' },
    ],
    treatment: [
      { title: 'Ice', note: '15 minutes', timesPerDay: 3 },
      { title: 'Move', unlocksOn: '2026-12-08' },
    ],
    canDo: ['Walk', 'Swim'],
    avoid: ['Running'],
    contactIf: [],
    checkUp: { at: '2026-12-19T09:00:00.000Z', place: 'Medical room' },
  },
};
const resolve = (values: PlanValues, schema: typeof planDraftSchema | typeof planSchema) =>
  schemaResolver<PlanValues, PlanDraft>(schema, (form) => planInput(form, timeZone), planField)(
    values,
    undefined,
    { fields: {}, shouldUseNativeValidation: false },
  );

it('gives back the same plan after a look at the form', () => {
  expect(planDraftSchema.parse(planInput(planValues(plan, context), timeZone))).toEqual(plan);
});

it('keeps the check-up at the time of the club in summer too', () => {
  const values = planValues(null, context);
  values.checkUp = { day: '2026-07-01', time: '11:00', place: 'Medical room', note: '' };
  const { sections } = planDraftSchema.parse(planInput(values, timeZone));
  expect(sections.checkUp?.at).toBe('2026-07-01T08:00:00.000Z');
});

it('saves a new plan with gaps as a draft but does not send it', async () => {
  const values = planValues(null, context);
  expect((await resolve(values, planDraftSchema)).errors).toEqual({});
  const { errors } = await resolve(values, planSchema);
  expect(Object.keys(errors).sort()).toEqual(['roadmap', 'summary', 'treatment']);
  expect(errors.summary?.message).toBe('Explain the injury in simple words.');
});

it('puts a problem at the field that has it', async () => {
  const values = planValues(plan, context);
  values.roadmap[0]!.to = '2026-12-01';
  values.checkUp.time = '';
  const first = await resolve(values, planDraftSchema);
  expect(first.errors.checkUp).toMatchObject({ day: { message: expect.any(String) } });
  values.checkUp.time = '11:00';
  const { errors } = await resolve(values, planSchema);
  expect(errors.roadmap).toMatchObject([{ to: { message: 'The step ends before it begins.' } }]);
});

it('starts the next step after the last one', () => {
  expect(nextStepStart([{ title: '', from: '', to: '2026-12-31' }])).toBe('2027-01-01');
  expect(nextStepStart([])).toBe('');
});

it('reads money, numbers and lists as they are typed', async () => {
  expect([piastres('99.99'), piastres(''), piastres('abc')]).toEqual([9999, undefined, NaN]);
  expect([number(' 3 '), number('')]).toEqual([3, undefined]);
  expect(lines(' one \n\ntwo')).toEqual(['one', 'two']);
  expect(pounds(150_000)).toBe('1,500');
  const resolver = schemaResolver(
    savePlanSchema,
    (values: { price: string }) => ({
      name: 'Year',
      memberType: 'MAIN',
      months: 12,
      isActive: true,
      pricePiastres: piastres(values.price),
    }),
    (path) => (path === 'pricePiastres' ? 'price' : path),
  );
  const options = { fields: {}, shouldUseNativeValidation: false };
  expect((await resolver({ price: '0' }, undefined, options)).errors.price?.message).toBe(
    'Set a price.',
  );
  // No words of its own in the schema, so the general ones.
  expect((await resolver({ price: '' }, undefined, options)).errors.price?.message).toBe(
    'Fill this in correctly.',
  );
});

it('shows moments in the time of the club and days as they are', () => {
  const format = clubFormat(timeZone);
  expect(format.time('2026-12-05T07:41:00.000Z')).toBe('09:41');
  expect(format.moment('2026-12-04T22:30:00.000Z')).toBe('Sat 5 Dec, 00:30');
  expect(format.day('2026-12-05')).toBe('Sat 5 Dec');
  expect(format.longDay('2026-12-05')).toBe('Saturday 5 December 2026');
  expect(format.hour('2026-12-04T22:30:00.000Z')).toBe(0);
});

it('leaves titles out of names', () => {
  expect([initials('Dr. Nour Hassan'), firstName('Dr. Nour Hassan')]).toEqual(['NH', 'Nour']);
});

it.each([
  ['/doctor/cases/1', '/doctor/cases/1'],
  ['/admin/memberships?tab=switches', '/admin/memberships?tab=switches'],
  ['https://evil.test', null],
  ['//evil.test', null],
  ['/admin.evil.test', null],
  ['/login', null],
  [null, null],
])('opens only its own pages after the login: %s', (next, expected) => {
  expect(safeNext(next)).toBe(expected);
});
