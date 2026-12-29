import { TabBar } from '@sportex/ui';
import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

const tabs = [
  { key: 'index', label: 'home', icon: 'home' },
  { key: 'plan', label: 'plan', icon: 'calendar' },
  { key: 'players', label: 'players', icon: 'users' },
  { key: 'results', label: 'results', icon: 'trophy' },
] as const;

export default function Layout() {
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{ headerShown: false, animation: 'fade' }}
      tabBar={({ state, navigateToTab }) => (
        <TabBar
          items={tabs.map(({ key, label, icon }) => ({
            key,
            icon,
            label: t(`tabs.coach.${label}`),
          }))}
          activeKey={state.routes[state.index]?.name ?? 'index'}
          onSelect={(key) => {
            const route = state.routes.find(({ name }) => name === key);
            if (route) navigateToTab(route.key);
          }}
        />
      )}
    >
      {tabs.map(({ key }) => (
        <Tabs.Screen key={key} name={key} />
      ))}
    </Tabs>
  );
}
