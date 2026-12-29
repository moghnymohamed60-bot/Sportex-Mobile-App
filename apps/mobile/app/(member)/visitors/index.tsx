import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError, addDays, createVisitorSchema, type VisitorList } from '@sportex/shared';
import {
  ActionBar,
  Button,
  Card,
  IconTile,
  ListPanel,
  ListRow,
  Text,
  TextField,
  colors,
  space,
  radius,
} from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { z } from 'zod';
import { BirthDateField } from '../../../src/auth/BirthDateField';
import { api } from '../../../src/auth/session';
import { useClubTime } from '../../../src/lib/club-time';
import { errorMessage } from '../../../src/lib/error-message';
import { confirmed } from '../../../src/lib/feedback';
import { queries } from '../../../src/lib/queries';
import { dots } from '../../../src/lib/text';
import { useLongDay } from '../../../src/member/visits';
import { QueryView, Screen } from '../../../src/ui/Screen';
import { Section, TextLink } from '../../../src/ui/Section';

interface Details {
  name: string;
  nameAr: string;
  birthDate: string;
  phone: string;
}

export default function InviteRoute() {
  // The visitor of an earlier request, when only the day has to change.
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { t } = useTranslation();
  const list = useQuery({ ...queries.visitors, staleTime: 0 });
  const earlier = useQuery({ ...queries.visitor(from ?? ''), enabled: !!from });
  if (list.data && (!from || !earlier.isPending)) {
    const { name = '', nameAr = '', birthDate = '', phone = '' } = earlier.data ?? {};
    const start = { name, nameAr: nameAr ?? '', birthDate, phone: phone ?? '' };
    return <Invite data={list.data} start={start} onRefresh={list.refetch} />;
  }
  return (
    <Screen title={t('invite.title')}>
      <QueryView query={list}>{() => null}</QueryView>
    </Screen>
  );
}

