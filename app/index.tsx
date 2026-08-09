import { Redirect } from 'expo-router';

import { useApp } from '@/state/app-context';

/** Entry point: send the user to the right home screen for their role. */
export default function Index() {
  const { session } = useApp();

  if (!session) return <Redirect href="/login" />;
  return <Redirect href={session.role === 'coach' ? '/team' : '/home'} />;
}
