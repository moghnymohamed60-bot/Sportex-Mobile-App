'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { homeOf, useSession } from '@/lib/session';
import { Loaded, Loading } from '@/ui/kit';

/** Sends everyone to the start page of their role. Without a login that is the login page. */
export default function Start() {
  const router = useRouter();
  const session = useSession();
  const role = session.data?.role;
  useEffect(() => {
    if (role) router.replace(homeOf(role));
  }, [role, router]);
  return (
    <main className="wide">
      <Loaded query={session}>{() => <Loading />}</Loaded>
    </main>
  );
}
