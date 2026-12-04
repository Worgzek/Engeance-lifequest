import { Image, Platform, StyleSheet, View, type ImageStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Panel, ProgressBar } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import type {
  CampaignBattleRewards,
  CampaignBattleState,
  CampaignBattleSummary,
} from '@/domain/types';
import { BOSS_UI_ASSETS } from '@/features/campaign/boss/bossAssets';
import {
  CHAPTER_1_STAGE_COUNT,
  getChapter1CultistCount,
  storyItemMeta,
  type DroppedLootView,
} from '@/features/campaign/boss/bossStateAdapter';
import { colors, radius, spacing } from '@/theme';

interface BattleSummaryPanelProps {
  battle: CampaignBattleState;
  enemyName: string;
  isDemo: boolean;
  summary: CampaignBattleSummary | null;
  rewards: CampaignBattleRewards | null;
  earnedStoryItems: readonly string[];
  stageStoryDrop: DroppedLootView | null;
  demoDropPending: boolean;
  demoItemAlreadyOwned: boolean;
  hasNextDemoStage: boolean;
  inputLocked: boolean;
  onPickupDemoStageItem: () => void;
  onNextDemoStage: () => void;
  onFightNextRealStage: () => void;
  onReplayCurrentDemoStage: () => void;
  onReplaySourceStageForRelic: (sourceStageIndex: number) => void;
  onGoQuests: () => void;
  onReturnToRoad: () => void;
}

const WEB_PIXEL_STYLE =
  Platform.OS === 'web'
    ? ({ imageRendering: 'pixelated' } as unknown as ImageStyle)
    : undefined;

