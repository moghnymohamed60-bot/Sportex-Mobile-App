import { zodResolver } from '@hookform/resolvers/zod';
import { membershipSchema, type MembershipInput } from '@sportex/shared';
import {
  Button,
  LoadingState,
  MessageState,
  Text,
  TextField,
  colors,
  fonts,
  radius,
} from '@sportex/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AccessPage } from '../../src/auth/AccessCard';
import { BirthDateField } from '../../src/auth/BirthDateField';
import { ClubField } from '../../src/auth/ClubField';
import { api } from '../../src/auth/session';
import { useSignup } from '../../src/auth/signup';
import { errorMessage } from '../../src/lib/error-message';

export default function SignupVerify() {
  const { t } = useTranslation();
  const clubs = useQuery({ queryKey: ['signup', 'clubs'], queryFn: api.signup.clubs });
  const only = clubs.data?.length === 1 ? clubs.data[0]?.id : undefined;
  const form = useForm<MembershipInput>({
    resolver: zodResolver(membershipSchema),
    defaultValues: { clubId: '', membershipNo: '', birthDate: '' },
    // Most installs have one club, so there is nothing to ask.
    values: only ? { clubId: only, membershipNo: '', birthDate: '' } : undefined,
    resetOptions: { keepDirtyValues: true },
  });
  const verify = useMutation({
    mutationFn: api.signup.verify,
    onSuccess: (member, membership) => {
      useSignup.setState({ membership, member });
      router.push('/signup/details');
    },
  });
  const submit = () => void form.handleSubmit((values) => verify.mutate(values))();
  const edit = (change: (value: string) => void) => (value: string) => {
    if (verify.isError) verify.reset();
    change(value);
  };

  return (
    <AccessPage>
      <View style={styles.page}>
        <Text variant="title" accessibilityRole="header" style={styles.center}>
          {t('signup.title')}
        </Text>
        <Text color="steel" style={styles.center}>
          {t('signup.step1')}
        </Text>
        {clubs.isPending ? (
          <LoadingState label={t('common.loading')} />
        ) : clubs.isError ? (
          <MessageState
            title={t('states.error.title')}
            message={errorMessage(clubs.error, t)}
            action={{ label: t('common.retry'), onPress: () => void clubs.refetch() }}
          />
        ) : (
          <>
            {only ? null : (
              <Controller
                control={form.control}
                name="clubId"
                render={({ field, fieldState }) => (
                  <ClubField
                    clubs={clubs.data}
                    value={field.value}
                    onChange={edit(field.onChange)}
                    error={fieldState.error && t('signup.clubRequired')}
                  />
                )}
              />
            )}
            <Controller
              control={form.control}
              name="membershipNo"
              render={({ field, fieldState }) => (
                <TextField
                  roomy
                  label={t('fields.memberId')}
                  placeholder={t('signup.memberIdPlaceholder')}
                  value={field.value}
                  onChangeText={edit(field.onChange)}
                  onBlur={field.onBlur}
                  error={fieldState.error && t('signup.memberIdRequired')}
                  maxLength={20}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              )}
            />
            <Controller
              control={form.control}
              name="birthDate"
              render={({ field, fieldState }) => (
                <BirthDateField
                  value={field.value}
                  onChange={edit(field.onChange)}
                  error={fieldState.error && t('signup.dateRequired')}
                />
              )}
            />
            {verify.isError ? (
              <View style={styles.notMatched}>
                <Text
                  variant="caption"
                  color="red"
                  accessibilityRole="alert"
                  style={[styles.center, { fontFamily: fonts.semiBold }]}
                >
                  {errorMessage(verify.error, t)}
                </Text>
              </View>
            ) : null}
            <Button title={t('signup.verify')} onPress={submit} loading={verify.isPending} />
            <Button
              title={t('signup.haveAccount')}
              variant="link"
              size="link"
              onPress={() => router.dismissTo('/login')}
            />
          </>
        )}
      </View>
    </AccessPage>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 30, gap: 10 },
  center: { textAlign: 'center' },
  notMatched: {
    minHeight: 46,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.red,
    borderRadius: radius.md,
    backgroundColor: colors.redTint,
  },
});
