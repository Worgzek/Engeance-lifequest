import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Monogram } from '@/components/ui/Monogram';
import type { AvatarId } from '@/domain/types';
import { colors } from '@/theme';

const AVATAR_ICONS = {
  crest: 'ribbon',
  wolf: 'paw',
  raven: 'eye',
  flame: 'flame',
  moon: 'moon',
  stag: 'leaf',
} as const satisfies Record<AvatarId, keyof typeof Ionicons.glyphMap>;

interface CharacterMarkProps {
  name: string;
  avatarId: AvatarId | null;
}

export function CharacterMark({ name, avatarId }: CharacterMarkProps) {
  if (!avatarId) {
    return <Monogram name={name} />;
  }

  return (
    <View style={styles.frame} accessibilityElementsHidden>
      <Ionicons name={AVATAR_ICONS[avatarId]} size={26} color={colors.goldBright} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: 56,
    height: 56,
    borderWidth: 1,
    borderColor: colors.goldDeep,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
