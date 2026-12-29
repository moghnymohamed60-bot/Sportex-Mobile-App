import type { Profile as ProfileData } from '@sportex/shared';
import {
  Avatar,
  Icon,
  IconTile,
  ListPanel,
  ListRow,
  Panel,
  Text,
  colors,
  radius,
  touchTarget,
  type IconName,
} from '@sportex/ui';
import { useQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSession } from '../../../src/auth/session';
import { useClubTime } from '../../../src/lib/club-time';
import { queries } from '../../../src/lib/queries';
import { dots, initials } from '../../../src/lib/text';
import { DeleteAccount } from '../../../src/member/DeleteAccount';
import { QueryView, Screen } from '../../../src/ui/Screen';
import { Section } from '../../../src/ui/Section';

const shortcuts: { key: string; icon: IconName; href: Href }[] = [
  { key: 'dashboard', icon: 'chart', href: '/dashboard' },
  { key: 'recovery', icon: 'pulse', href: '/recovery' },
  { key: 'payments', icon: 'card', href: '/payments' },
];

export default function Profile() {
  const { t } = useTranslation();
  const signOut = useSession((state) => state.signOut);
  const [deleting, setDeleting] = useState(false);
  const profile = useQuery(queries.profile);
  return (
    <Screen
      kind="tab"
      title={t('tabs.member.profile')}
      trailing={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('settings.title')}
          onPress={() => router.push('/settings')}
          style={({ pressed }) => [styles.gear, pressed && { opacity: 0.6 }]}
        >
          <Icon name="settings" color={colors.navy} />
        </Pressable>
      }
      onRefresh={profile.refetch}
    >
      <QueryView query={profile}>
        {(data) => (
          <>
            <Identity data={data} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {shortcuts.map(({ key, icon, href }) => (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={t(`profile.${key}`)}
                  onPress={() => router.push(href)}
                  style={({ pressed }) => [styles.shortcut, pressed && { opacity: 0.6 }]}
                >
                  <IconTile name={icon} />
                  <Text style={{ fontFamily: 'Cairo_600SemiBold', fontSize: 13 }}>
                    {t(`profile.${key}`)}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Section
              size="label"
              title={t('profile.family')}
              action={{
                label: t('profile.manage'),
                hint: t('profile.manageFamily'),
                onPress: () => router.push('/family'),
              }}
            >
              {data.family.length ? (
                <ListPanel>
                  {data.family.map((person) => (
                    <ListRow
                      key={person.id}
                      leading={<Avatar initials={initials(person.fullName)} />}
                      title={person.fullName}
                      subtitle={dots(
                        t(`relation.${person.relation}`),
                        t(`memberType.lower.${person.type}`),
                      )}
                      onPress={() => router.push('/family')}
                    />
                  ))}
                </ListPanel>
              ) : (
                <Panel>
                  <Text color="steel">{t('profile.noFamily')}</Text>
                </Panel>
              )}
            </Section>
            <Section size="label" title={t('profile.account')}>
              <ListPanel>
                <ListRow
                  leading={<IconTile name="settings" />}
                  title={t('settings.title')}
                  subtitle={t('profile.settingsText')}
                  onPress={() => router.push('/settings')}
                />
                <ListRow
                  leading={<IconTile name="bell" />}
                  title={t('notifications.title')}
                  subtitle={t('notifications.unread', { count: data.unread })}
                  trailing={
                    data.unread ? (
                      <View aria-hidden style={styles.count}>
                        <Text variant="chip" color="white" style={{ fontSize: 11 }}>
                          {data.unread}
                        </Text>
                      </View>
                    ) : null
                  }
                  onPress={() => router.push('/notifications')}
                />
                <ListRow
                  leading={<IconTile name="shield" />}
                  title={t('privacy.title')}
                  subtitle={t('privacy.subtitle')}
                  onPress={() => router.push('/privacy')}
                />
                <ListRow
                  leading={<IconTile name="info" />}
                  title={t('about.title')}
                  subtitle={t('profile.aboutText')}
                  onPress={() => router.push('/about')}
                />
              </ListPanel>
            </Section>
          </>
        )}
      </QueryView>
      {/* Outside the data, so that leaving always works. */}
      <ListPanel>
        <ListRow
          leading={<IconTile name="logout" tone="grey" />}
          title={t('auth.logOut')}
          onPress={() => void signOut()}
        />
        <ListRow
          leading={<IconTile name="trash" tone="red" />}
          title={t('deleteAccount.confirm')}
          danger
          onPress={() => setDeleting(true)}
        />
      </ListPanel>
      <DeleteAccount visible={deleting} onClose={() => setDeleting(false)} />
    </Screen>
  );
}

function Identity({ data }: { data: ProfileData }) {
  const { t } = useTranslation();
  const club = useClubTime();
  const stats = [
    { label: t('fields.memberId'), value: data.memberNo },
    { label: t('profile.born'), value: club.date(data.birthDate) },
    { label: t('signup.age'), value: `${data.age}` },
  ];
  return (
    <Panel style={{ alignItems: 'center', gap: 14 }}>
      <Avatar initials={initials(data.fullName)} size={80} tone="solid" photoUrl={data.photoUrl} />
      <Text variant="heading" style={{ textAlign: 'center' }}>
        {data.fullName}
      </Text>
      <View style={styles.type}>
        <Text variant="caption" color="ink" style={{ fontFamily: 'Cairo_600SemiBold' }}>
          {dots(t(`memberType.${data.type}`), data.teams.map((team) => team.name).join(', '))}
        </Text>
      </View>
      <View style={styles.stats}>
        {stats.map(({ label, value }, index) => (
          <View
            key={label}
            accessible
            accessibilityLabel={`${label}: ${value}`}
            style={[styles.stat, index > 0 && styles.statLine]}
          >
            <Text variant="row" numberOfLines={1} style={{ fontFamily: 'Cairo_700Bold' }}>
              {value}
            </Text>
            <Text variant="caption" color="steel">
              {label}
            </Text>
          </View>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/membership')}
        style={({ pressed }) => [styles.cardButton, pressed && { opacity: 0.6 }]}
      >
        <Icon name="card" size={20} color={colors.ink} />
        <Text variant="row" color="ink">
          {t('profile.card')}
        </Text>
      </Pressable>
    </Panel>
  );
}

const styles = StyleSheet.create({
  gear: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  type: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 13,
    backgroundColor: colors.tint,
  },
  stats: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    paddingVertical: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.bg,
  },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  statLine: { borderStartWidth: 1, borderStartColor: colors.hairline },
  cardButton: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.blue,
  },
  shortcut: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.white,
  },
  count: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.blue,
  },
});