function Invite(props: { data: VisitorList; start: Details; onRefresh: () => Promise<unknown> }) {
  const { data, start, onRefresh } = props;
  const { t } = useTranslation();
  const longDay = useLongDay();
  const client = useQueryClient();
  const schema = useMemo(() => {
    const { name, nameAr, phone } = createVisitorSchema.shape;
    return z.object({
      name: z
        .string()
        .trim()
        .min(3, t('invite.nameRequired'))
        .refine((value) => name.safeParse(value).success, t('invite.nameLatin')),
      nameAr: z
        .string()
        .trim()
        .refine((value) => !value || nameAr.safeParse(value).success, t('invite.nameArabic')),
      birthDate: z.string().min(1, t('invite.dateRequired')),
      phone: z
        .string()
        .trim()
        .refine((value) => !value || phone.safeParse(value).success, t('invite.phoneInvalid')),
      visitDate: z.string().min(1),
    });
  }, [t]);
  const { control, handleSubmit, setValue } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { ...start, visitDate: '' },
    mode: 'onTouched',
  });
  const values = useWatch({ control });
  const send = useMutation({
    mutationFn: ({ nameAr, phone, ...rest }: z.infer<typeof schema>) =>
      api.visitors.create({ ...rest, ...(nameAr && { nameAr }), ...(phone && { phone }) }),
    onSuccess: async (visitor) => {
      confirmed(t('common.sent'));
      client.setQueryData(queries.visitor(visitor.id).queryKey, visitor);
      router.replace({ pathname: '/visitors/[id]', params: { id: visitor.id } });
      await client.invalidateQueries();
    },
  });

  const ready = !!values.name?.trim() && !!values.birthDate && !!values.visitDate;
  const submit = (
    <Button
      title={t('invite.send')}
      disabled={!ready}
      loading={send.isPending}
      onPress={() => void handleSubmit((form) => send.mutate(form))()}
    />
  );
  const conflict = send.error instanceof ApiError && send.error.code === 'CONFLICT';
  const { memberUntil } = data;
  return (
    <Screen
      title={t('invite.title')}
      onRefresh={onRefresh}
      footer={
        ready ? (
          <ActionBar>
            {send.error ? (
              <Text variant="caption" color="red" accessibilityRole="alert">
                {conflict ? t('invite.conflict') : errorMessage(send.error, t)}
              </Text>
            ) : null}
            {submit}
          </ActionBar>
        ) : undefined
      }
    >
      {!memberUntil || memberUntil < data.lastDay ? (
        <View style={styles.notice}>
          <Text variant="caption" color="amber" style={{ flex: 1 }}>
            {memberUntil ? t('invite.until', { date: longDay(memberUntil) }) : t('invite.inactive')}
          </Text>
          <TextLink label={t('invite.renew')} onPress={() => router.push('/membership/renew')} />
        </View>
      ) : null}
      <View style={{ gap: space.md }}>
        <Card style={{ gap: space.md }}>
          <Text variant="cardTitle" accessibilityRole="header">
            {t('invite.details')}
          </Text>
          <View style={styles.names}>
            <View style={{ flex: 1 }}>
              <Controller
                control={control}
                name="name"
                render={({ field, fieldState }) => (
                  <TextField
                    label={t('invite.name')}
                    placeholder={t('invite.namePlaceholder')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={fieldState.error?.message}
                    autoCapitalize="words"
                    autoCorrect={false}
                    maxLength={80}
                  />
                )}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Controller
                control={control}
                name="nameAr"
                render={({ field, fieldState }) => (
                  <TextField
                    rtl
                    label={t('invite.nameAr')}
                    placeholder={t('invite.nameArPlaceholder')}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={fieldState.error?.message}
                    autoCorrect={false}
                    maxLength={80}
                  />
                )}
              />
            </View>
          </View>
          <Controller
            control={control}
            name="birthDate"
            render={({ field, fieldState }) => (
              <BirthDateField
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="phone"
            render={({ field, fieldState }) => (
              <TextField
                label={t('invite.phone')}
                placeholder={t('invite.phonePlaceholder')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
                inputMode="tel"
                maxLength={18}
              />
            )}
          />
          <Text variant="caption" color="steel">
            {t('invite.optional')}
          </Text>
        </Card>
        <Card style={{ gap: space.md }}>
          <Text variant="cardTitle" accessibilityRole="header">
            {t('invite.date')}
          </Text>
          <Text variant="caption" color="ink" accessibilityLiveRegion="polite">
            {values.visitDate
              ? t('invite.selected', { date: longDay(values.visitDate) })
              : t('invite.none')}
          </Text>
          <Days
            first={data.firstDay}
            last={data.lastDay}
            until={memberUntil}
            selected={values.visitDate ?? ''}
            onSelect={(day) => {
              setValue('visitDate', day);
              send.reset();
            }}
          />
        </Card>
        {ready ? null : (
          <>
            {submit}
            <Text variant="caption" color="red" style={{ textAlign: 'center' }}>
              {t('invite.fill')}
            </Text>
          </>
        )}
      </View>
      {data.items.length ? <Yours items={data.items} /> : null}
    </Screen>
  );
}

function Days(props: {
  first: string;
  last: string;
  /** The last day of the membership. */
  until: string | null;
  selected: string;
  onSelect: (day: string) => void;
}) {
  const { first, last, until, selected, onSelect } = props;
  const club = useClubTime();
  const longDay = useLongDay();
  const days: string[] = [];
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      contentContainerStyle={{ gap: space.sm }}
    >
      {days.map((day) => {
        const on = day === selected;
        const closed = !until || day > until;
        return (
          <Pressable
            key={day}
            accessibilityRole="radio"
            accessibilityLabel={longDay(day)}
            aria-checked={on}
            aria-disabled={closed}
            disabled={closed}
            onPress={() => onSelect(day)}
            style={[styles.day, on && styles.dayOn, closed && { opacity: 0.45 }]}
          >
            <Text variant="caption" color={on ? 'white' : 'steel'}>
              {club.weekday(day)}
            </Text>
            <Text variant="row" color={on ? 'white' : 'navy'}>
              {club.dayMonth(day)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** An addition to Figma, which reaches an earlier invitation only through its notification. */
function Yours({ items }: { items: VisitorList['items'] }) {
  const { t } = useTranslation();
  const club = useClubTime();
  return (
    <Section size="heading" title={t('invite.yours')}>
      <ListPanel>
        {items.map((visitor) => (
          <ListRow
            key={visitor.id}
            leading={<IconTile name="qr" tone={visitor.status === 'APPROVED' ? 'lime' : 'grey'} />}
            title={visitor.name}
            subtitle={dots(club.dayLabel(visitor.visitDate), t(`visit.status.${visitor.status}`))}
            onPress={() => router.push({ pathname: '/visitors/[id]', params: { id: visitor.id } })}
          />
        ))}
      </ListPanel>
    </Section>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    backgroundColor: colors.amberTint,
  },
  names: { flexDirection: 'row', gap: space.md },
  day: {
    width: 72,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.field,
  },
  dayOn: { borderColor: colors.blue, backgroundColor: colors.blue },
});
