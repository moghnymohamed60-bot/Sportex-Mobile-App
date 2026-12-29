import { expect, mailedCode, password, test } from './people';

test.describe.configure({ mode: 'default' });

test('1. a new member signs up with an emailed code and sees Home', async ({ visitor: phone }) => {
  const email = 'laila.mostafa@example.com';
  await phone.open('/signup');
  await phone.field('Member ID').fill('204540');
  await phone.birthDate(3, 10, 1998);
  await phone.tap('Verify membership');
  await phone.see(/do not match our records/);
  await phone.birthDate(2, 10, 1998);
  await phone.tap('Verify membership');
  await phone.see('Laila Mostafa');
  await phone.field('Email').fill(email);
  await phone.field('Password').fill(password);
  await phone.field('Confirm password').fill(password);
  await phone.tap('Create account');
  await phone.see('Check your email');
  await phone.field('6-digit code').fill(await mailedCode(email));
  await phone.tap('Confirm email');
  await phone.see('Account created');
  await phone.tap('Go to log in');
  await phone.field('Email').fill(email);
  await phone.field('Password').fill(password);
  await phone.tap('Log in');
  await phone.at(/\/home$/);
  await phone.see(/Hi, Laila/);
});

test('2. a court is booked and paid once, seen in Payments and cancelled', async ({
  haya,
  omar,
}) => {
  const slot = (phone: typeof haya) => phone.role('checkbox', /5:00 PM/);
  await haya.open('/services');
  await haya.tap(/Book a court/);
  await haya.tap(/View times for Padel Court 1/);
  await slot(haya).click();
  await haya.see('5:00 – 6:00 PM');
  await haya.tap('Continue');
  await haya.at(/\/book\/checkout$/);
  await haya.tap(/Pay EGP 100/);

  // A declined card books nothing.
  await haya.at(/\/payments\/demo\//);
  await haya.page.getByLabel('Card number').fill('4000 0000 0000 0002');
  await haya.pay();
  await haya.see('Payment was not completed');
  await haya.tap('Try again');
  await haya.pay();
  await haya.see('Your court is booked');

  await omar.open('/book');
  await omar.tap(/View times for Padel Court 1/);
  await omar.see(/Choose times/);
  await expect(slot(omar)).toBeDisabled();

  await haya.open('/payments');
  await haya.see(/Padel Court 1/);
  await haya.openNotification(/Booking confirmed, Padel Court 1/);
  await haya.at(/\/bookings\//);
  await haya.see('Confirmed booking');
  await haya.tap('Cancel booking');
  await haya.see('Cancel this booking?');
  await haya.tap('Cancel booking');
  await haya.see('Your slot is free again');

  await omar.open('/book');
  await omar.tap(/View times for Padel Court 1/);
  await expect(slot(omar)).toBeEnabled();
});

test('3. a parent asks for a team, the admin approves it, and a full team says so', async ({
  ahmed,
  haya,
  admin,
}) => {
  await ahmed.open('/services');
  await ahmed.tap(/Join a sport/i);
  await ahmed.tap(/^Football, /);
  await ahmed.tap(/^Under 12,/);
  await ahmed.see('Confirm registration');
  await ahmed.tap('Salma');
  await ahmed.see(/Salma Tanany/);
  // A parent agrees for a child, where the club has no consent yet.
  const consent = ahmed.page.getByRole('checkbox').filter({ visible: true });
  if (await consent.count()) await consent.last().click();
  await ahmed.tap(/Send registration request/);
  await ahmed.see('Registration request sent');
  await ahmed.tap(/View request status/);
  await ahmed.see('Awaiting club admin review');

  await admin.open('/admin/players');
  await admin
    .row(/Salma Tanany/)
    .getByRole('button', { name: /Approve/ })
    .click();
  await admin.toast(/Approved/);

  await ahmed.openNotification(/registration|joined|approved/i);
  await ahmed.at(/\/register\/status\//);
  await ahmed.see(/approved/i);

  await haya.open('/register');
  await haya.tap(/Basketball/);
  await haya.tap(/^Under 18,/);
  await haya.see(/Team is full/i);
});

test('4. a visitor pass opens the gate once, on its day, and not after a cancellation', async ({
  omar,
  admin,
  gate,
}) => {
  const check = async (code: string) => {
    await gate.open('/gate');
    await gate.page.getByLabel('Code on the pass').fill(code);
    await gate.press('Check the code');
  };
  const passCode = async () => {
    await omar.at(/\/pass$/);
    const text = await omar.shown(omar.page.getByText(/^Code SPX/)).textContent();
    return (text ?? '').replace('Code ', '');
  };
  // The demo club has a request for today.
  await admin.open('/admin/visitors');
  await admin
    .row(/Karim Sameh Fouad/)
    .getByRole('button', { name: /Approve/ })
    .click();
  await admin.toast(/Date approved/);
  await omar.open('/visitors');
  await omar.tap(/^Karim Sameh Fouad/);
  await omar.see(/Confirmed/);
  await omar.tap(/View QR/);
  const today = await passCode();
  await check(today);
  await gate.press('Allow entry');
  await expect(gate.page.getByText('Entry allowed')).toBeVisible();
  await check(today);
  await expect(gate.page.getByText('This pass was already used.')).toBeVisible();
  // The open pass closes by itself.
  await omar.see('Visit completed');

  await omar.open('/visitors');
  await omar.field('Full name (English)').fill('Sara Ahmed');
  await omar.birthDate(14, 3, 1998);
  await omar.page.getByRole('radio').filter({ visible: true }).first().click();
  await omar.tap(/Send request/);
  await omar.see('Waiting for club admin');
  await admin.open('/admin/visitors');
  await admin
    .row(/Sara Ahmed/)
    .getByRole('button', { name: /Approve/ })
    .click();
  await admin.toast(/Date approved/);
  // The message opens the pass itself.
  await omar.openNotification(/Sara Ahmed/);
  const later = await passCode();
  await check(later);
  await expect(gate.page.getByText(/not valid today|is for|another day/i).first()).toBeVisible();
  await expect(gate.page.getByRole('button', { name: 'Allow entry' })).toHaveCount(0);

  await omar.tap(/Cancel invitation/);
  await omar.see(/Keep invitation/);
  await omar.tap(/Cancel invitation/);
  await omar.see(/was cancelled/);
  await check(later);
  await expect(gate.page.getByText(/cancelled/i).first()).toBeVisible();
});

test('5. a member over 21 becomes a main member with 8 papers, a younger one can’t ask', async ({
  omar,
  haya,
  admin,
}) => {
  await haya.open('/membership/switch');
  await haya.see(/21/);
  await expect(haya.page.getByRole('button', { name: /No file/ })).toHaveCount(0);

  await omar.open('/membership');
  await omar.tap(/Change to main/);
  const empty = omar.page.getByRole('button', { name: /No file/ }).filter({ visible: true });
  await expect(empty).toHaveCount(8);
  for (let left = 8; left > 0; left--) {
    await empty.first().click();
    const chooser = omar.page.waitForEvent('filechooser');
    await omar.tap(/Choose a file/);
    await (
      await chooser
    ).setFiles({
      name: `paper-${left}.pdf`,
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4\n%Sportex test paper\n%%EOF\n'),
    });
    await expect(empty).toHaveCount(left - 1);
  }
  await omar.role('checkbox', /confirm/i).click();
  await omar.tap(/^Submit/);
  await omar.see('Request submitted');
  await omar.see(/8 of 8/);

  await admin.open('/admin/memberships?tab=switches');
  await admin.page.getByRole('link', { name: 'Review Omar Khalil' }).click();
  await admin.press(/Approve/);
  await admin.toast('Omar Khalil is now a main member.');
  await omar.openNotification(/main member|membership/i);
  await omar.open('/membership');
  await omar.see(/Main member/);
});

test('6. a membership is renewed and its end date moves on', async ({ haya }) => {
  await haya.open('/membership/renew');
  await haya.role('checkbox', /Haya/).check();
  await haya.tap('Continue');
  await haya.see('Renewal summary');
  await haya.tap(/^Pay EGP/);
  await haya.pay();
  await haya.see(/membership renewed|memberships renewed/);
  await haya.tap(/View my membership/);
  await haya.see(/2028/);
  await haya.openNotification(/renewed/i);
});

test('7. what the coach plans, marks and records reaches the players', async ({ coach, haya }) => {
  await haya.open('/standings');
  await haya.see('7–3');

  await coach.open('/coach/add-session?day=2026-12-09');
  await coach.field('Title').fill('Court: Free throws');
  await coach.tap(/^Time/);
  await coach.tap('Done');
  await coach.field('Place').fill('Indoor Hall 2');
  await coach.tap('Save and notify players');
  await coach.see('Session added');

  await coach.open('/coach/attendance');
  await coach.tap('Mark all as attended');
  await coach.pick('Yara Fathy: Absent');
  await coach.tap(/^Save attendance/);
  await coach.see('Attendance saved');

  await coach.open('/coach/players');
  await coach.tap(/^Haya/);
  await coach.pick('Effort: 5 of 5');
  await coach.pick('Skill: 4 of 5');
  await coach.pick('Teamwork: 5 of 5');
  await coach.field('Comment for Haya').fill('Great energy today.');
  await coach.tap('Save analytics');
  await coach.see('Analytics saved');

  await coach.open('/coach/results');
  await coach.tap(/^Record result/);
  await coach.field('Points of Our team').fill('70');
  await coach.field('Points of Ahly U16').fill('64');
  await coach.tap('Add scorer');
  await coach.pick(/^Haya/);
  await coach.field('Points').fill('18');
  await coach.tap('Done');
  await coach.tap('Save result');
  await coach.tap('Record now');
  await coach.see('Result saved');

  await haya.open('/schedule?day=2026-12-09');
  await haya.see('Court: Free throws');
  await haya.open('/dashboard');
  await haya.see(/Great energy today/);
  await haya.open('/standings');
  await haya.see('8–3');
  await haya.openNotification(/result|won/i);
});

test('8. an injury goes to the doctor, the player confirms the plan, the coach sees only the status', async ({
  coach,
  doctor,
  haya,
}) => {
  await coach.open('/coach/players');
  await coach.tap(/^Haya/);
  await coach.tap('Report an injury');
  await coach.pick('Ankle');
  await coach.pick('Right');
  await coach.pick('7');
  await coach.field('What happened?').fill('Landed on a foot after a rebound.');
  await coach.tap('Send to doctor');
  await coach.see('Sent to the doctor');
  await coach.tap('Back to my players');
  await coach.see(/Medical hold 2/);

  const { page } = doctor;
  await doctor.open('/doctor');
  await page
    .getByRole('link', { name: /Review.*Haya/ })
    .first()
    .click();
  await expect(page.getByText('Landed on a foot after a rebound.')).toBeVisible();
  await doctor.press(/Accept|Open a case|Start/);
  await page.waitForURL('**/doctor/cases/*');
  await page.getByRole('textbox', { name: 'Diagnosis' }).fill('Right ankle sprain');
  await page.getByLabel('Severity').selectOption('Moderate');
  await doctor.press('Save diagnosis');
  await expect(page.getByText('Diagnosis saved.')).toBeVisible();
  await page.getByLabel('What happened, in simple words').fill('You stretched your ankle.');
  await page.getByLabel('Expected return to training').fill('2026-12-26');
  await page.getByLabel('Step 1', { exact: true }).fill('Rest');
  await page.getByLabel('Task 1', { exact: true }).fill('Ice the ankle');
  await doctor.press('Send to the player');
  await expect(page.getByText('Plan sent.')).toBeVisible();

  await haya.openNotification(/recovery plan/i);
  await haya.at(/\/recovery$/);
  await haya.see('You stretched your ankle.');
  await haya.tap(/read and understood/);
  await haya.see(/^Confirmed/);
  await page.reload();
  await expect(page.getByText('Read and confirmed')).toBeVisible();

  await coach.tap(/^Haya/);
  await coach.see('Medical hold');
  await expect(coach.page.getByText(/sprain|Ice the ankle/)).toHaveCount(0);
  await expect(coach.page.getByRole('button', { name: 'Report an injury' })).toHaveCount(0);

  await doctor.press('Clear to train');
  await page.getByRole('dialog').getByRole('button', { name: 'Clear to train' }).click();
  await expect(page.getByRole('heading', { name: 'Closed case' })).toBeVisible();
  await coach.open('/coach/players');
  await coach.see(/Medical hold 1/);
  await coach.tap(/^Haya/);
  await coach.see('Cleared');
});

test('9. a trip is booked for two and shows as confirmed', async ({ haya }) => {
  await haya.open('/trips');
  await haya.tap(/Alexandria/);
  await haya.see('About this trip');
  await haya.tap(/Book this trip/);
  await haya.see('Who is joining?');
  await haya.tap(/Confirm booking/);
  await haya.pay();
  await haya.see('You’re all set');
  await haya.tap(/View all trips/);
  await haya.see('You’re going');
  await haya.openNotification(/trip|Alexandria/i);
  await haya.at(/\/trips\//);
});

test('10. each action left its notification, and reading them clears the count', async ({
  haya,
}) => {
  await haya.open('/notifications');
  for (const title of [/Booking confirmed/, /renewed/i, /trip/i, /recovery/i, /result|won/i]) {
    await expect(
      haya.page.getByRole('button', { name: title }).filter({ visible: true }).first(),
    ).toBeVisible();
  }
  await haya.tap('Mark all read');
  await haya.see('0 unread');
});
