import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DestinationHeader } from '@/components/layout/DestinationHeader';
import { Button, Panel, ProgressBar, Screen } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import { CAMPAIGN_SKILL_MP_COST } from '@/domain/rules';
import type { CampaignAction } from '@/domain/types';
import { performCampaignAction } from '@/game/commands/performCampaignAction';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { useCampaignStore } from '@/stores/campaignStore';
import { useSkillStore } from '@/stores/skillStore';
import { colors, spacing } from '@/theme';

export function BattleScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { isMobile } = useLayoutMode();
  const battle = useCampaignStore((state) => state.battle);
  const rewards = useCampaignStore((state) => state.lastRewards);
  const equippedActiveIds = useSkillStore((state) => state.equippedActiveIds);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(
    equippedActiveIds[0] ?? null,
  );

  if (!battle) {
    return (
      <Screen>
        <DestinationHeader
          eyebrow={t('campaign.eyebrow')}
          title={t('campaign.battleTitle')}
          subtitle={t('campaign.errors.noBattle')}
        />
        <Button label={t('campaign.backToRoad')} onPress={() => router.replace('/campaign')} />
      </Screen>
    );
  }

  const ongoing = battle.outcome === 'ongoing';
  const enemyName = t(battle.enemy.nameKey);
  const canSkill = battle.player.mp >= CAMPAIGN_SKILL_MP_COST && equippedActiveIds.length > 0;
  const activeSkillId =
    selectedSkillId && equippedActiveIds.includes(selectedSkillId)
      ? selectedSkillId
      : (equippedActiveIds[0] ?? null);
  const skillLabel = activeSkillId
    ? t(`skills.${activeSkillId}.name`, { defaultValue: activeSkillId })
    : t('campaign.actions.noSkill');

  const act = async (action: CampaignAction, skillId?: string) => {
    setBusy(true);
    setError(null);
    try {
      await performCampaignAction(action, skillId);
    } catch (caught: unknown) {
      const message = caught instanceof Error ? caught.message : '';
      if (message === 'not_enough_mp') {
        setError(t('campaign.errors.notEnoughMp'));
      } else if (message === 'skill_equip_invalid') {
        setError(t('campaign.errors.noEquippedSkill'));
      } else {
        setError(t('campaign.errors.actionFailed'));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <DestinationHeader
        eyebrow={t('campaign.eyebrow')}
        title={t('campaign.battleTitle')}
        subtitle={t('campaign.battleSubtitle', {
          chapter: String(battle.chapterIndex),
          stage: String(battle.stageIndex + 1),
        })}
      />

      <View style={isMobile ? styles.fightersStack : styles.fightersRow}>
        <Panel style={[styles.panel, styles.fighterPanel]}>
          <AppText variant="label">{enemyName}</AppText>
          <ProgressBar value={battle.enemy.hp} max={battle.enemy.maxHp} />
          <AppText variant="caption">
            {t('campaign.hp', { current: String(battle.enemy.hp), max: String(battle.enemy.maxHp) })}
          </AppText>
        </Panel>

        <Panel style={[styles.panel, styles.fighterPanel]}>
          <AppText variant="label">{t('campaign.combat.you')}</AppText>
          <ProgressBar value={battle.player.hp} max={battle.player.maxHp} />
          <AppText variant="caption">
            {t('campaign.hp', { current: String(battle.player.hp), max: String(battle.player.maxHp) })}
          </AppText>
          <AppText variant="caption">
            {t('campaign.mp', { current: String(battle.player.mp), max: String(battle.player.maxMp) })}
          </AppText>
        </Panel>
      </View>

      <Panel style={styles.logPanel}>
        <ScrollView style={styles.log}>
          {battle.log.map((line, index) => (
            <AppText key={`${line}-${index}`} variant="caption" style={styles.logLine}>
              {t(line, { enemy: enemyName, skill: skillLabel })}
            </AppText>
          ))}
        </ScrollView>
      </Panel>

      {ongoing ? (
        <View style={styles.actions}>
          <Button label={t('campaign.actions.attack')} onPress={() => act('attack')} disabled={busy} />
          {equippedActiveIds.length > 1 ? (
            <View style={isMobile ? styles.skillPick : styles.skillPickRow}>
              {equippedActiveIds.map((id) => (
                <View key={id} style={isMobile ? undefined : styles.skillPickItem}>
                  <Button
                    tone={id === activeSkillId ? 'primary' : 'secondary'}
                    label={t(`skills.${id}.name`, { defaultValue: id })}
                    onPress={() => setSelectedSkillId(id)}
                    disabled={busy}
                  />
                </View>
              ))}
            </View>
          ) : null}
          <Button
            label={t('campaign.actions.skill', { skill: skillLabel })}
            onPress={() => act('skill', activeSkillId ?? undefined)}
            disabled={busy || !canSkill}
          />
          <Button label={t('campaign.actions.run')} onPress={() => act('run')} disabled={busy} />
        </View>
      ) : (
        <Panel style={styles.panel}>
          <AppText variant="heading">
            {battle.outcome === 'victory'
              ? t('campaign.result.victory')
              : battle.outcome === 'defeat'
                ? t('campaign.result.defeat')
                : t('campaign.result.fled')}
          </AppText>
          {rewards ? (
            <View style={styles.rewards}>
              {rewards.experience > 0 ? (
                <AppText variant="caption">
                  {t('campaign.result.exp', { value: String(rewards.experience) })}
                </AppText>
              ) : null}
              {rewards.gold > 0 ? (
                <AppText variant="caption">
                  {t('campaign.result.gold', { value: String(rewards.gold) })}
                </AppText>
              ) : null}
              {rewards.goldLost > 0 ? (
                <AppText variant="caption">
                  {t('campaign.result.goldLost', { value: String(rewards.goldLost) })}
                </AppText>
              ) : null}
              {rewards.lootItemId ? (
                <AppText variant="caption">
                  {t('campaign.result.loot', {
                    item: t(`items.${rewards.lootItemId}.name`, {
                      defaultValue: rewards.lootItemId,
                    }),
                  })}
                </AppText>
              ) : null}
            </View>
          ) : null}
          <Button
            label={t('campaign.backToRoad')}
            onPress={() => {
              useCampaignStore.getState().setBattle(null);
              router.replace('/campaign');
            }}
          />
        </Panel>
      )}

      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fightersStack: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  fightersRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  fighterPanel: {
    flex: 1,
    minWidth: 0,
    marginBottom: 0,
  },
  panel: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  logPanel: {
    marginBottom: spacing.md,
    maxHeight: 160,
  },
  log: {
    maxHeight: 140,
  },
  logLine: {
    marginBottom: spacing.xs,
  },
  actions: {
    gap: spacing.sm,
  },
  skillPick: {
    gap: spacing.xs,
  },
  skillPickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  skillPickItem: {
    flexGrow: 1,
    minWidth: 140,
  },
  rewards: {
    gap: spacing.xs,
    marginVertical: spacing.sm,
  },
});
