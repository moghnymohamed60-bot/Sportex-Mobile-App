import { documentTypes } from '@sportex/shared';
import type { Page } from '@playwright/test';
import QRCode from 'qrcode';
import { app, expect, expectAccessible, test } from './helpers';

const toast = (page: Page, text: string | RegExp) =>
  expect(page.locator('.toast').getByText(text)).toBeVisible();

test('a visitor is approved, checked at the gate and let in or not', async ({ admin: page }) => {
  // The demo club starts with three requests for today.
  const omar = await app('omar');
  const { items } = await omar.visitors.list();
  const visitor = (name: string) => items.find((item) => item.name === name)!;
  const [guest, other, refused] = [
    visitor('Karim Sameh Fouad'),
    visitor('Nada Hesham'),
    visitor('Sherif Gamal'),
  ];
  await page.goto('/admin');
  await expectAccessible(page);
  await page.getByRole('link', { name: /Visitor requests/ }).click();
  await page.waitForURL('**/admin/visitors');
  await expectAccessible(page);
  const row = (name: string) => page.getByRole('row', { name }).first();
  for (const { name } of [guest, other]) {
    await row(name)
      .getByRole('button', { name: /Approve/ })
      .click();
    await toast(page, /Date approved/);
    await expect(row(name).getByRole('button', { name: /Approve/ })).toHaveCount(0);
  }
  await row(refused.name)
    .getByRole('button', { name: /Refuse/ })
    .click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Refuse' }).click();
  await expect(dialog.getByText('Write a short reason for the member.')).toBeVisible();
  await dialog.getByLabel('Reason').fill('The club is full that day');
  await dialog.getByRole('button', { name: 'Refuse' }).click();
  await toast(page, /Refused/);
  expect(await omar.visitors.get(refused.id)).toMatchObject({
    status: 'REJECTED',
    reviewNote: 'The club is full that day',
  });

  // The first pass goes through the camera, the second is typed.
  const { code } = (await omar.visitors.get(guest.id)).pass!;
  await showToCamera(page, code);
  await page.getByRole('link', { name: 'Scan a pass' }).click();
  await page.waitForURL('**/gate');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Scan with the camera' }).click();
  await expect(page.getByText('Pass found')).toBeVisible();
  await expect(page.getByRole('definition').filter({ hasText: guest.name })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Allow entry' }).click();
  await expect(page.getByText('Entry allowed')).toBeVisible();
  await page.getByRole('button', { name: 'Next visitor' }).click();

  const check = async (text: string) => {
    await page.getByLabel('Code on the pass').fill(text);
    await page.getByRole('button', { name: 'Check the code' }).click();
  };
  await check(code);
  await expect(page.getByText('This pass was already used.')).toBeVisible();
  await check('SPX-0000-0000-0000-0000');
  await expect(page.getByText('This is not a visitor pass of this club.')).toBeVisible();
  await check((await omar.visitors.get(other.id)).pass!.code);
  await page.getByRole('button', { name: 'Deny entry' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Deny entry' }).click();
  await expect(page.getByText('Entry denied')).toBeVisible();
  await expect(page.getByRole('row', { name: other.name }).first()).toContainText('No ID shown');
  await expect(page.getByRole('row', { name: guest.name }).first()).toContainText('Admitted');
});

test('a player is refused, asks again and joins the team', async ({ admin: page }) => {
  const omar = await app('omar');
  const { sports } = await omar.sports.list();
  const { teams } = await omar.sports.teams(sports.find(({ slug }) => slug === 'football')!.id);
  const teamId = teams[0]!.id;
  const { memberId } = (await omar.renewals.options()).people[0]!;
  const ask = () => omar.registrations.create({ teamId, memberId });
  const { id } = await ask();

  await page.goto('/admin/players');
  await expectAccessible(page);
  const row = page.getByRole('row', { name: /Omar Khalil/ });
  await row.getByRole('button', { name: /Refuse/ }).click();
  await page.getByRole('dialog').getByLabel('Reason').fill('Please come to a trial first');
  await page.getByRole('dialog').getByRole('button', { name: 'Refuse' }).click();
  await expect(page.getByText('No registrations are waiting')).toBeVisible();
  await page.getByRole('link', { name: 'Refused' }).click();
  await expect(row).toContainText('Please come to a trial first');

  await ask();
  await page.goto('/admin/players');
  await row.getByRole('button', { name: /Approve/ }).click();
  await toast(page, /Approved/);
  expect((await omar.registrations.get(id)).status).toBe('APPROVED');
});

test('memberships: a switch with its papers, a payment at the desk and a plan', async ({
  admin: page,
}) => {
  const omar = await app('omar');
  const photo = await QRCode.toBuffer('Sample document', { width: 400 });
  for (const type of documentTypes) {
    const { id, target } = await omar.membership.startUpload({
      type,
      fileName: `${type.toLowerCase()}.png`,
      contentType: 'image/png',
    });
    const form = new FormData();
    for (const [key, value] of Object.entries(target.fields)) form.append(key, value);
    form.append('file', new Blob([new Uint8Array(photo)], { type: 'image/png' }));
    expect((await fetch(target.url, { method: 'POST', body: form })).ok).toBe(true);
    await omar.membership.finishUpload(id);
  }
  await omar.membership.submitSwitch();

  await page.goto('/admin/memberships?tab=switches');
  await page.getByRole('link', { name: 'Review Omar Khalil' }).click();
  await expect(page.getByRole('heading', { name: 'Review: Omar Khalil' })).toBeVisible();
  const paper = page.getByRole('img', { name: 'ID front' });
  // The picture really loaded: the security policy allows the storage.
  await expect(paper).toHaveJSProperty('naturalWidth', 400);
  await page.getByRole('button', { name: 'Degree' }).click();
  await expect(page.getByRole('img', { name: 'Degree' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: /Approve/ }).click();
  await toast(page, 'Omar Khalil is now a main member.');
  expect((await omar.membership.overview()).type).toBe('MAIN');

  const person = (await omar.renewals.options()).people[0]!;
  await omar.renewals.create(
    {
      items: [{ memberId: person.memberId, planId: person.plans[0]!.id }],
      method: 'AT_CLUB',
      returnTo: 'app',
    },
    crypto.randomUUID(),
  );
  await page.goto('/admin/memberships');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Payment received from Omar Khalil' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Payment received' }).click();
  await toast(page, /Renewed/);
  await expect(page.getByText('No payments are waiting')).toBeVisible();

  await page.getByRole('link', { name: 'Plans' }).click();
  await page.getByRole('button', { name: 'Add a plan' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').fill('Main member, 6 months');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByText('Fill this in correctly.')).toBeVisible();
  await expectAccessible(page);
  await dialog.getByLabel('Length in months').fill('6');
  await dialog.getByLabel('Price in EGP').fill('850.50');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await toast(page, 'Plan saved.');
  await expect(page.getByRole('row', { name: /6 months/ }).first()).toContainText('EGP 850.5');
});

test('courts, trips and news reach the members', async ({ admin: page }) => {
  const haya = await app('haya');
  const stamp = String(Date.now());
  const dialog = page.getByRole('dialog');

  await page.goto('/admin/facilities');
  await page.getByRole('button', { name: 'Add a court' }).click();
  await dialog.getByLabel('Name').fill(`Tennis ${stamp}`);
  await dialog.getByLabel('Sport').fill('Tennis');
  await dialog.getByLabel('Surface').fill('Clay');
  await dialog.getByLabel('Price for an hour').fill('200');
  await dialog.getByLabel('Deposit for an hour').fill('300');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByText('The deposit is more than the price.')).toBeVisible();
  await expectAccessible(page);
  await dialog.getByLabel('Deposit for an hour').fill('50');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await toast(page, 'Court saved.');
  expect(JSON.stringify(await haya.courts.list())).toContain(stamp);
  await page.getByRole('button', { name: `Edit Tennis ${stamp}` }).click();
  await dialog.getByLabel('Members can book this court').uncheck();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('row', { name: stamp })).toContainText('Hidden');
  expect(JSON.stringify(await haya.courts.list())).not.toContain(stamp);

  await page.goto('/admin/trips');
  await page.getByRole('button', { name: 'Add a trip' }).click();
  await dialog.getByLabel('Name').fill(`Trip ${stamp}`);
  await dialog.getByLabel('City').fill('Dahab');
  await dialog.getByLabel('Description').fill('Two days by the sea.');
  await dialog.getByLabel('First day').fill('2026-12-29');
  await dialog.getByLabel('Leaves at').fill('06:00');
  await dialog.getByLabel('Last day').fill('2026-12-30');
  await dialog.getByLabel('Back at').fill('21:00');
  await dialog.getByLabel('Meeting point').fill('Main gate');
  await dialog.getByLabel('Included in the price').fill('Bus\nHotel');
  await dialog.getByLabel('Price for one person').fill('1200');
  await dialog.getByLabel('Seats').fill('20');
  await expectAccessible(page);
  await dialog.getByRole('button', { name: 'Save' }).click();
  await toast(page, 'Trip saved.');
  await expect(page.getByRole('row', { name: stamp })).toContainText('Tue 29 Dec, 06:00');
  expect(JSON.stringify(await haya.trips.list())).toContain(stamp);
  await page.getByRole('button', { name: `Call off Trip ${stamp}` }).click();
  await dialog.getByRole('button', { name: 'Call off the trip' }).click();
  await toast(page, /Trip called off/);
  expect(JSON.stringify(await haya.trips.list())).not.toContain(stamp);

  await page.goto('/admin/news');
  await expectAccessible(page);
  await page.getByLabel('Title', { exact: true }).fill(`News ${stamp}`);
  await page.getByLabel('Message', { exact: true }).fill('The pool opens at seven tomorrow.');
  await page.getByLabel('Day', { exact: true }).fill('2026-12-20');
  await page.getByRole('button', { name: 'Publish announcement' }).click();
  await expect(page.getByText('An event needs a day and a time.')).toBeVisible();
  await page.getByLabel('Time', { exact: true }).fill('10:00');
  await page.getByRole('button', { name: 'Publish announcement' }).click();
  await toast(page, /Published\. \d+ (person was|people were) notified\./);
  expect((await haya.news.list()).items[0]).toMatchObject({
    title: `News ${stamp}`,
    eventAt: '2026-12-20T08:00:00.000Z',
  });
  await page.getByRole('button', { name: `Remove News ${stamp}` }).click();
  await dialog.getByRole('button', { name: 'Remove' }).click();
  await toast(page, 'Announcement removed.');
  expect((await haya.news.list()).items[0]?.title).not.toContain(stamp);
});

test('notifications lead to the request', async ({ admin: page }) => {
  const haya = await app('haya');
  const { firstDay } = await haya.visitors.list();
  await haya.visitors.create({
    name: 'Farah Magdy',
    birthDate: '1995-02-03',
    visitDate: firstDay,
  });
  await page.goto('/admin');
  await page.getByRole('link', { name: /Notifications, \d+ new/ }).click();
  await expectAccessible(page);
  await page.getByRole('link', { name: 'New visitor request' }).first().click();
  await page.waitForURL('**/admin/visitors');
  await expect(page.getByRole('row', { name: /Farah Magdy/ })).toBeVisible();
  await page.goto('/notifications');
  await page.getByRole('button', { name: 'Mark all as read' }).click();
  await expect(page.getByRole('link', { name: 'Notifications, 0 new' })).toBeVisible();
});

test('works on a narrow screen without scrolling sideways', async ({ admin: page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const path of [
    '',
    '/visitors',
    '/memberships?tab=plans',
    '/facilities',
    '/trips',
    '/news',
  ]) {
    await page.goto(`/admin${path}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra, path).toBe(0);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
});

/** Puts a picture of the code in front of the camera. */
async function showToCamera(page: Page, code: string) {
  const picture = await QRCode.toDataURL(code, { width: 400, margin: 4 });
  await page.evaluate((source) => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const image = new Image();
    image.src = source;
    const draw = () => canvas.getContext('2d')?.drawImage(image, 120, 40);
    setInterval(draw, 50);
    navigator.mediaDevices.getUserMedia = () => Promise.resolve(canvas.captureStream(20));
  }, picture);
}
