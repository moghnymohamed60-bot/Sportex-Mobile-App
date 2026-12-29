import { expect, expectAccessible, logIn, staff, test } from './helpers';

test('lets only staff in and keeps the tokens away from scripts', async ({ page, context }) => {
  await page.goto('/doctor/cases');
  await page.waitForURL('**/login?next=%2Fdoctor%2Fcases');
  await expect(page.getByRole('heading', { name: 'Staff sign in' })).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('Enter your password.')).toBeVisible();
  await logIn(page, staff.gate, 'wrong');
  await expect(page.getByRole('alert').first()).toHaveText(/Incorrect email or password/);
  await logIn(page, 'haya.tanany@example.com');
  await expect(page.getByRole('alert').first()).toHaveText(/works in the Sportex mobile app/);
  expect(await context.cookies()).toEqual([]);

  // Gate staff asked for a page of the doctor and land on their own.
  await logIn(page, staff.gate);
  await page.waitForURL('**/gate');
  await expect(page.getByRole('heading', { name: 'Gate check' })).toBeVisible();
  expect(await page.evaluate(() => document.cookie)).toBe('');
  const cookies = await context.cookies();
  expect(cookies).toHaveLength(2);
  for (const cookie of cookies)
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Strict' });

  // The API refuses the role as well, not only the page.
  const refused = await page.evaluate(async () =>
    Promise.all(
      ['/api/v1/doctor/desk', '/api/v1/admin/overview', '/api/v1/recovery'].map(
        async (path) => (await fetch(path)).status,
      ),
    ),
  );
  expect(refused).toEqual([403, 403, 404]);
  // Another site can't make the browser of a staff member change something.
  const forged = await context.request.post('/api/v1/notifications/read-all', {
    headers: { origin: 'https://evil.test' },
  });
  expect(forged.status()).toBe(403);

  await page.getByRole('button', { name: 'Log out' }).click();
  await page.waitForURL('**/login');
  expect(await context.cookies()).toEqual([]);
  await page.goto('/gate');
  await page.waitForURL('**/login?next=%2Fgate');
});

test('goes on when the access token has run out', async ({ admin }) => {
  const [access] = (await admin.context().cookies()).filter(({ name }) => /access/.test(name));
  await admin.context().addCookies([{ ...access!, value: 'gone' }]);
  await admin.goto('/admin');
  await expect(admin.getByRole('heading', { level: 1 })).toHaveText(/Hossam/);
});

test('shows a failure and loads again', async ({ admin }) => {
  await admin.route('**/api/v1/admin/courts', (route) => route.abort());
  await admin.goto('/admin/facilities');
  await expect(admin.getByText('This page could not be loaded')).toBeVisible({ timeout: 15_000 });
  await expectAccessible(admin);
  await admin.unroute('**/api/v1/admin/courts');
  await admin.getByRole('button', { name: 'Try again' }).click();
  await expect(admin.getByText('Padel Court 1')).toBeVisible();
});

test('resets a forgotten password over email', async ({ page, request }) => {
  const mail = process.env.MAIL_URL ?? 'http://localhost:8025';
  const secret = 'Another#Pass1';
  const before = await request.get(`${mail}/api/v1/messages?limit=1`);
  const seen = ((await before.json()) as { messages: { ID: string }[] }).messages[0]?.ID;
  await page.goto('/forgot-password');
  await page.getByLabel('Work email').fill(staff.gate);
  await page.getByRole('button', { name: 'Send the link' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
  let link = '';
  await expect(async () => {
    const latest = await request.get(`${mail}/api/v1/message/latest`);
    const { ID, Text, To } = (await latest.json()) as {
      ID: string;
      Text: string;
      To: { Address: string }[];
    };
    expect(ID).not.toBe(seen);
    expect(To[0]?.Address).toBe(staff.gate);
    link = /https?:\S+reset-password\?token=\S+/.exec(Text)?.[0] ?? '';
    expect(link).toContain('/reset-password');
  }).toPass();
  await page.goto(link);
  await expect(page).toHaveURL(/\/reset-password$/);
  await page.getByLabel('New password', { exact: true }).fill(secret);
  await page.getByLabel('Repeat the new password').fill('different');
  await page.getByRole('button', { name: 'Save the password' }).click();
  await expect(page.getByText('The two passwords are not the same.')).toBeVisible();
  await expectAccessible(page);
  await page.getByLabel('Repeat the new password').fill(secret);
  await page.getByRole('button', { name: 'Save the password' }).click();
  await page.getByRole('link', { name: 'Log in' }).click();
  await logIn(page, staff.gate, secret);
  await page.waitForURL('**/gate');
});
