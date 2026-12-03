import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { LanguagePicker } from '@/features/settings/LanguagePicker';
import { useAuthStore } from '@/stores/authStore';
import { useSessionStore } from '@/stores/sessionStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { colors } from '@/theme';

export default function SettingsRoute() {
  const { t } = useTranslation();
  const router = useRouter();
  const language = useSettingsStore((state) => state.language);
  const signOut = useAuthStore((state) => state.signOut);
  const [confirmed, setConfirmed] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const languageName = language === 'vi' ? t('settings.vietnamese') : t('settings.english');

  return (
    <Screen width="form">
      <ScreenHeader eyebrow={t('navigation.settings')} title={t('settings.title')} subtitle={t('settings.subtitle')} />
      <Panel>
        <LanguagePicker
          onChanged={() => {
            setConfirmed(true);
          }}
        />
        {confirmed ? (
          <AppText variant="caption" color={colors.sage}>
            {t('notifications.languageChanged', { language: languageName })}
          </AppText>
        ) : null}
      </Panel>
      <Button
        label={signingOut ? t('auth.working') : t('auth.signOut')}
        tone="secondary"
        onPress={() => {
          setSigningOut(true);
          void signOut()
            .then(() => {
              useSessionStore.getState().setNeedsOnboarding(true);
            })
            .finally(() => {
              setSigningOut(false);
            });
        }}
      />
      <Button
        label={t('onboarding.back')}
        tone="secondary"
        onPress={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/');
          }
        }}
      />
    </Screen>
  );
}
