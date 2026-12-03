import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Panel } from '@/components/ui/Panel';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DomainError } from '@/domain/errors';
import { MAX_EQUIPPED_ACTIVE_SKILLS } from '@/domain/rules';
import { findSkill } from '@/domain/catalog/skills';
import {
  equipActiveSkill,
  ownedSkill,
  skillsForClassCategory,
  unequipActiveSkill,
} from '@/domain/services/skillService';
import type { Character, CharacterSkill, SkillCategory } from '@/domain/types';
import { setEquippedActiveSkills } from '@/game/commands/setEquippedActiveSkills';
import { formatNumber } from '@/lib/format';
import { useSkillStore } from '@/stores/skillStore';
import { colors, spacing } from '@/theme';

interface SkillLoadoutProps {
  character: Character;
  unlocked: readonly CharacterSkill[];
}

export function SkillLoadout({ character, unlocked }: SkillLoadoutProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const equippedActiveIds = useSkillStore((state) => state.equippedActiveIds);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const adventureSkills = skillsForClassCategory(character.classId, 'adventure');

  const unlockedByCategory = (category: Exclude<SkillCategory, 'adventure'>) =>
    unlocked
      .map((row) => {
        const skill = findSkill(row.skillId);
        return skill && skill.category === category ? { row, skill } : null;
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
      .sort((a, b) => a.skill.gridY - b.skill.gridY || a.skill.gridX - b.skill.gridX);

  async function toggleActive(skillId: string) {
    setBusy(true);
    setError(null);
    try {
      const next = equippedActiveIds.includes(skillId)
        ? unequipActiveSkill(equippedActiveIds, skillId)
        : equipActiveSkill(unlocked, equippedActiveIds, skillId);
      await setEquippedActiveSkills(next);
    } catch (caught) {
      const code = caught instanceof DomainError ? caught.message : '';
      setError(
        code === 'skill_equip_full'
          ? t('character.skillEquipFull', { max: formatNumber(MAX_EQUIPPED_ACTIVE_SKILLS) })
          : code === 'skill_equip_invalid'
            ? t('character.skillEquipInvalid')
            : t('notifications.saveFailed'),
      );
    } finally {
      setBusy(false);
    }
  }

  const passives = unlockedByCategory('passive');
  const actives = unlockedByCategory('active');
  const stats = unlockedByCategory('stat');

  return (
    <View style={styles.section}>
      <SectionHeader
        title={t('character.skillLoadout')}
        aside={t('character.skillEquippedCount', {
          count: formatNumber(equippedActiveIds.length),
          max: formatNumber(MAX_EQUIPPED_ACTIVE_SKILLS),
        })}
      />
      <Panel>
        <AppText variant="caption">{t('character.skillLoadoutHint')}</AppText>
        {error ? <InlineFeedback tone="danger" message={error} /> : null}

        <View style={styles.category}>
          <AppText variant="label">{t('character.skillCategory.adventure')}</AppText>
          {adventureSkills.length === 0 ? (
            <AppText variant="caption">{t('character.skillEmpty')}</AppText>
          ) : (
            adventureSkills.map((skill) => {
              const owned = ownedSkill(unlocked, skill.id);
              const open = !!owned;
              return (
                <View key={skill.id} style={[styles.row, open ? styles.equipped : styles.locked]}>
                  <View style={styles.copy}>
                    <AppText variant="heading" color={open ? colors.ivory : colors.muted}>
                      {t(`skills.${skill.id}.name`)}
                    </AppText>
                    <AppText variant="caption" color={open ? colors.gold : colors.faint}>
                      {open
                        ? t(`skills.${skill.id}.effect`)
                        : t('character.adventureSealed', {
                            level: formatNumber(skill.requiredLevel ?? 1),
                          })}
                    </AppText>
                  </View>
                  <AppText variant="caption" color={open ? colors.sage : colors.faint}>
                    {open ? t('character.open') : t('character.skillLocked')}
                  </AppText>
                </View>
              );
            })
          )}
        </View>

        <View style={styles.category}>
          <AppText variant="label">{t('character.skillCategory.passive')}</AppText>
          {passives.length === 0 ? (
            <AppText variant="caption">{t('character.skillLoadoutEmpty')}</AppText>
          ) : (
            passives.map(({ row, skill }) => (
              <View key={skill.id} style={styles.row}>
                <View style={styles.copy}>
                  <AppText variant="heading">{t(`skills.${skill.id}.name`)}</AppText>
                  <AppText variant="caption">
                    {t('character.skillRankShort', { level: formatNumber(row.level) })}
                    {' · '}
                    {t(`skills.${skill.id}.effect`)}
                  </AppText>
                </View>
                <AppText variant="caption" color={colors.sage}>
                  {t('character.skillAlwaysOn')}
                </AppText>
              </View>
            ))
          )}
        </View>

        <View style={styles.category}>
          <AppText variant="label">{t('character.skillCategory.active')}</AppText>
          {actives.length === 0 ? (
            <AppText variant="caption">{t('character.skillLoadoutEmpty')}</AppText>
          ) : (
            actives.map(({ row, skill }) => {
              const equipped = equippedActiveIds.includes(skill.id);
              return (
                <View key={skill.id} style={[styles.row, equipped ? styles.equipped : null]}>
                  <View style={styles.copy}>
                    <AppText variant="heading">{t(`skills.${skill.id}.name`)}</AppText>
                    <AppText variant="caption">
                      {t('character.skillRankShort', { level: formatNumber(row.level) })}
                      {' · '}
                      {t(`skills.${skill.id}.effect`)}
                    </AppText>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={() => toggleActive(skill.id)}
                    style={styles.toggle}
                  >
                    <AppText variant="label" color={colors.gold}>
                      {equipped ? t('character.skillUnequip') : t('character.skillEquip')}
                    </AppText>
                  </Pressable>
                </View>
              );
            })
          )}
        </View>

        <View style={styles.category}>
          <AppText variant="label">{t('character.skillCategory.stat')}</AppText>
          {stats.length === 0 ? (
            <AppText variant="caption">{t('character.skillLoadoutEmpty')}</AppText>
          ) : (
            stats.map(({ row, skill }) => (
              <View key={skill.id} style={styles.row}>
                <View style={styles.copy}>
                  <AppText variant="heading">{t(`skills.${skill.id}.name`)}</AppText>
                  <AppText variant="caption">
                    {t('character.skillRankShort', { level: formatNumber(row.level) })}
                    {' · '}
                    {skill.statKey
                      ? t('character.statNodeEffect', {
                          stat: t(`stats.abbr.${skill.statKey}`),
                          value: formatNumber(skill.statPerRank * row.level),
                        })
                      : t(`skills.${skill.id}.effect`)}
                  </AppText>
                </View>
                <AppText variant="caption" color={colors.sage}>
                  {t('character.skillAlwaysOn')}
                </AppText>
              </View>
            ))
          )}
        </View>

        <Button
          label={t('character.openSkillTree')}
          onPress={() => router.push('/character/skills')}
        />
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  category: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.md,
    backgroundColor: colors.surfaceMuted,
  },
  equipped: {
    borderColor: colors.gold,
  },
  locked: {
    opacity: 0.85,
  },
  copy: {
    flex: 1,
    gap: spacing.xs,
    minWidth: 0,
  },
  toggle: {
    borderWidth: 1,
    borderColor: colors.gold,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
