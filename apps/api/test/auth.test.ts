import type { INestApplication } from '@nestjs/common';
import { DiscoveryService, MetadataScanner, ModulesContainer } from '@nestjs/core';
import { loginResponseSchema, sessionUserSchema, tokensSchema } from '@sportex/shared';
import { hash } from 'argon2';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { seedDemo } from '../prisma/seed/seed.js';
import type { Email } from '../src/email/email.service.js';
import { createPrismaClient } from '../src/prisma/client.js';
import { startApp } from './test-app.js';

const prisma = createPrismaClient(process.env.TEST_DATABASE_URL as string);
const password = 'Test#1234';
let app: INestApplication;
let emails: Email[];
let passwordHash: string;

beforeAll(async () => {
  await seedDemo(prisma, password);
  passwordHash = await hash(password);
  ({ app, emails } = await startApp());
}, 60_000);
afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

/** Each test gets its own user and its own address, so locks and rate limits do not mix. */
async function newUser(data: object = {}) {
  const club = await prisma.club.findUniqueOrThrow({ where: { slug: 'gezira' } });
  return prisma.user.create({
    data: {
      clubId: club.id,
      email: `${randomUUID()}@example.com`,
      role: 'MEMBER',
      status: 'ACTIVE',
      passwordHash,
      ...data,
    },
  });
}
let lastIp = 0;
function caller() {
  const ip = `10.0.0.${++lastIp}`;
  return (path: string, body: object) =>
    request(app.getHttpServer()).post(`/api/v1/auth/${path}`).set('X-Forwarded-For', ip).send(body);
}
const me = (accessToken: string) =>
  request(app.getHttpServer()).get('/api/v1/auth/me').auth(accessToken, { type: 'bearer' });

it('logs in with one form and reports the role from the account', async () => {
  const post = caller();
  const coach = await post('login', { email: ' Ahmed.Samir@coach.gezira.club ', password });
  expect(coach.status).toBe(200);
  expect(loginResponseSchema.parse(coach.body).user).toMatchObject({
    role: 'COACH',
    fullName: 'Ahmed Samir',
    staffNo: 'STF-001',
    teamName: 'Basketball U16',
    memberType: null,
  });
  expect(JSON.stringify(coach.body)).not.toContain('argon2');

  const member = await post('login', { email: 'haya.tanany@example.com', password });
  expect(member.body.user).toMatchObject({ role: 'MEMBER', memberType: 'AFFILIATE' });
  const { body } = await me(member.body.accessToken).expect(200);
  expect(sessionUserSchema.parse(body)).toEqual(member.body.user);
});

it('gives the same answer for a wrong password, an unknown email and an account that is not active', async () => {
  const post = caller();
  const user = await newUser();
  const pending = await newUser({ status: 'PENDING' });
  const deleted = await newUser({ deletedAt: new Date() });
  const answers = [
    await post('login', { email: user.email, password: 'wrong' }),
    await post('login', { email: 'nobody@example.com', password }),
    await post('login', { email: pending.email, password }),
    await post('login', { email: deleted.email, password }),
  ];
  for (const { status, body } of answers) {
    expect(status).toBe(401);
    expect(body).toEqual(answers[0]?.body);
  }
  expect(answers[0]?.body.code).toBe('AUTH_INVALID');
});

it('locks the account after five wrong passwords, also when they arrive together', async () => {
  const post = caller();
  const user = await newUser();
  const tries = await Promise.all(
    Array.from({ length: 8 }, () => post('login', { email: user.email, password: 'wrong' })),
  );
  expect(tries.filter(({ body }) => body.code === 'AUTH_INVALID')).toHaveLength(5);
  const locked = await post('login', { email: user.email, password });
  expect(locked.body.code).toBe('ACCOUNT_LOCKED');

  await prisma.user.update({ where: { id: user.id }, data: { lockedUntil: new Date(0) } });
  await post('login', { email: user.email, password }).expect(200);
});

it('limits how often one address can try to log in', async () => {
  const post = caller();
  const codes = [];
  for (let i = 0; i < 11; i++) {
    codes.push((await post('login', { email: 'nobody@example.com', password })).body.code);
  }
  expect(codes[9]).toBe('AUTH_INVALID');
  expect(codes[10]).toBe('RATE_LIMITED');
});

it('rotates refresh tokens and ends the session when an old one is used again', async () => {
  const post = caller();
  const { email } = await newUser();
  const first = (await post('login', { email, password })).body;
  const second = tokensSchema.parse(
    (await post('refresh', { refreshToken: first.refreshToken }).expect(200)).body,
  );
  await me(second.accessToken).expect(200);
  await post('refresh', { refreshToken: first.refreshToken }).expect(401);
  await post('refresh', { refreshToken: second.refreshToken }).expect(401);
});

it('ends only this session on log out', async () => {
  const post = caller();
  const { email } = await newUser();
  const phone = (await post('login', { email, password })).body;
  const tablet = (await post('login', { email, password })).body;
  await post('logout', { refreshToken: phone.refreshToken }).expect(204);
  await post('refresh', { refreshToken: phone.refreshToken }).expect(401);
  await post('refresh', { refreshToken: tablet.refreshToken }).expect(200);
});

