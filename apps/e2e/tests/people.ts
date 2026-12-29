import { test as base, expect, type Browser, type Locator, type Page } from '@playwright/test';

const app = process.env.APP_URL ?? 'http://localhost:8081';
const console_ = process.env.CONSOLE_URL ?? 'http://localhost:3001';
const api = process.env.API_URL ?? 'http://localhost:3000';
const mail = process.env.MAIL_URL ?? 'http://localhost:8025';
export const password = process.env.SEED_PASSWORD ?? 'Sportex#2026';

const members = {
  haya: 'haya.tanany@example.com',
  ahmed: 'ahmed.tanany@example.com',
  omar: 'omar.khalil@example.com',
  coach: 'ahmed.samir@coach.gezira.club',
};
const staff = {
  admin: 'admin@gezira.club',
  doctor: 'nour.hassan@doctor.gezira.club',
  gate: 'gate@gezira.club',
};

/** The app on a phone. The screens behind the current one stay in the page, so only what shows counts. */
export class Phone {
  private login = '';
  constructor(readonly page: Page) {
    page.on('request', (request) => {
      this.login = request.headers().authorization ?? this.login;
    });
  }
  /** Reads from the API with the login of this phone, to find the ids that screens are opened with. */
  async read<T>(path: string): Promise<T> {
    await expect.poll(() => this.login).not.toBe('');
    const response = await fetch(`${api}/api/v1${path}`, {
      headers: { authorization: this.login },
    });
    expect(response.status, path).toBe(200);
    return (await response.json()) as T;
  }
  readonly shown = (locator: Locator) => locator.filter({ visible: true }).last();
  readonly button = (name: string | RegExp) => this.role('button', name);
  readonly role = (
    role: 'button' | 'radio' | 'checkbox' | 'tab' | 'switch',
    name: string | RegExp,
  ) => this.shown(this.page.getByRole(role, { name, exact: typeof name === 'string' }));
  readonly field = (label: string | RegExp) =>
    this.shown(this.page.getByLabel(label, { exact: typeof label === 'string' }));
  readonly tap = (name: string | RegExp) => this.button(name).click();
  readonly pick = (name: string | RegExp) => this.role('radio', name).click();
  readonly see = (text: string | RegExp) =>
    expect(this.shown(this.page.getByText(text))).toBeVisible();
  readonly open = (path: string) => this.page.goto(`${app}${path}`);
  readonly at = (path: RegExp) => this.page.waitForURL((url) => path.test(url.pathname));

  async logIn(email: string, home: RegExp) {
    await this.open('/login');
    await this.field('Email').fill(email);
    await this.field('Password').fill(password);
    await this.tap('Log in');
    await this.at(home);
  }

  async birthDate(day: number, month: number, year: number) {
    await this.tap(/date of birth/i);
    await this.field('Day').fill(String(day));
    await this.field('Month').fill(String(month));
    await this.field('Year').fill(String(year));
    await this.tap('Done');
  }

  /** The demo payment page. It approves the card that is filled in. */
  async pay() {
    await this.at(/\/payments\/demo\//);
    await this.page.getByRole('button', { name: /^Pay EGP/ }).click();
  }

  /** The newest notification with this title, opened. */
  async openNotification(title: string | RegExp) {
    await this.open('/notifications');
    await this.page.getByRole('button', { name: title }).filter({ visible: true }).first().click();
  }
}

/** A page of the staff console. */
export class Desk {
  constructor(readonly page: Page) {}
  readonly open = (path: string) => this.page.goto(`${console_}${path}`);
  readonly row = (text: string | RegExp) => this.page.getByRole('row', { name: text }).first();
  readonly press = (name: string | RegExp) =>
    this.page.getByRole('button', { name }).first().click();
  readonly toast = (text: string | RegExp) =>
    expect(this.page.locator('.toast').getByText(text)).toBeVisible();
}

let address = 0;
/** Everyone comes from an address of their own, as they would in the club. Logins are limited per address. */
const visit = async (browser: Browser, phone: boolean) => {
  const context = await browser.newContext({
    viewport: phone ? { width: 402, height: 874 } : { width: 1440, height: 900 },
    extraHTTPHeaders: { 'x-forwarded-for': `10.8.0.${++address}` },
  });
  return context.newPage();
};

type Member = keyof typeof members;
type Staff = keyof typeof staff;
type People = Record<Member, Phone> & Record<Staff, Desk> & { visitor: Phone };

const phone =
  (name: Member) =>
  async ({ browser }: { browser: Browser }, use: (phone: Phone) => Promise<void>) => {
    const person = new Phone(await visit(browser, true));
    await person.logIn(members[name], name === 'coach' ? /\/coach$/ : /\/home$/);
    await use(person);
  };
const desk =
  (name: Staff) =>
  async ({ browser }: { browser: Browser }, use: (desk: Desk) => Promise<void>) => {
    const person = new Desk(await visit(browser, false));
    await person.open('/login');
    await person.page.getByLabel('Work email').fill(staff[name]);
    await person.page.getByLabel('Password', { exact: true }).fill(password);
    await person.press('Log in');
    await person.page.waitForURL(`**/${name}`);
    await use(person);
  };

/** Each person logs in once and stays, because logins are limited. */
export const test = base.extend<object, People>({
  haya: [phone('haya'), { scope: 'worker' }],
  ahmed: [phone('ahmed'), { scope: 'worker' }],
  omar: [phone('omar'), { scope: 'worker' }],
  coach: [phone('coach'), { scope: 'worker' }],
  admin: [desk('admin'), { scope: 'worker' }],
  doctor: [desk('doctor'), { scope: 'worker' }],
  gate: [desk('gate'), { scope: 'worker' }],
  visitor: [
    async ({ browser }, use) => use(new Phone(await visit(browser, true))),
    { scope: 'worker' },
  ],
});
export { expect };

/** The six digits in the subject of the newest email to someone. */
export async function mailedCode(to: string): Promise<string> {
  let code = '';
  await expect(async () => {
    const found = await fetch(`${mail}/api/v1/search?query=to:${to}`);
    const { messages } = (await found.json()) as { messages: { Subject: string }[] };
    code = /^\d{6}/.exec(messages[0]?.Subject ?? '')?.[0] ?? '';
    expect(code).toHaveLength(6);
  }).toPass();
  return code;
}
