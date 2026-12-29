import { createHmac, randomInt } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  ageOn,
  todayIn,
  type CompleteSignupInput,
  type MembershipInput,
  type SignupMember,
  type StartSignupInput,
} from '@sportex/shared';
import { hash } from 'argon2';
import { ApiException } from '../common/api-exception.js';
import type { Config } from '../config.js';
import { EmailService } from '../email/email.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CONFIG } from '../tokens.js';

const MINUTE = 60_000;
const CODE_TTL = 10 * MINUTE;
const MAX_ATTEMPTS = 5;
const MAX_CODES_PER_HOUR = 5;
const ADULT = 18;

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/** Runs before login, so there is no signed-in club. Every query names the club itself. */
@Injectable()
export class SignupService {
  private readonly db;

  constructor(
    @Inject(PrismaService) prisma: PrismaService,
    @Inject(EmailService) private readonly email: EmailService,
    @Inject(CONFIG) private readonly config: Config,
  ) {
    this.db = prisma.unscoped;
  }

  clubs() {
    return this.db.club.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  async verify(input: MembershipInput): Promise<SignupMember> {
    const { member, age } = await this.findMember(input);
    return {
      fullName: member.fullName,
      membershipNo: member.membershipNo,
      birthDate: isoDay(member.birthDate),
      age,
      type: member.type,
    };
  }

  /**
   * Emails a code. The address must be the one in the club record. Otherwise anyone who knows
   * a member's number and birth date could open the account with their own email.
   */
  async start({ email, ...membership }: StartSignupInput) {
    const { member } = await this.findMember(membership);
    if (member.email?.trim().toLowerCase() !== email) {
      throw new ApiException(
        'EMAIL_NOT_ON_RECORD',
        'This is not the email your club has on file. Ask the club to update it.',
        { email: 'This is not the email your club has on file.' },
      );
    }
    if (member.userId || (await this.db.user.findUnique({ where: { email } }))) {
      throw this.emailTaken();
    }
    const now = Date.now();
    const recent = await this.db.otpCode.count({
      where: {
        memberId: member.id,
        purpose: 'SIGNUP',
        createdAt: { gt: new Date(now - 60 * MINUTE) },
      },
    });
    if (recent >= MAX_CODES_PER_HOUR) {
      throw new ApiException('RATE_LIMITED', 'Too many codes requested. Try again in an hour.');
    }

    const code = String(randomInt(1_000_000)).padStart(6, '0');
    // Only the newest code works.
    await this.db.otpCode.updateMany({
      where: { memberId: member.id, purpose: 'SIGNUP', consumedAt: null },
      data: { consumedAt: new Date(now) },
    });
    const otp = await this.db.otpCode.create({
      data: {
        clubId: member.clubId,
        memberId: member.id,
        purpose: 'SIGNUP',
        email,
        codeHash: this.hashCode(code),
        expiresAt: new Date(now + CODE_TTL),
      },
    });
    await this.email.send({
      to: email,
      subject: `${code} is your Sportex code`,
      text: [
        `Your Sportex sign-up code is ${code}. It expires in 10 minutes.`,
        'Do not share it with anyone. If you did not ask for this, ignore this email.',
      ].join('\n\n'),
    });
    return { signupId: otp.id };
  }

  async complete({ signupId, code, password }: CompleteSignupInput) {
    const now = new Date();
    const open = {
      id: signupId,
      purpose: 'SIGNUP',
      consumedAt: null,
      expiresAt: { gt: now },
    } as const;
    // The attempt is counted before the check, so parallel guesses cannot pass the limit.
    const { count } = await this.db.otpCode.updateMany({
      where: { ...open, attempts: { lt: MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    if (count === 0) throw this.expired();
    const matches = await this.db.otpCode.findFirst({
      where: { ...open, codeHash: this.hashCode(code) },
      include: { member: true },
    });
    if (!matches)
      throw new ApiException('CODE_INVALID', 'That code is not right. Check it and try again.');

    const { member, email } = matches;
    const passwordHash = await hash(password);
    try {
      await this.db.$transaction(async (tx) => {
        const used = await tx.otpCode.updateMany({ where: open, data: { consumedAt: now } });
        if (used.count === 0 || !member) throw this.expired();
        const user = await tx.user.create({
          data: { clubId: member.clubId, email, passwordHash, role: 'MEMBER', status: 'ACTIVE' },
        });
        // The record may have changed since the code was sent.
        const linked = await tx.member.updateMany({
          where: { id: member.id, clubId: member.clubId, userId: null, email, deletedAt: null },
          data: { userId: user.id },
        });
        if (linked.count === 0) throw this.emailTaken();
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') throw this.emailTaken();
      throw error;
    }
  }

  private async findMember({ clubId, membershipNo, birthDate }: MembershipInput) {
    const member = await this.db.member.findFirst({
      where: {
        clubId,
        membershipNo,
        birthDate: new Date(birthDate),
        deletedAt: null,
        club: { isActive: true },
      },
      include: { club: true },
    });
    if (!member) {
      throw new ApiException(
        'MEMBERSHIP_NOT_MATCHED',
        'Member ID and birth date do not match our records',
      );
    }
    const age = ageOn(todayIn(member.club.timezone), birthDate);
    if (age < ADULT && !member.guardianConsentAt) {
      throw new ApiException(
        'GUARDIAN_CONSENT_REQUIRED',
        'A parent or guardian needs to give consent at the club first.',
      );
    }
    return { member, age };
  }

  /** Keyed, because a plain hash of six digits is quick to reverse. */
  private hashCode(code: string) {
    return createHmac('sha256', this.config.JWT_SECRET).update(`signup:${code}`).digest('hex');
  }

  private emailTaken() {
    const message = 'Email is already registered. Log in or use another email.';
    return new ApiException('EMAIL_TAKEN', message, { email: message });
  }

  private expired() {
    return new ApiException('CODE_EXPIRED', 'This code no longer works. Request a new one.');
  }
}
