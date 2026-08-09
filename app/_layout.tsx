import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';

import { Loading } from '@/components/ui';
import { I18nProvider } from '@/i18n';
import { AppProvider, useApp } from '@/state/app-context';
import { colors } from '@/theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/*
        `initialMetrics` hands the provider the insets synchronously. Without
        it a cold start renders the first screens with zero insets, and the
        stack header ends up drawn under the status bar.
      */}
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <I18nProvider>
          <AppProvider>
            <StatusBar style="light" />
            <RootStack />
          </AppProvider>
        </I18nProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Kept separate so it can read the app context that `AppProvider` supplies. */
function RootStack() {
  const { ready } = useApp();
  if (!ready) return <Loading />;

  return (
    // Every screen draws its own header via `Screen`, because the native stack
    // header ignores the status-bar inset under Expo Go and ends up printed
    // over the clock.
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    />
  );
}
