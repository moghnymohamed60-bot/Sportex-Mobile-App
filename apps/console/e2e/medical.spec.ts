import { app, expect, expectAccessible, test } from './helpers';

test('an injury goes from the coach to the doctor, the player and back to training', async ({
  doctor: page,
}) => {
  const coach = await app('coach');
  const player = await app('haya');
  const squad = (await coach.coach.players()).players;
  const { id } = squad.find(({ name }) => name === 'Haya Tanany')!;
  const note = `Fell on the left wrist, ${Date.now()}`;
  await coach.coach.reportInjury(id, {
    bodyArea: 'WRIST_HAND',
    side: 'LEFT',
    painLevel: 7,
    description: note,
    stopTraining: true,
  });

  // The doctor finds the report first in the queue.
  await page.goto('/doctor');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Dr\. Nour/);
  await expectAccessible(page);
  await page
    .getByRole('link', { name: /Review.*Haya/ })
    .first()
    .click();
  await page.waitForURL('**/doctor/reports/*');
  await expect(page.getByText(note)).toBeVisible();
  await expect(page.getByText('Left wrist or hand', { exact: true })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Start diagnosis' }).click();
  await page.waitForURL('**/doctor/cases/*');
  await expectAccessible(page);

  // A plan needs a diagnosis, and enough for the player to follow.
  await expect(page.getByRole('button', { name: 'Send to the player' })).toBeDisabled();
  await page.getByRole('textbox', { name: 'Diagnosis' }).fill('Left wrist sprain');
  await page.getByLabel('Severity').selectOption('Moderate');
  await page.getByRole('button', { name: 'Save diagnosis' }).click();
  await expect(page.getByText('Diagnosis saved.')).toBeVisible();
  await page.getByRole('button', { name: 'Send to the player' }).click();
  await expect(page.getByText('Explain the injury in simple words.')).toBeVisible();
  await expect(page.getByText('Add at least one task.')).toBeVisible();

  await page.getByLabel('What happened, in simple words').fill('You stretched your left wrist.');
  await page.getByLabel('Expected return to training').fill('2026-12-26');
  await page.getByLabel('Step 1', { exact: true }).fill('Rest');
  await page.getByLabel('Until (optional)').fill('2026-12-12');
  await page.getByRole('button', { name: 'Add a step' }).click();
  await page.getByLabel('Step 2', { exact: true }).fill('Light training');
  await expect(page.getByLabel('From', { exact: true }).nth(1)).toHaveValue('2026-12-13');
  await page.getByLabel('Task 1', { exact: true }).fill('Ice the wrist');
  await page.getByLabel('How often').selectOption('3');
  await page.getByLabel('What to avoid').fill('Shooting\nPush-ups');
  await page.getByLabel('Day', { exact: true }).fill('2026-12-19');
  await page.getByLabel('Time', { exact: true }).fill('11:30');
  await page.getByLabel('Place', { exact: true }).fill('Club medical room');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('Draft saved.')).toBeVisible();
  expect((await player.recovery.get()).plan?.summary).not.toBe('You stretched your left wrist.');

  // The draft is still there after a reload.
  await page.reload();
  await expect(page.getByLabel('Task 1', { exact: true })).toHaveValue('Ice the wrist');
  await expect(page.getByLabel('Time', { exact: true })).toHaveValue('11:30');
  await page.getByRole('button', { name: 'Send to the player' }).click();
  await expect(page.getByText('Plan sent.')).toBeVisible();
  await expect(page.getByText('Not confirmed yet')).toBeVisible();

  // The player reads it, confirms and asks something.
  const { plan } = await player.recovery.get();
  expect(plan).toMatchObject({
    diagnosis: 'Left wrist sprain',
    summary: 'You stretched your left wrist.',
    sections: {
      avoid: ['Shooting', 'Push-ups'],
      treatment: [{ title: 'Ice the wrist', timesPerDay: 3 }],
      checkUp: { at: '2026-12-19T09:30:00.000Z', place: 'Club medical room' },
    },
  });
  await player.recovery.acknowledge(plan!.id);
  await player.recovery.ask(plan!.id, 'May I swim?');
  await page.reload();
  await expect(page.getByText('Read and confirmed')).toBeVisible();
  await page.getByLabel('Your answer').fill('Not before the check-up.');
  await page.getByRole('button', { name: 'Send answer' }).click();
  await expect(page.getByText(/Answer sent to Haya/)).toBeVisible();
  expect((await player.recovery.get()).plan?.questions[0]?.answer).toBe('Not before the check-up.');

  // The coach sees the hold and nothing else.
  const onHold = await coach.coach.player(id);
  expect(onHold.health.status).toBe('MEDICAL_HOLD');
  expect(JSON.stringify(onHold)).not.toMatch(/sprain|Ice the wrist/);

  await page.getByRole('button', { name: 'Clear to train' }).click();
  const dialog = page.getByRole('dialog', { name: 'Clear Haya Tanany to train?' });
  await expectAccessible(page);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.getByRole('button', { name: 'Clear to train' }).click();
  await dialog.getByRole('button', { name: 'Clear to train' }).click();
  await expect(page.getByRole('heading', { name: 'Closed case' })).toBeVisible();
  expect((await coach.coach.player(id)).health.status).toBe('CLEARED');

  await page.goto('/doctor/cases?state=closed');
  await page
    .getByRole('link', { name: /Open case.*Haya/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Closed case' })).toBeVisible();
});
