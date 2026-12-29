import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError, loginSchema, type LoginInput, type SessionUser } from '@sportex/shared';
import {
  Button,
  Logo,
  Text,
  TextField,
  colors,
  gutter,
  radius,
  space,
  touchTarget,
} from '@sportex/ui';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePendingLogin } from '../src/auth/pending-login';
import { api, useSession } from '../src/auth/session';
import { errorMessage } from '../src/lib/error-message';

/** How long the recognised account type stays on screen before the app opens. */
const RECOGNISED_MS = 900;

function useAccountType(user: SessionUser | undefined) {
  const { t } = useTranslation();
  if (!user) return null;
  if (user.role === 'MEMBER')
    return t('login.memberType', { type: t(`memberType.${user.memberType}`) });
  const type = [t(`roles.${user.role}`), user.teamName].filter(Boolean).join(', ');
  return t('login.accountType', { type });
}

export default function Login() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const signIn = useSession((state) => state.signIn);
  const [staff, setStaff] = useState(false);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const login = useMutation({
    mutationFn: api.auth.login,
    onSuccess: (result, input) => {
      if ('user' in result) {
        setTimeout(() => void signIn(result), RECOGNISED_MS);
        return;
      }
      usePendingLogin.setState({ pending: { ...input, loginId: result.loginId } });
      login.reset();
      router.push('/login-code');
    },
  });
  const recognised = login.data && 'user' in login.data ? login.data.user : undefined;
  const accountType = useAccountType(recognised);
  const refused =
    login.error instanceof ApiError &&
    ['AUTH_INVALID', 'ACCOUNT_LOCKED'].includes(login.error.code);
  const submit = () => void form.handleSubmit((values) => login.mutate(values))();
  const clearError = () => {
    if (login.isError) login.reset();
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.navy }}
      contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <StatusBar style="light" />
      <View style={styles.hero}>
        <Logo on="dark" height={37.5} />
        <Text color="mist" style={{ textAlign: 'center' }}>
          {t('login.pitch')}
        </Text>
      </View>
      <View style={styles.sheet}>
        <Text variant="title" accessibilityRole="header">
          {t('login.title')}
        </Text>
        <Text color="steel" style={styles.subtitle}>
          {t('login.subtitle')}
        </Text>
        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <TextField
              ref={emailRef}
              label={t('fields.email')}
              placeholder={t(staff ? 'login.staffEmail' : 'login.email')}
              value={field.value}
              onChangeText={(value) => {
                clearError();
                field.onChange(value);
              }}
              onBlur={field.onBlur}
              error={fieldState.error && t('fields.emailInvalid')}
              invalid={refused}
              inputMode="email"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
          )}
        />
        <View style={{ height: space.lg }} />
        <Controller
          control={form.control}
          name="password"
          render={({ field, fieldState }) => (
            <TextField
              ref={passwordRef}
              label={t('fields.password')}
              placeholder={t('login.password')}
              value={field.value}
              onChangeText={(value) => {
                clearError();
                field.onChange(value);
              }}
              onBlur={field.onBlur}
              error={fieldState.error && t('fields.passwordRequired')}
              invalid={refused}
              reveal={{ show: t('common.showPassword'), hide: t('common.hidePassword') }}
              autoCapitalize="none"
              autoComplete="current-password"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={submit}
            />
          )}
        />
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/forgot-password')}
          style={styles.forgot}
        >
          <Text variant="row" color="ink">
            {t('login.forgot')}
          </Text>
        </Pressable>
        <View style={styles.note} accessibilityLiveRegion="polite">
          {login.isError ? (
            <Text variant="label" color="red" accessibilityRole="alert">
              {errorMessage(login.error, t)}
            </Text>
          ) : accountType ? (
            <View style={styles.recognised}>
              <Text variant="label" color="limeDark">
                {accountType}
              </Text>
            </View>
          ) : (
            <Text variant="caption" color="steel">
              {t('login.recognise')}
            </Text>
          )}
        </View>
        <Button
          title={t('login.submit')}
          onPress={submit}
          loading={login.isPending}
          disabled={login.isSuccess}
        />
        <View style={styles.links}>
          <Button title={t('login.signUp')} variant="link" onPress={() => router.push('/signup')} />
          {staff ? null : (
            <Button
              title={t('login.staff')}
              variant="link"
              onPress={() => {
                setStaff(true);
                form.reset();
                login.reset();
                emailRef.current?.focus();
              }}
            />
          )}
        </View>
        <Text variant="caption" color="steel" style={{ textAlign: 'center' }}>
          {t('login.copyright')}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: {
    minHeight: 220,
    justifyContent: 'center',
    paddingVertical: space.xxxl,
    paddingHorizontal: gutter,
    alignItems: 'center',
    gap: space.xl,
  },
  sheet: {
    flexGrow: 1,
    paddingTop: space.xxl,
    paddingHorizontal: gutter,
    paddingBottom: space.xxxl,
    borderTopStartRadius: radius.sheet,
    borderTopEndRadius: radius.sheet,
    backgroundColor: colors.white,
  },
  subtitle: { marginBottom: space.xl },
  forgot: { alignSelf: 'flex-start', minHeight: touchTarget, justifyContent: 'center' },
  note: { minHeight: 32, marginBottom: space.md, justifyContent: 'center' },
  recognised: {
    minHeight: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.limeTint,
  },
  links: { flexGrow: 1, minHeight: 120, paddingTop: space.sm, gap: space.xs },
});
