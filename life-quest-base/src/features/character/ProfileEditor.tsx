import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { TextField } from '@/components/ui/TextField';
import { DomainError } from '@/domain/errors';
import { validateCharacterName } from '@/domain/services/characterService';
import { AVATAR_IDS, type AvatarId, type Character } from '@/domain/types';
import { reviseCharacterProfile } from '@/game/commands/reviseCharacterProfile';
import { colors, spacing } from '@/theme';

const AVATAR_ICONS = {
  crest: 'ribbon',
  wolf: 'paw',
  raven: 'eye',
  flame: 'flame',
  moon: 'moon',
  stag: 'leaf',
} as const satisfies Record<AvatarId, keyof typeof Ionicons.glyphMap>;

interface ProfileEditorProps {
  character: Character;
}

export function ProfileEditor({ character }: ProfileEditorProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(character.name);
  const [avatarId, setAvatarId] = useState<AvatarId | null>(character.avatarId);
  const [nameError, setNameError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const nameChanged = name.trim() !== character.name;
  const avatarChanged = avatarId !== null && avatarId !== character.avatarId;
  const dirty = nameChanged || avatarChanged;

  useEffect(() => {
    setName(character.name);
    setAvatarId(character.avatarId);
  }, [character.name, character.avatarId]);

  async function save() {
    const code = validateCharacterName(name);
    if (code) {
      setNameError(t(`validation.${code}`));
      setSaved(false);
      return;
    }
    const input: { name?: string; avatarId?: string } = {};
    if (nameChanged) {
      input.name = name;
    }
    if (avatarChanged && avatarId) {
      input.avatarId = avatarId;
    }
    setBusy(true);
    setFormError(null);
    try {
      await reviseCharacterProfile(input);
      setSaved(true);
    } catch (caught) {
      const errorCode = caught instanceof DomainError ? caught.message : '';
      setSaved(false);
      if (
        errorCode === 'required' ||
        errorCode === 'too_short' ||
        errorCode === 'too_long' ||
        errorCode === 'invalid'
      ) {
        setNameError(t(`validation.${errorCode}`));
      } else if (errorCode === 'avatarRequired') {
        setFormError(t('validation.avatarRequired'));
      } else {
        setFormError(t('notifications.saveFailed'));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.section}>
      <SectionHeader title={t('character.profileTitle')} />
      <Panel>
        <TextField
          label={t('character.nameLabel')}
          value={name}
          error={nameError}
          onChangeText={(value) => {
            setName(value);
            setNameError(null);
            setSaved(false);
          }}
        />
        <AppText variant="label">{t('character.avatarLabel')}</AppText>
        <View style={styles.choices}>
          {AVATAR_IDS.map((id) => {
            const selected = avatarId === id;
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityLabel={t(`avatars.${id}`)}
                accessibilityState={{ selected }}
                onPress={() => {
                  setAvatarId(id);
                  setSaved(false);
                  setFormError(null);
                }}
                style={[styles.avatar, selected ? styles.selected : null]}
              >
                <Ionicons
                  name={AVATAR_ICONS[id]}
                  size={22}
                  color={selected ? colors.ink : colors.goldBright}
                />
                <AppText variant="caption" color={selected ? colors.ink : colors.parchmentDim}>
                  {t(`avatars.${id}`)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        <AppText variant="caption">{t('character.classFixed')}</AppText>
        {saved ? (
          <AppText variant="caption" color={colors.sage}>
            {t('character.profileSaved')}
          </AppText>
        ) : null}
        {formError ? (
          <AppText variant="caption" color={colors.danger}>
            {formError}
          </AppText>
        ) : null}
        <Button
          label={t('character.saveProfile')}
          disabled={!dirty || busy}
          onPress={() => {
            save().catch(() => undefined);
          }}
        />
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  choices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  avatar: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 96,
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.sm,
  },
  selected: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
});