it('stops working at once when the account is removed', async () => {
  const user = await newUser();
  const { body } = await caller()('login', { email: user.email, password });
  await prisma.user.update({ where: { id: user.id }, data: { deletedAt: new Date() } });
  await me(body.accessToken).expect(401);
  await caller()('refresh', { refreshToken: body.refreshToken }).expect(401);
});

it('rejects a missing, made-up or differently signed token', async () => {
  await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
  await me('nonsense').expect(401);
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const { id } = await newUser();
  await me(`${part({ alg: 'none', typ: 'JWT' })}.${part({ sub: id })}.`).expect(401);
});

it('resets the password once with the emailed link and ends open sessions', async () => {
  const post = caller();
  const { email } = await newUser();
  const session = (await post('login', { email, password })).body;
  await post('forgot-password', { email }).expect(202);
  const mail = await vi.waitFor(() => {
    const found = emails.find((item) => item.to === email);
    expect(found).toBeDefined();
    return found as Email;
  });
  const token = mail.text.match(/https:\/\/app\.test\/reset-password\?token=(\S+)/)?.[1];

  const weak = await post('reset-password', { token, password: 'password' }).expect(400);
  expect(weak.body.fields.password).toBeDefined();
  await post('reset-password', { token, password: 'New#Pass1' }).expect(204);
  await post('reset-password', { token, password: 'Other#Pass1' }).expect(404);
  await post('refresh', { refreshToken: session.refreshToken }).expect(401);
  await post('login', { email, password }).expect(401);
  await post('login', { email, password: 'New#Pass1' }).expect(200);
});

it('sends staff of the web console a link to the console', async () => {
  const email = 'nour.hassan@doctor.gezira.club';
  await caller()('forgot-password', { email }).expect(202);
  await vi.waitFor(() =>
    expect(emails.find((item) => item.to === email)?.text).toContain(
      'https://console.test/reset-password?token=',
    ),
  );
});

it('answers a reset request the same way for an unknown email and sends nothing', async () => {
  const before = emails.length;
  const { body } = await caller()('forgot-password', { email: 'nobody@example.com' }).expect(202);
  expect(body).toEqual({});
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(emails).toHaveLength(before);
});

it('refuses an expired reset link', async () => {
  const user = await newUser();
  const { createHash } = await import('node:crypto');
  await prisma.passwordReset.create({
    data: {
      userId: user.id,
      tokenHash: createHash('sha256').update('expired').digest('hex'),
      expiresAt: new Date(0),
    },
  });
  await caller()('reset-password', { token: 'expired', password: 'New#Pass1' }).expect(404);
});

it('declares who may use every route', () => {
  const access = /ACCESS/;
  const declared = (target: object) =>
    Reflect.getMetadataKeys(target).some((key) => access.test(String(key)));
  const discovery = new DiscoveryService(app.get(ModulesContainer));
  const open: string[] = [];
  let checked = 0;
  for (const { instance, metatype } of discovery.getControllers()) {
    for (const name of new MetadataScanner().getAllMethodNames(Object.getPrototypeOf(instance))) {
      const handler = instance[name];
      if (!Reflect.hasMetadata('path', handler)) continue;
      checked++;
      if (!declared(handler) && !declared(metatype!)) {
        open.push(`${metatype?.name}.${name}`);
      }
    }
  }
  expect(checked).toBeGreaterThan(5);
  expect(open).toEqual([]);
});

it('asks for an emailed code when two-step verification is on', async () => {
  const post = caller();
  const user = await newUser({ twoStep: true });
  const { email } = user;
  const first = await post('login', { email, password });
  expect(first.status).toBe(200);
  expect(first.body).toEqual({ loginId: expect.any(String), email });
  const code = emails.findLast((sent) => sent.to === email)?.subject.slice(0, 6) as string;
  const { loginId } = first.body;
  const wrong = code === '000000' ? '000001' : '000000';
  expect((await post('login/code', { loginId, code: wrong })).body.code).toBe('CODE_INVALID');
  const done = await post('login/code', { loginId, code });
  expect(loginResponseSchema.parse(done.body).user.id).toBe(user.id);
  expect((await post('login/code', { loginId, code })).status).toBe(410);
});

it('changes the password, ends other logins and keeps this one', async () => {
  const post = caller();
  const { email } = await newUser();
  const here = (await post('login', { email, password })).body;
  const there = (await post('login', { email, password })).body;
  const change = (currentPassword: string, next: string) =>
    post('change-password', { currentPassword, password: next }).auth(here.accessToken, {
      type: 'bearer',
    });
  expect((await change('Wrong#123', 'New#12345')).body.code).toBe('PASSWORD_WRONG');
  expect((await change(password, 'weak')).status).toBe(400);
  const changed = await change(password, 'New#12345');
  expect(changed.status).toBe(200);
  const { refreshToken } = tokensSchema.parse(changed.body);
  expect((await post('refresh', { refreshToken })).status).toBe(200);
  expect((await post('refresh', { refreshToken: there.refreshToken })).status).toBe(401);
  expect((await post('login', { email, password })).status).toBe(401);
  expect((await post('login', { email, password: 'New#12345' })).status).toBe(200);
});
