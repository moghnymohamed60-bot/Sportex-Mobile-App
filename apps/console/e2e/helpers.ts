import AxeBuilder from '@axe-core/playwright';
import { createApiClient, type ApiClient, type Tokens } from '@sportex/shared';
import { test as base, expect, type Browser, type Page } from '@playwright/test';

export const password = process.env.SEED_PASSWORD ?? 'Sportex#2026';
export const staff = {
  doctor: 'nour.hassan@doctor.gezira.club',
  admin: 'admin@gezira.club',
  gate: 'gate@gezira.club',
};
const people = {
  coach: 'ahmed.samir@coach.gezira.club',
  haya: 'haya.tanany@example.com',
  omar: 'omar.khalil@example.com',
};
type Person = keyof typeof people;

let address = 0;
const clients = new Map<Person, Promise<ApiClient>>();
/** Does what the mobile app would do, so that the console has something to answer. */
export function app(person: Person): Promise<ApiClient> {
  const known = clients.get(person);
  if (known) return known;
  const client = (async () => {
    let tokens: Tokens | null = null;
    const ip = `10.9.0.${++address}`;
    const api = createApiClient({
      baseUrl: `${process.env.API_URL ?? 'http://localhost:3000'}/api/v1`,
      tokens: { get: () => tokens, set: (next) => void (tokens = next) },
      fetch: (url, init) => {
        const headers = new Headers(init?.headers);
        headers.set('x-forwarded-for', ip);
        return fetch(url, { ...init, headers });
      },
    });
    const result = await api.auth.login({ email: people[person], password });
    if (!('accessToken' in result)) throw new Error('This account wants a code.');
    tokens = result;
    return api;
  })();
  clients.set(person, client);
  return client;
}

export async function logIn(page: Page, email: string, secret = password) {
  await page.getByLabel('Work email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(secret);
  await page.getByRole('button', { name: 'Log in' }).click();
}

type Role = 'doctor' | 'admin';
/** A page for each role. It logs in once and stays, because logins are limited. */
export const test = base.extend<object, Record<Role, Page>>({
  doctor: [async ({ browser }, use) => use(await loggedIn(browser, 'doctor')), { scope: 'worker' }],
  admin: [async ({ browser }, use) => use(await loggedIn(browser, 'admin')), { scope: 'worker' }],
});
async function loggedIn(browser: Browser, role: Role) {
  const { baseURL, viewport, locale, timezoneId } = base.info().project.use;
  const context = await browser.newContext({ baseURL, viewport, locale, timezoneId });
  const page = await context.newPage();
  await page.goto('/login');
  await logIn(page, staff[role]);
  await page.waitForURL(`**/${role}`);
  return page;
}

/** Automatic accessibility rules, and controls that are big enough to press. */
export async function expectAccessible(page: Page) {
  await expect(page.locator('h1').first()).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.flatMap(({ id, nodes }) =>
      nodes.map((node) => `${id}: ${node.html.slice(0, 160)} ${node.failureSummary ?? ''}`),
    ),
  ).toEqual([]);
  const small = await page
    .locator('main')
    .locator('button, .button, select, input:not([type=checkbox]), textarea')
    .evaluateAll((controls) =>
      controls
        .map((control) => ({ box: control.getBoundingClientRect(), html: control.outerHTML }))
        .filter(({ box }) => box.width > 0 && (box.height < 43.5 || box.width < 43.5))
        .map(({ html }) => html.slice(0, 120)),
    );
  expect(small).toEqual([]);
}
export { expect };
