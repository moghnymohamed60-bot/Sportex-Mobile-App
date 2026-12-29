import {
  ActionBar,
  Avatar,
  BackButton,
  Badge,
  Button,
  Card,
  ConfirmSheet,
  FilterChip,
  Header,
  IconTile,
  ListRow,
  LoadingState,
  Logo,
  LogoSymbol,
  MessageState,
  RadioOption,
  SearchField,
  SelectField,
  StatTile,
  SuccessScreen,
  TabBar,
  Text,
  TextField,
  Toggle,
  colors,
  gutter,
  type TabItem,
} from '@sportex/ui';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

const noop = () => {};

/** The phone in the Figma frames. */
const insets = { top: 62, bottom: 34, left: 0, right: 0 };

const memberTabs: TabItem[] = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'services', label: 'Services', icon: 'grid' },
  { key: 'payments', label: 'Payments', icon: 'card' },
  { key: 'profile', label: 'My profile', icon: 'user' },
];
const coachTabs: TabItem[] = [
  { key: 'home', label: 'Home', icon: 'home' },
  { key: 'plan', label: 'Plan', icon: 'calendar' },
  { key: 'players', label: 'Players', icon: 'users' },
  { key: 'results', label: 'Results', icon: 'trophy' },
];

const success = {
  title: 'Success title',
  subtitle: 'One short line that says what happened.',
  card: { title: 'Summary title', details: 'Detail line one\nDetail line two' },
  done: { label: 'Done', onPress: noop },
  primary: { label: 'Primary action', onPress: noop },
};

function Tabs({ items, start }: { items: TabItem[]; start: string }) {
  const [active, setActive] = useState(start);
  return <TabBar items={items} activeKey={active} onSelect={setActive} />;
}

function Controls() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [court, setCourt] = useState('All courts');
  const [method, setMethod] = useState('Bank card');
  const [on, setOn] = useState(true);
  return (
    <>
      <Header title="My players" subtitle="Basketball U16  •  20 players" />
      <Header title="Settings" back={{ label: 'Back', onPress: () => router.back() }} />
      <SearchField placeholder="Search players" value={search} onChangeText={setSearch} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {['All', 'Cleared', 'Medical hold'].map((item) => (
          <FilterChip
            key={item}
            label={item}
            selected={item === filter}
            onPress={() => setFilter(item)}
          />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 26 }}>
        {['All courts', 'Padel', 'Football'].map((item) => (
          <FilterChip
            key={item}
            shape="pill"
            label={item}
            selected={item === court}
            onPress={() => setCourt(item)}
          />
        ))}
      </View>
      <Card style={{ borderRadius: 20, paddingHorizontal: 16, paddingVertical: 4 }}>
        <ListRow
          title="Alia Hany"
          subtitle="Player #1"
          leading={<Avatar initials="AH" />}
          value="97%"
          valueLabel="Attendance"
          divider
          onPress={noop}
        />
        <ListRow
          title="Push notifications"
          subtitle="Bookings, payments and training"
          leading={<IconTile name="bell" />}
          trailing={<Toggle label="Push notifications" value={on} onChange={setOn} />}
        />
      </Card>
      <SelectField label="Date" value="Wed 9 December" icon="calendar" onPress={noop} />
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 10 }}>
        {['Bank card', 'Mobile wallet'].map((item) => (
          <RadioOption
            key={item}
            label={item}
            selected={item === method}
            onPress={() => setMethod(item)}
          />
        ))}
      </View>
    </>
  );
}

function Profile() {
  return (
    <Card style={{ borderRadius: 20, padding: 18, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar initials="AH" size={56} tone="solid" />
        <View style={{ gap: 4 }}>
          <Text variant="row">Player #1</Text>
          <Badge label="Cleared to train" tone="success" />
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
        <StatTile value="97%" label="Attendance" />
        <StatTile value="70%" label="Avg match rating" />
        <StatTile value="40" label="Sessions" />
      </View>
    </Card>
  );
}

function Form() {
  const [email, setEmail] = useState('haya.tanany@example.com');
  const [password, setPassword] = useState('password');
  const reveal = { show: 'Show password', hide: 'Hide password' };
  return (
    <>
      <TextField label="Email" value={email} onChangeText={setEmail} inputMode="email" />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        reveal={reveal}
        error="Incorrect email or password. Please try again."
      />
      <Button title="Log in" onPress={noop} />
      <Button title="Log in" onPress={noop} loading />
      <Button title="Log in" onPress={noop} disabled />
    </>
  );
}

function Confirm() {
  const [password, setPassword] = useState('');
  return (
    <ConfirmSheet
      visible
      title="Delete your account?"
      message="Your bookings, payments history and family links will be removed. This can't be undone."
      closeLabel="Close"
      keepLabel="Keep my account"
      confirmLabel="Delete account"
      onKeep={noop}
      onConfirm={noop}
    >
      <TextField
        label="Enter your password to confirm"
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
    </ConfirmSheet>
  );
}

function Page({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingTop: 66, paddingHorizontal: gutter, gap: 16 }}
    >
      {children}
    </ScrollView>
  );
}

const stories: Record<string, () => ReactNode> = {
  'success-button': () => (
    <SuccessScreen
      {...success}
      secondary={{ label: 'Secondary action', as: 'button', onPress: noop }}
    />
  ),
  'success-link': () => (
    <SuccessScreen
      {...success}
      secondary={{ label: 'Secondary action', as: 'link', onPress: noop }}
    />
  ),
  'success-none': () => <SuccessScreen {...success} />,
  confirm: () => <Confirm />,
  'tabs-member': () => <Tabs items={memberTabs} start="home" />,
  'tabs-coach': () => <Tabs items={coachTabs} start="home" />,
  'action-bar': () => (
    <ActionBar>
      <Button title="Save and notify players" onPress={noop} />
    </ActionBar>
  ),
  back: () => <BackButton label="Back" onPress={noop} />,
  controls: () => (
    <Page>
      <Controls />
    </Page>
  ),
  profile: () => (
    <Page>
      <Profile />
    </Page>
  ),
  form: () => (
    <Page>
      <Form />
    </Page>
  ),
  logo: () => (
    <Page>
      <Logo height={80} tagline="Your whole club. One loop." />
      <View style={{ backgroundColor: colors.navy, padding: 24 }}>
        <Logo on="dark" height={64} tagline="Your whole club. One loop." />
      </View>
      <LogoSymbol height={32} />
    </Page>
  ),
  loading: () => <LoadingState label="Loading" />,
  offline: () => (
    <MessageState
      title="You're offline"
      message="Check your connection, then try again."
      action={{ label: 'Try again', onPress: noop }}
    />
  ),
};

export function Gallery({ name }: { name: string }) {
  return (
    <SafeAreaInsetsContext.Provider value={insets}>
      <View style={{ flex: 1 }}>{stories[name]?.() ?? null}</View>
    </SafeAreaInsetsContext.Provider>
  );
}
