import AxeBuilder from '@axe-core/playwright';
import { expect, password, type Phone, test } from './people';

type Rows<Key extends string> = Record<Key, { id: string }[]>;

/** Screens with nothing to load. They work without a connection. */
const fixed = ['/privacy', '/about', '/help', '/change-password', '/family/add'];
async function memberScreens(phone: Phone) {
  const [{ courts }, { items: news }, { sports }, { items: trips }, { people }, { items: visits }] =
    await Promise.all([
      phone.read<Rows<'courts'>>('/courts'),
      phone.read<Rows<'items'>>('/announcements'),
      phone.read<Rows<'sports'>>('/sports'),
      phone.read<Rows<'items'>>('/trips'),
      phone.read<Rows<'people'>>('/family'),
      phone.read<Rows<'items'>>('/visitors'),
    ]);
  const sport = sports[0]!.id;
  const { teams } = await phone.read<Rows<'teams'>>(`/sports/${sport}/teams`);
  return [
    '/home',
    '/services',
    '/payments',
    '/profile',
    '/notifications',
    '/schedule',
    '/dashboard',
    '/standings',
    '/recovery',
    '/settings',
    '/contact',
    '/news',
    `/news/${news[0]!.id}`,
    '/book',
    `/book/${courts[0]!.id}`,
    '/register',
    `/register/${sport}`,
    `/register/${sport}/${teams[0]!.id}`,
    '/membership',
    '/membership/renew',
    '/membership/switch',
    '/family',
    `/family/${people[0]!.id}`,
    '/visitors',
    ...visits.slice(0, 1).map(({ id }) => `/visitors/${id}`),
    '/trips',
    `/trips/${trips[0]!.id}`,
    `/trips/${trips[0]!.id}/book`,
  ];
}
async function coachScreens(phone: Phone) {
  const [{ players }, results] = await Promise.all([
    phone.read<Rows<'players'>>('/coach/players'),
    phone.read<unknown>('/coach/results'),
  ]);
  const match = /"(?:matchId|id)":"([0-9a-f-]{36})"/.exec(JSON.stringify(results))![1];
  return [
    '/coach',
    '/coach/plan',
    '/coach/players',
    '/coach/results',
    '/coach/add-session',
    '/coach/attendance',
    `/coach/matches/${match}`,
    `/coach/players/${players[0]!.id}`,
    `/coach/players/${players[0]!.id}/injury`,
  ];
}

/** Automatic accessibility rules, and controls that are big enough to press. */
async function problems({ page }: Phone, path: string): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    // The page around the app has no landmarks or headings of its own. Phones don't use them.
    .disableRules([
      'region',
      'landmark-one-main',
      'page-has-heading-one',
      'heading-order',
      // A row is read as one sentence, with more in it than the text on the screen.
      'label-content-name-mismatch',
    ])
    .analyze();
  const small = await page
    .locator(
      '[role=button], [role=tab], [role=switch], [role=radio], [role=checkbox], [role=link], a, input, textarea',
    )
    .filter({ visible: true })
    .evaluateAll((all) =>
      all.flatMap((one) => {
        const { width, height } = one.getBoundingClientRect();
        const name = one.getAttribute('aria-label') ?? one.textContent;
        return width >= 43.5 && height >= 43.5 ? [] : [`${name} is ${width} by ${height}`];
      }),
    );
  return [
    ...violations.flatMap(({ id, nodes }) =>
      nodes.map((node) => `${id}: ${node.html.slice(0, 200)} ${node.failureSummary ?? ''}`),
    ),
    ...small,
  ].map((text) => `${path} ${text}`);
}
const waiting = (phone: Phone) => phone.page.getByLabel('Loading').filter({ visible: true });
const retry = (phone: Phone) => phone.page.getByRole('button', { name: 'Try again' });

async function accessible(phone: Phone, paths: string[]) {
  const found: string[] = [];
  for (const path of paths) {
    await phone.open(path);
    await expect(phone.page.getByRole('heading').filter({ visible: true }).first()).toBeVisible();
    await expect(waiting(phone)).toHaveCount(0);
    found.push(...(await problems(phone, path)));
  }
  expect(found).toEqual([]);
}

/** Without a connection a screen says so, and the same screen loads once there is one. */
async function comesBack(phone: Phone, paths: string[]) {
  const stuck: string[] = [];
  const cut = /\/api\/v1\/(?!auth\/)/;
  for (const path of paths) {
    await phone.page.route(cut, (route) => route.abort());
    await phone.open(path);
    const offline = await expect(retry(phone).filter({ visible: true }).first())
      .toBeVisible()
      .then(
        () => true,
        () => false,
      );
    await phone.page.unroute(cut);
    if (!offline) stuck.push(`${path} does not offer to try again`);
    else {
      await retry(phone).filter({ visible: true }).first().click();
      await expect(retry(phone).filter({ visible: true }), path).toHaveCount(0);
    }
  }
  expect(stuck).toEqual([]);
}

test('the screens before the login are accessible', async ({ visitor }) => {
  await accessible(visitor, ['/login', '/forgot-password', '/signup', '/reset-password?token=x']);
});
test('every member screen is accessible', async ({ haya }) => {
  test.setTimeout(240_000);
  await accessible(haya, [...(await memberScreens(haya)), ...fixed]);
});
test('every coach screen is accessible', async ({ coach }) => {
  await accessible(coach, await coachScreens(coach));
});
test('every member screen survives a lost connection', async ({ haya }) => {
  test.setTimeout(400_000);
  await comesBack(haya, await memberScreens(haya));
});
test('every coach screen survives a lost connection', async ({ coach }) => {
  test.setTimeout(240_000);
  await comesBack(coach, await coachScreens(coach));
});

test('a member downloads a copy of their data', async ({ haya }) => {
  await haya.open('/privacy');
  await haya.tap(/Download my data/);
  await haya.field(/Enter your password/).fill('wrong');
  await haya.tap('Make the copy');
  await haya.see('That password is not right.');
  // The print window of the browser saves the page as a PDF. Here its content is kept instead.
  const printed = haya.page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        new MutationObserver((changes) => {
          for (const node of changes.flatMap(({ addedNodes }) => [...addedNodes])) {
            if (node instanceof HTMLIFrameElement) resolve(node.srcdoc);
          }
        }).observe(document.body, { childList: true });
      }),
  );
  await haya.field(/Enter your password/).fill(password);
  await haya.tap('Make the copy');
  const copy = await printed;
  for (const text of ['Haya Tanany', '204518', 'Coach ratings', 'Salma Tanany']) {
    expect(copy).toContain(text);
  }
});
