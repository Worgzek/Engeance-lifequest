import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { colors, spacing } from '@/theme';

interface DestinationHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
}

export function DestinationHeader({ eyebrow, title, subtitle }: DestinationHeaderProps) {
  const { t } = useTranslation();
  const { isMobile } = useLayoutMode();
  const router = useRouter();

  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <ScreenHeader eyebrow={eyebrow} title={title} subtitle={subtitle} />
      </View>
      {isMobile ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('navigation.settings')}
          onPress={() => {
            router.push('/settings');
          }}
          style={({ pressed }) => [styles.settings, pressed ? styles.settingsPressed : null]}
        >
          <Ionicons name="settings-outline" size={20} color={colors.gold} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  copy: {
    flex: 1,
  },
  settings: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsPressed: {
    opacity: 0.72,
  },
});
