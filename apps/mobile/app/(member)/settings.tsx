import type { Settings as SettingsData } from '@sportex/shared';
import { IconTile, ListPanel, ListRow, Text, Toggle, type IconName } from '@sportex/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { api } from '../../src/auth/session';
import { biometrics } from '../../src/lib/biometrics';
import { devicePrefs } from '../../src/lib/device-prefs';
import { errorMessage } from '../../src/lib/error-message';
import { phoneCalendar } from '../../src/lib/phone-calendar';
import { confirmed } from '../../src/lib/feedback';
import { queries } from '../../src/lib/queries';
import { PhotoSheet } from '../../src/member/PhotoSheet';
import { useCalendarSync } from '../../src/member/calendar-sync';
import { QueryView, Screen } from '../../src/ui/Screen';
import { Section } from '../../src/ui/Section';

const device = {
  queryKey: ['device'],
  queryFn: async () => ({
    ...(await devicePrefs.load()),
    biometrics: await biometrics.available(),
  }),
  // The person can change this in the phone's settings at any time.
  staleTime: 0,
  gcTime: 0,
};

export default function Settings() {
  const { t } = useTranslation();
  const settings = useQuery(queries.settings);
  const profile = useQuery(queries.profile);
  const [photo, setPhoto] = useState(false);
  return (
    <Screen title={t('settings.title')} onRefresh={settings.refetch}>
      <QueryView query={settings}>
        {(data) => (
          <>
            <ServerSettings data={data} />
            <Section size="label" title={t('settings.support')}>
              <ListPanel>
                <ListRow
                  leading={<IconTile name="user" />}
                  title={t('photo.title')}
                  subtitle={t('settings.photoText')}
                  onPress={() => setPhoto(true)}
                />
                <ListRow
                  leading={<IconTile name="help" />}
                  title={t('help.title')}
                  subtitle={t('help.subtitle')}
                  onPress={() => router.push('/help')}
                />
                <ListRow
                  leading={<IconTile name="chat" />}
                  title={t('contact.title')}
                  subtitle={t('contact.subtitle')}
                  onPress={() => router.push('/contact')}
                />
              </ListPanel>
            </Section>
            <Text variant="caption" color="steel" style={{ textAlign: 'center' }}>
              {t('settings.version', { version: Constants.expoConfig?.version ?? '' })}
            </Text>
          </>
        )}
      </QueryView>
      <PhotoSheet
        visible={photo}
        hasPhoto={!!profile.data?.photoUrl}
        onClose={() => setPhoto(false)}
      />
    </Screen>
  );
}

function ServerSettings({ data }: { data: SettingsData }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const sync = useCalendarSync();
  const { data: phone } = useQuery(device);
  const { queryKey } = queries.settings;
  const update = useMutation({
    mutationFn: api.settings.update,
    // The switch moves at once and goes back if the change is refused.
    onMutate: async (change) => {
      await client.cancelQueries({ queryKey });
      const before = client.getQueryData(queryKey);
      client.setQueryData(queryKey, (now) => now && { ...now, ...change });
      return { before };
    },
    onError: (_error, _change, context) => client.setQueryData(queryKey, context?.before),
    onSuccess: (saved) => {
      client.setQueryData(queryKey, saved);
      confirmed(t('common.saved'));
    },
  });
  const refreshDevice = () => client.invalidateQueries({ queryKey: device.queryKey });
  const lock = useMutation({
    mutationFn: async (on: boolean) => {
      // Turning it on needs a working scan, so that nobody locks themselves out.
      if (!on || (await biometrics.confirm(t('lock.prompt')))) await devicePrefs.save({ lock: on });
    },
    onSettled: refreshDevice,
  });
  const calendar = useMutation({
    mutationFn: async (on: boolean) => {
      if (!on) await phoneCalendar.remove();
      else if (await phoneCalendar.allowed()) await sync();
      else return 'denied';
      return 'done';
    },
    onSettled: refreshDevice,
  });

  const toggle = (
    icon: IconName,
    key: string,
    value: boolean,
    onChange: (value: boolean) => void,
    { disabled = false, text = t(`settings.${key}Text`) } = {},
  ) => (
    <ListRow
      leading={<IconTile name={icon} />}
      title={t(`settings.${key}`)}
      subtitle={text}
      trailing={
        <Toggle
          label={t(`settings.${key}`)}
          value={value}
          onChange={onChange}
          disabled={disabled}
        />
      }
    />
  );
  const failure = update.error ?? lock.error ?? calendar.error;
  return (
    <>
      <Section size="label" title={t('notifications.title')}>
        <ListPanel>
          {toggle('bell', 'training', data.notifyTraining, (notifyTraining) =>
            update.mutate({ notifyTraining }),
          )}
          {toggle('info', 'news', data.notifyNews, (notifyNews) => update.mutate({ notifyNews }))}
          {toggle('card', 'payments', data.notifyPayments, (notifyPayments) =>
            update.mutate({ notifyPayments }),
          )}
        </ListPanel>
      </Section>
      <Section size="label" title={t('settings.security')}>
        <ListPanel>
          <ListRow
            leading={<IconTile name="key" />}
            title={t('changePassword.title')}
            subtitle={t('changePassword.subtitle')}
            onPress={() => router.push('/change-password')}
          />
          {toggle('lock', 'faceId', phone?.lock ?? false, (on) => lock.mutate(on), {
            disabled: !phone || lock.isPending || (!phone.biometrics && !phone.lock),
            text: phone && !phone.biometrics ? t('settings.faceIdNone') : undefined,
          })}
          {toggle('shield', 'twoStep', data.twoStep, (twoStep) => update.mutate({ twoStep }))}
        </ListPanel>
      </Section>
      <Section size="label" title={t('settings.preferences')}>
        <ListPanel>
          {toggle('calendar', 'calendar', !!phone?.calendarId, (on) => calendar.mutate(on), {
            disabled: !phone || !phoneCalendar.supported || calendar.isPending,
            text: phoneCalendar.supported ? undefined : t('settings.phoneOnly'),
          })}
        </ListPanel>
      </Section>
      {failure || calendar.data === 'denied' ? (
        <View accessibilityLiveRegion="polite">
          <Text variant="caption" color="red" accessibilityRole="alert">
            {failure ? errorMessage(failure, t) : t('settings.calendarDenied')}
          </Text>
        </View>
      ) : null}
    </>
  );
}
