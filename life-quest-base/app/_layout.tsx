import 'react-native-gesture-handler';
import 'react-native-reanimated';
import '@/i18n';

import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useTranslation } from 'react-i18next';

import { AppShell } from '@/components/layout/AppShell';
import { BootMessage } from '@/components/ui/BootMessage';
import { AuthScreen } from '@/features/auth/AuthScreen';
import { bootstrapGame, resetBootstrap } from '@/game/bootstrap';
import { initAuthListener, useAuthStore } from '@/stores/authStore';
import { useSessionStore } from '@/stores/sessionStore';
import { fontAssets } from '@/theme/fonts';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.backgroundRaised,
    primary: colors.gold,
    text: colors.ivory,
    border: colors.line,
    notification: colors.gold,
  },
};

export default function RootLayout() {
  const { t } = useTranslation();
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const authReady = useAuthStore((state) => state.ready);
  const session = useAuthStore((state) => state.session);
  const accountId = session?.user.id;
  const [bootedAccount, setBootedAccount] = useState<string | null>(null);
  const [failedAccount, setFailedAccount] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (Platform.OS === 'web') {
      document.body.style.backgroundColor = colors.background;
    }
  }, []);

  useEffect(() => {
    void initAuthListener();
  }, []);

  useEffect(() => {
    if (!authReady || !accountId) {
      setBootedAccount(null);
      setFailedAccount(null);
      return;
    }

    let active = true;
    resetBootstrap();
    bootstrapGame()
      .then(() => {
        if (active) {
          setBootedAccount(accountId);
        }
      })
      .catch(() => {
        if (!active) {
          return;
        }
        setFailedAccount(accountId);
      });

    return () => {
      active = false;
    };
  }, [authReady, accountId, attempt]);

  const fontMessage = fontError ? t('notifications.fontsFailed') : null;
  const errorMessage = fontMessage ?? (failedAccount === accountId ? t('notifications.saveFailed') : null);
  const waitingAuth = fontsLoaded && authReady && !session;
  const ready = fontsLoaded && authReady && Boolean(session) && bootedAccount === accountId && !errorMessage;

  useEffect(() => {
    if (ready || errorMessage || waitingAuth) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [ready, errorMessage, waitingAuth]);

  if (errorMessage) {
    return (
      <View style={styles.boot}>
        <StatusBar style="light" />
        <BootMessage
          title={t('notifications.roadClosed')}
          message={errorMessage}
          retryLabel={t('notifications.tryAgain')}
          onRetry={
            fontMessage
              ? undefined
              : () => {
                  setFailedAccount(null);
                  setBootedAccount(null);
                  setAttempt((value) => value + 1);
                }
          }
          secondaryLabel={session ? t('auth.signOut') : undefined}
          onSecondary={
            session
              ? () => {
                  void useAuthStore
                    .getState()
                    .signOut()
                    .then(() => {
                      resetBootstrap();
                      useSessionStore.getState().setNeedsOnboarding(true);
                      setFailedAccount(null);
                      setBootedAccount(null);
                    });
                }
              : undefined
          }
        />
      </View>
    );
  }

  if (!fontsLoaded || !authReady) {
    return <View style={styles.boot} />;
  }

  if (!session) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <StatusBar style="light" />
          <AuthScreen
            onAuthenticated={() => {
              setBootedAccount(null);
              setAttempt((value) => value + 1);
            }}
          />
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  }

  if (!ready) {
    return <View style={styles.boot} />;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider value={navigationTheme}>
          <StatusBar style="light" />
          <AppShell>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
              <Stack.Screen name="settings" />
              <Stack.Screen name="quest/[id]" />
              <Stack.Screen name="quest/edit" />
              <Stack.Screen name="quest/board" />
              <Stack.Screen name="campaign/battle" />
              <Stack.Screen name="character/skills" />
            </Stack>
          </AppShell>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  boot: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