export function BattleSummaryPanel({
  battle,
  enemyName,
  isDemo,
  summary,
  rewards,
  earnedStoryItems,
  stageStoryDrop,
  demoDropPending,
  demoItemAlreadyOwned,
  hasNextDemoStage,
  inputLocked,
  onPickupDemoStageItem,
  onNextDemoStage,
  onFightNextRealStage,
  onReplayCurrentDemoStage,
  onReplaySourceStageForRelic,
  onGoQuests,
  onReturnToRoad,
}: BattleSummaryPanelProps) {
  const { t } = useTranslation();

  const outcome = battle.outcome;
  const hasBoss = Boolean(battle.boss);
  const stageNumber = battle.stageIndex + 1;
  const settlement = !isDemo ? summary?.settlement : null;
  const isSettlementPending = settlement === 'pending';
  const isSettlementUnconfirmed = settlement === 'unconfirmed';
  const refreshRequired =
    !isDemo && summary?.settlement === 'confirmed' && Boolean(summary.refreshRequired);

  // Story fragment unlocked upon Victory in Chapter 1
  const getVictoryStoryFragment = (): string => {
    if (hasBoss) {
      return t('campaign.boss.summary.storyBossFinale');
    }
    if (battle.chapterIndex === 1 && battle.stageIndex === 1) {
      return t('campaign.boss.summary.storyStage2');
    }
    if (battle.chapterIndex === 1 && battle.stageIndex === 3) {
      return t('campaign.boss.summary.storyStage4');
    }
    return t('campaign.boss.summary.storyGeneric');
  };

  // Controlled template-based Battle Chronicle for Boss Finale
  const getBossChronicle = (): string | null => {
    if (!battle.boss) {
      return null;
    }
    const usedItems = battle.boss.items.filter((item) => item.used);
    if (usedItems.length >= 2) {
      return t('campaign.boss.summary.chronicleFullCounter', {
        turns: String(battle.turn),
      });
    }
    if (usedItems.length === 1) {
      return t('campaign.boss.summary.chroniclePartialCounter', {
        turns: String(battle.turn),
        usedCount: '1',
      });
    }
    return t('campaign.boss.summary.chronicleBruteForce', {
      turns: String(battle.turn),
    });
  };

  // Smart failure diagnosis & missing relic target stage on Defeat
  const getDefeatDiagnosis = (): { message: string; missingSourceStage: number | null } => {
    const boss = battle.boss;
    if (!boss) {
      return {
        message: t('campaign.boss.summary.diagnosisCultist'),
        missingSourceStage: null,
      };
    }
    const missingItems = boss.items.filter((item) => !item.owned);
    if (missingItems.length > 0) {
      const names = missingItems
        .map((item) => storyItemMeta(item.id, item.effect, t).name)
        .join(' & ');
      return {
        message: t('campaign.boss.summary.diagnosisMissingRelics', { items: names }),
        missingSourceStage: missingItems[0]!.sourceStageIndex,
      };
    }
    const shieldItem = boss.items.find((item) => item.effect === 'break-shield');
    if (shieldItem && shieldItem.owned && !shieldItem.used && boss.shieldActive) {
      return {
        message: t('campaign.boss.summary.diagnosisUnusedShield'),
        missingSourceStage: null,
      };
    }
    const enrageItem = boss.items.find((item) => item.effect === 'suppress-enrage');
    if (enrageItem && enrageItem.owned && !enrageItem.used && boss.phase === 2) {
      return {
        message: t('campaign.boss.summary.diagnosisUnusedEnrage'),
        missingSourceStage: null,
      };
    }
    return {
      message: t('campaign.boss.summary.diagnosisNeedStats'),
      missingSourceStage: null,
    };
  };

  if (outcome === 'fled') {
    return (
      <Panel style={styles.fledPanel}>
        <View style={styles.badgeWrapFled}>
          <AppText variant="label" color={colors.gold}>
            🏃 {t('campaign.boss.summary.fledBadge')}
          </AppText>
        </View>
        <AppText variant="heading" color={colors.ivory}>
          {t('campaign.boss.summary.fledTitle')}
        </AppText>
        <AppText variant="caption" color={colors.parchmentDim}>
          {t('campaign.boss.summary.fledHint')}
        </AppText>
        <View style={styles.actionsStack}>
          {isDemo ? (
            <Button
              label={t('campaign.boss.combat.replayCurrentBtn')}
              onPress={onReplayCurrentDemoStage}
              disabled={inputLocked}
            />
          ) : null}
          <Button
            tone={isDemo ? 'secondary' : 'primary'}
            label={t('campaign.backToRoad')}
            onPress={onReturnToRoad}
            disabled={inputLocked}
          />
        </View>
      </Panel>
    );
  }

  if (outcome === 'defeat') {
    const diagnosis = getDefeatDiagnosis();
    const bossPhaseNum = battle.boss?.phase ?? 1;

    return (
      <Panel style={styles.defeatPanel}>
        <View style={styles.badgeWrapDefeat}>
          <AppText variant="label" color={colors.ivory}>
            💀 {t('campaign.boss.summary.defeatBadge')}
          </AppText>
        </View>

        <AppText variant="heading" color={colors.ivory}>
          {hasBoss
            ? t('campaign.boss.summary.bossDefeatTitle')
            : t('campaign.boss.summary.stageDefeatTitle', { stage: String(stageNumber) })}
        </AppText>

        {/* Enemy Surviving HP Bar */}
        <View style={styles.survivingHpBox}>
          <AppText variant="caption" color={colors.parchment}>
            {t('campaign.boss.summary.enemyHpLeft', {
              enemy: enemyName,
              hp: String(battle.enemy.hp),
              maxHp: String(battle.enemy.maxHp),
              phase: String(bossPhaseNum),
            })}
          </AppText>
          <ProgressBar value={battle.enemy.hp} max={battle.enemy.maxHp} fill={colors.danger} />
        </View>

        {/* Settlement / Gold Loss */}
        {isSettlementPending ? (
          <AppText variant="caption" color={colors.parchmentDim}>
            {t('campaign.boss.summary.settlementPending')}
          </AppText>
        ) : isSettlementUnconfirmed ? (
          <View style={styles.unconfirmedBox}>
            <AppText variant="caption" color={colors.ivory}>
              ⚠️ {t('campaign.boss.summary.settlementUnconfirmed')}
            </AppText>
          </View>
        ) : rewards && rewards.goldLost > 0 ? (
          <View style={styles.rewardPillsRow}>
            <View style={styles.lossPill}>
              <AppText variant="label" color={colors.danger}>
                {t('campaign.result.goldLost', { value: String(rewards.goldLost) })}
              </AppText>
            </View>
          </View>
        ) : null}

        {/* Smart Tactical Diagnosis */}
        <View style={styles.diagnosisBox}>
          <AppText variant="label" color={colors.goldBright}>
            {t('campaign.boss.summary.diagnosisHeader')}
          </AppText>
          <AppText variant="caption" color={colors.parchment}>
            {diagnosis.message}
          </AppText>
        </View>

        {/* Actionable Recovery CTAs */}
        <View style={styles.actionsStack}>
          {diagnosis.missingSourceStage !== null ? (
            <Button
              label={t('campaign.boss.summary.goCollectRelicCta', {
                stage: String(diagnosis.missingSourceStage + 1),
              })}
              onPress={() => onReplaySourceStageForRelic(diagnosis.missingSourceStage!)}
              disabled={inputLocked}
            />
          ) : null}
          {isDemo ? (
            <Button
              tone={diagnosis.missingSourceStage !== null ? 'secondary' : 'primary'}
              label={t('campaign.boss.combat.replayCurrentBtn')}
              onPress={onReplayCurrentDemoStage}
              disabled={inputLocked}
            />
          ) : null}
          <Button
            tone="secondary"
            label={t('campaign.boss.summary.goRealQuestsCta')}
            onPress={onGoQuests}
            disabled={inputLocked}
          />
          <Button
            tone="secondary"
            label={t('campaign.backToRoad')}
            onPress={onReturnToRoad}
            disabled={inputLocked}
          />
        </View>
      </Panel>
    );
  }

  // VICTORY STATE
  const chronicle = getBossChronicle();

  return (
    <Panel style={styles.victoryPanel}>
      <View style={styles.badgeWrapVictory}>
        <AppText variant="label" color={colors.ink}>
          🏆{' '}
          {hasBoss
            ? t('campaign.boss.summary.bossVictoryBadge')
            : t('campaign.boss.summary.stageVictoryBadge', { stage: String(stageNumber) })}
        </AppText>
      </View>

      <AppText variant="heading" color={colors.goldBright}>
        {hasBoss
          ? t('campaign.boss.summary.bossVictoryTitle')
          : t('campaign.boss.summary.stageVictoryTitle')}
      </AppText>

      {/* Unlocked Story Fragment */}
      <View style={styles.storyFragmentBox}>
        <AppText variant="label" color={colors.gold}>
          {t('campaign.boss.summary.storyUnlockedHeader')}
        </AppText>
        <AppText variant="caption" color={colors.parchment} style={styles.italicCopy}>
          “{getVictoryStoryFragment()}”
        </AppText>
      </View>

      {/* Controlled Boss Battle Chronicle */}
      {chronicle ? (
        <View style={styles.chronicleBox}>
          <AppText variant="label" color={colors.goldBright}>
            {t('campaign.boss.summary.chronicleHeader')}
          </AppText>
          <AppText variant="caption" color={colors.ivory}>
            {chronicle}
          </AppText>
        </View>
      ) : null}

      {/* Newly Earned Story Relic Showcase (Real Mode) */}
      {!isSettlementPending && !isSettlementUnconfirmed && earnedStoryItems.length > 0 ? (
        <View style={styles.earnedRelicCard}>
          <AppText variant="label" color={colors.goldBright}>
            {t('campaign.boss.summary.earnedRelicHeader')}
          </AppText>
          {earnedStoryItems.map((itemId) => {
            const meta = storyItemMeta(
              itemId,
              itemId === 'ch1-shield-counter' ? 'break-shield' : 'suppress-enrage',
              t,
            );
            return (
              <View key={itemId} style={styles.earnedRelicRow}>
                <Image
                  source={
                    meta.icon === 'pouch'
                      ? BOSS_UI_ASSETS.lootPouch
                      : BOSS_UI_ASSETS.counterScroll
                  }
                  resizeMode="contain"
                  style={[styles.earnedRelicImg, WEB_PIXEL_STYLE]}
                />
                <View style={styles.earnedRelicCopy}>
                  <AppText variant="label" color={colors.ivory}>
                    {meta.name}
                  </AppText>
                  <AppText variant="caption" color={colors.parchment}>
                    {meta.description}
                  </AppText>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* Settlement & Confirmed Rewards */}
      {isSettlementPending ? (
        <AppText variant="caption" color={colors.parchmentDim}>
          {t('campaign.boss.summary.settlementPending')}
        </AppText>
      ) : isSettlementUnconfirmed ? (
        <View style={styles.unconfirmedBox}>
          <AppText variant="caption" color={colors.ivory}>
            ⚠️ {t('campaign.boss.summary.settlementUnconfirmed')}
          </AppText>
        </View>
      ) : isDemo ? (
        <AppText variant="caption" color={colors.parchmentDim}>
          {t('campaign.boss.summary.demoRewardsTag')}
        </AppText>
      ) : rewards ? (
        <View style={styles.rewardsBox}>
          <AppText variant="label" color={colors.gold}>
            {t('campaign.boss.summary.rewardsHeader')}
          </AppText>
          <View style={styles.rewardPillsRow}>
            {rewards.experience > 0 ? (
              <View style={styles.rewardPill}>
                <AppText variant="label" color={colors.sage}>
                  {t('campaign.result.exp', { value: String(rewards.experience) })}
                </AppText>
              </View>
            ) : null}
            {rewards.gold > 0 ? (
              <View style={styles.rewardPill}>
                <AppText variant="label" color={colors.goldBright}>
                  {t('campaign.result.gold', { value: String(rewards.gold) })}
                </AppText>
              </View>
            ) : null}
            {rewards.lootItemId ? (
              <View style={styles.rewardPill}>
                <AppText variant="label" color={colors.ivory}>
                  {t('campaign.result.loot', {
                    item: t(`items.${rewards.lootItemId}.name`, {
                      defaultValue: rewards.lootItemId,
                    }),
                  })}
                </AppText>
              </View>
            ) : null}
          </View>
          {hasBoss ? (
            <AppText variant="caption" color={colors.parchmentDim}>
              {t('campaign.boss.summary.balanceProof')}
            </AppText>
          ) : null}
          {refreshRequired ? (
            <AppText variant="caption" color={colors.gold}>
              {t('campaign.boss.summary.settlementRefreshHint')}
            </AppText>
          ) : null}
        </View>
      ) : null}

      {/* Post-Victory Actions */}
      <View style={styles.actionsStack}>
        {isDemo && stageStoryDrop ? (
          <Button
            tone={demoDropPending ? 'primary' : 'secondary'}
            label={
              demoItemAlreadyOwned
                ? t('campaign.boss.combat.ownedRelicBtn', { name: stageStoryDrop.name })
                : t('campaign.boss.combat.pickupRelicBtn', {
                    icon: stageStoryDrop.icon === 'scroll' ? '📜' : '🎒',
                    name: stageStoryDrop.name,
                  })
            }
            onPress={onPickupDemoStageItem}
            disabled={!demoDropPending}
          />
        ) : null}

        {hasNextDemoStage ? (
          <Button
            tone={demoDropPending ? 'secondary' : 'primary'}
            label={
              battle.stageIndex + 1 === 4
                ? t('campaign.boss.combat.nextStageBossBtn')
                : t('campaign.boss.combat.nextStageCultistBtn', {
                    stage: String(battle.stageIndex + 2),
                    count: String(getChapter1CultistCount(battle.stageIndex + 1)),
                  })
            }
            onPress={onNextDemoStage}
            disabled={inputLocked}
          />
        ) : null}

        {!isDemo &&
        !isSettlementPending &&
        !isSettlementUnconfirmed &&
        battle.stageIndex < CHAPTER_1_STAGE_COUNT - 1 ? (
          <Button
            label={inputLocked ? t('campaign.opening') : t('campaign.fightNext')}
            onPress={onFightNextRealStage}
            disabled={inputLocked}
          />
        ) : null}

        {isDemo ? (
          <Button
            tone={hasNextDemoStage ? 'secondary' : 'primary'}
            label={t('campaign.boss.combat.replayCurrentBtn')}
            onPress={onReplayCurrentDemoStage}
            disabled={inputLocked}
          />
        ) : null}

        <Button
          tone={!isDemo && hasBoss ? 'primary' : 'secondary'}
          label={t('campaign.backToRoad')}
          onPress={onReturnToRoad}
          disabled={inputLocked}
        />
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  victoryPanel: {
    borderColor: colors.goldBright,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  defeatPanel: {
    borderColor: colors.danger,
    backgroundColor: '#1B1210',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  fledPanel: {
    borderColor: colors.lineStrong,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  badgeWrapVictory: {
    alignSelf: 'flex-start',
    backgroundColor: colors.goldBright,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.xs,
  },
  badgeWrapDefeat: {
    alignSelf: 'flex-start',
    backgroundColor: colors.danger,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.xs,
  },
  badgeWrapFled: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.goldDeep,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.xs,
  },
  storyFragmentBox: {
    backgroundColor: '#211B11',
    borderWidth: 1,
    borderColor: colors.goldDeep,
    borderRadius: radius.xs,
    padding: spacing.md,
    gap: spacing.xs,
  },
  italicCopy: {
    fontStyle: 'italic',
  },
  chronicleBox: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.xs,
    padding: spacing.md,
    gap: spacing.xs,
  },
  earnedRelicCard: {
    backgroundColor: '#261E11',
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: radius.xs,
    padding: spacing.md,
    gap: spacing.sm,
  },
  earnedRelicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  earnedRelicImg: {
    width: 44,
    height: 38,
  },
  earnedRelicCopy: {
    flex: 1,
    gap: 2,
  },
  rewardsBox: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.xs,
    padding: spacing.md,
    gap: spacing.xs,
  },
  rewardPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  rewardPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
  },
  lossPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: '#281412',
  },
  survivingHpBox: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.xs,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  diagnosisBox: {
    backgroundColor: '#281513',
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.xs,
    padding: spacing.md,
    gap: spacing.xs,
  },
  unconfirmedBox: {
    backgroundColor: '#381814',
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.xs,
    padding: spacing.md,
  },
  actionsStack: {
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
});
