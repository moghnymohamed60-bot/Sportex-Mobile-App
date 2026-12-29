import { Redirect } from 'expo-router';
import { areaOf, useSession } from '../src/auth/session';

const homes = { member: '/home', coach: '/coach', console: '/web-console' } as const;

export default function Index() {
  const area = useSession((state) => areaOf(state.user));
  return <Redirect href={area ? homes[area] : '/login'} />;
}
