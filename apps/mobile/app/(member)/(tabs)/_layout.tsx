import { TabBar } from '@sportex/ui';
import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

const tabs = [
  { key: 'home', icon: 'home' },
  { key: 'services', icon: 'grid' },
  { key: 'payments', icon: 'card' },
  { key: 'profile', icon: 'user' },
] as const;

export default function Layout() {
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{ headerShown: false, animation: 'fade' }}
      tabBar={({ state, navigateToTab }) => (
        <TabBar
          items={tabs.map((tab) => ({ ...tab, label: t(`tabs.member.${tab.key}`) }))}
          activeKey={state.routes[state.index]?.name ?? 'home'}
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
