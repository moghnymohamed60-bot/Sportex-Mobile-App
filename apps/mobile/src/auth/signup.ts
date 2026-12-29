import type { MembershipInput, SignupMember } from '@sportex/shared';
import { create } from 'zustand';

interface SignupState {
  membership?: MembershipInput;
  member?: SignupMember;
  /** Kept in memory only, until the code is confirmed. */
  account?: { email: string; password: string; signupId: string };
}

/** Carries the answers between the sign-up screens. */
export const useSignup = create<SignupState>(() => ({}));
export const clearSignup = () => useSignup.setState({}, true);
