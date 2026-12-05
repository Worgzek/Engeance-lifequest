import { Image, Platform, StyleSheet, View, type ImageStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Panel, ProgressBar } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import {
  campaignStageCount,
  findCampaignBossStage,
  findCampaignStage,
  getCampaignStageStoryItems,
} from '@/domain/catalog/campaign';
import { CAMPAIGN_STORY_FRAGMENTS, CAMPAIGN_STORY_PAINTINGS } from '@/domain/catalog/storyFragments';
import type {
  CampaignBattleRewards,
  CampaignBattleState,
  CampaignBattleSummary,
} from '@/domain/types';
import {
  BOSS_ANIMATIONS,
  BOSS_MAP_ASSETS,
  BOSS_UI_ASSETS,
  KNIGHT_ANIMATIONS,
} from '@/features/campaign/boss/bossAssets';
import {
  CH2_BOSS_ANIMATIONS,
  CH2_MAP_ASSETS,
  CH2_UI_ASSETS,
} from '@/features/campaign/boss/chapter2Assets';
import {
  CH3_BOSS_ANIMATIONS,
  CH3_MAP_ASSETS,
  CH3_UI_ASSETS,
} from '@/features/campaign/boss/chapter3Assets';
import { CHAPTER_2_STAGE_COUNT } from '@/features/campaign/boss/chapter2Config';
import {
  CHAPTER_1_STAGE_COUNT,
  getStageEnemyCount,
  storyItemMeta,
  type DroppedLootView,
} from '@/features/campaign/boss/bossStateAdapter';
import { ChapterThreeRoadPath } from '@/features/campaign/ChapterThreeRoadPath';
import { ChapterTwoRoadPath } from '@/features/campaign/ChapterTwoRoadPath';
import {
  PAINTING_ASSETS,
  PAINTING_ASPECT_RATIO,
} from '@/features/campaign/story/paintingAssets';
import { PixelSprite } from '@/features/campaign/boss/PixelSprite';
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
  onReplayChapter?: () => void;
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
  onReplayChapter,
  onReplaySourceStageForRelic,
  onGoQuests,
  onReturnToRoad,
}: BattleSummaryPanelProps) {
  const { t } = useTranslation();

  const outcome = battle.outcome;
  const hasBoss = Boolean(battle.boss);
  const isChapterOne = battle.chapterIndex === 1;
  const isChapterTwo = battle.chapterIndex === 2;
  const isChapterThree = battle.chapterIndex === 3;
  const chapterStageCount = campaignStageCount(battle.chapterIndex) || CHAPTER_1_STAGE_COUNT;
  const isChapterFinalStage = battle.stageIndex === chapterStageCount - 1;
  const confirmedVictory = !isDemo && outcome === 'victory' && summary?.settlement === 'confirmed' &&
    summary.outcome === 'victory' && summary.stageId === battle.stageId && summary.playerId === battle.playerId;
  const unlockedFragment = confirmedVictory && hasBoss
    ? CAMPAIGN_STORY_FRAGMENTS.find(({ chapterIndex }) => chapterIndex === battle.chapterIndex)
    : undefined;
  const nextStageIdx = battle.stageIndex + 1;
  const bossStage = findCampaignBossStage(battle.chapterIndex);
  const stage = findCampaignStage(battle.chapterIndex, battle.stageIndex);
  const ch2MapSource =
    stage?.mapKey === 'ancient_temple' || battle.stageIndex >= 9
      ? CH2_MAP_ASSETS.temple
      : CH2_MAP_ASSETS.desert;
  const ch3MapSource =
    stage?.mapKey === 'swamp_boss_arena' || battle.stageIndex >= 14
      ? CH3_MAP_ASSETS.bossArena
      : CH3_MAP_ASSETS.swamp;
  const stageNumber = battle.stageIndex + 1;
  const settlement = !isDemo ? summary?.settlement : null;
  const isSettlementPending = settlement === 'pending';
  const isSettlementUnconfirmed = settlement === 'unconfirmed';
  const refreshRequired =
    !isDemo && summary?.settlement === 'confirmed' && Boolean(summary.refreshRequired);
  const displayedStoryItemIds = isDemo && stageStoryDrop ? [stageStoryDrop.itemId] : earnedStoryItems;
  const displayedStoryItems = stage
    ? getCampaignStageStoryItems(stage).filter(({ id }) => displayedStoryItemIds.includes(id))
    : [];

  const usedRelicCount = battle.boss ? battle.boss.items.filter((i) => i.used).length : 0;
  const totalRelicCount = battle.boss ? battle.boss.items.length : 0;
  const hpPctLeft =
    battle.player.maxHp > 0
      ? Math.max(0, Math.round((battle.player.hp / battle.player.maxHp) * 100))
      : 0;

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

  const getBossChronicle = (): string | null => {
    if (!battle.boss || !isChapterOne) {
      return null;
    }
    if (usedRelicCount >= 2) {
      return t('campaign.boss.summary.chronicleFullCounter', {
        turns: String(battle.turn),
      });
    }
    if (usedRelicCount === 1) {
      return t('campaign.boss.summary.chroniclePartialCounter', {
        turns: String(battle.turn),
        usedCount: '1',
      });
    }
    return t('campaign.boss.summary.chronicleBruteForce', {
      turns: String(battle.turn),
    });
  };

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
    const diagnosis = isChapterTwo || isChapterThree ? null : getDefeatDiagnosis();
    const boss = battle.boss;
    const bossPhaseNum = boss?.phase ?? 1;
    const shieldCountered = boss && !boss.mechanic ? !boss.shieldActive : false;
    const enrageCountered = boss && !boss.mechanic ? boss.enrage === 'suppressed' : false;
    const fallenKnightFrame =
      KNIGHT_ANIMATIONS.death[KNIGHT_ANIMATIONS.death.length - 1] ?? KNIGHT_ANIMATIONS.death[0]!;

    return (
      <Panel style={styles.defeatPanel}>
        {/* Crimson Pixel-2D Defeat Diorama Header */}
        <View style={styles.defeatHeroBanner}>
          <Image
            source={isChapterThree ? ch3MapSource : isChapterTwo ? ch2MapSource : BOSS_MAP_ASSETS.phase2}
            resizeMode="cover"
            style={[styles.bannerBgImg, WEB_PIXEL_STYLE]}
          />
          <View style={styles.defeatVignette} />
          <View style={styles.bannerContent}>
            <View style={styles.bannerTextCol}>
              <View style={styles.badgeWrapDefeat}>
                <AppText variant="label" color={colors.ivory}>
                  💀 {t('campaign.boss.summary.defeatBadge')}
                </AppText>
              </View>
              <AppText variant="title" color={colors.ivory}>
                {hasBoss && isChapterOne
                  ? t('campaign.boss.summary.bossDefeatTitle')
                  : t('campaign.boss.summary.stageDefeatTitle', { stage: String(stageNumber) })}
              </AppText>
            </View>

            <View style={styles.defeatSpritesRow}>
              <Image
                source={fallenKnightFrame.source}
                resizeMode="contain"
                style={[styles.fallenKnightImg, WEB_PIXEL_STYLE]}
              />
              {hasBoss ? (
                <PixelSprite
                  frames={
                    isChapterThree
                      ? bossPhaseNum === 2
                        ? CH3_BOSS_ANIMATIONS.phase2Idle
                        : CH3_BOSS_ANIMATIONS.phase1Idle
                      : isChapterTwo
                        ? bossPhaseNum === 2
                          ? CH2_BOSS_ANIMATIONS.phase2Idle
                          : CH2_BOSS_ANIMATIONS.phase1Idle
                        : bossPhaseNum === 2 && boss?.enrage === 'active'
                          ? BOSS_ANIMATIONS.phase2Idle
                          : BOSS_ANIMATIONS.phase1Idle
                  }
                  scale={0.95}
                  fps={5}
                  loop
                  flipX
                />
              ) : null}
            </View>
          </View>
        </View>

        {/* Enemy Surviving HP Bar */}
        <View style={styles.survivingHpBox}>
          <AppText variant="label" color={colors.parchment}>
            {t('campaign.boss.summary.enemyHpLeft', {
              enemy: enemyName,
              hp: String(battle.enemy.hp),
              maxHp: String(battle.enemy.maxHp),
              phase: String(bossPhaseNum),
            })}
          </AppText>
          <ProgressBar value={battle.enemy.hp} max={battle.enemy.maxHp} fill={colors.danger} />
        </View>

        {/* Boss Mechanic Autopsy Checklist */}
        {boss && isChapterOne ? (
          <View style={styles.autopsyGrid}>
            <View
              style={[
                styles.autopsyChip,
                shieldCountered ? styles.autopsyPass : styles.autopsyFail,
              ]}
            >
              <AppText
                variant="caption"
                color={shieldCountered ? colors.sage : '#FFB4A8'}
              >
                {shieldCountered
                  ? t('campaign.boss.summary.autopsyShieldPass')
                  : t('campaign.boss.summary.autopsyShieldFail')}
              </AppText>
            </View>
            <View
              style={[
                styles.autopsyChip,
                enrageCountered ? styles.autopsyPass : styles.autopsyFail,
              ]}
            >
              <AppText
                variant="caption"
                color={enrageCountered ? colors.sage : '#FFB4A8'}
              >
                {enrageCountered
                  ? t('campaign.boss.summary.autopsyEnragePass')
                  : t('campaign.boss.summary.autopsyEnrageFail')}
              </AppText>
            </View>
          </View>
        ) : null}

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
              <AppText variant="label" color="#FF8A7A">
                {t('campaign.result.goldLost', { value: String(rewards.goldLost) })}
              </AppText>
            </View>
          </View>
        ) : null}

        {/* Smart Tactical Diagnosis */}
        {diagnosis ? (
          <View style={styles.diagnosisBox}>
            <AppText variant="label" color={colors.goldBright}>
              {t('campaign.boss.summary.diagnosisHeader')}
            </AppText>
            <AppText variant="caption" color={colors.ivory}>
              {diagnosis.message}
            </AppText>
          </View>
        ) : null}

        {/* Actionable Recovery CTAs */}
        <View style={styles.actionsStack}>
          {diagnosis?.missingSourceStage != null ? (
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
              tone={diagnosis?.missingSourceStage != null ? 'secondary' : 'primary'}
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
      {/* Golden Pixel-2D Victory Banner */}
      <View style={styles.victoryHeroBanner}>
        <Image
          source={isChapterThree ? ch3MapSource : isChapterTwo ? ch2MapSource : BOSS_MAP_ASSETS.phase1}
          resizeMode="cover"
          style={[styles.bannerBgImg, WEB_PIXEL_STYLE]}
        />
        <View style={styles.victoryVignette} />
        <View style={styles.bannerContent}>
          <View style={styles.bannerTextCol}>
            <View style={styles.badgeWrapVictory}>
              <AppText variant="label" color={colors.ink}>
                🏆{' '}
                {hasBoss && isChapterOne
                  ? t('campaign.boss.summary.bossVictoryBadge')
                  : t('campaign.boss.summary.stageVictoryBadge', { stage: String(stageNumber) })}
              </AppText>
            </View>
            <AppText variant="title" color={colors.goldBright}>
              {isChapterTwo || isChapterThree
                ? t('campaign.result.victory')
                : hasBoss
                  ? t('campaign.boss.summary.bossVictoryTitle')
                  : t('campaign.boss.summary.stageVictoryTitle')}
            </AppText>
          </View>
          <PixelSprite frames={KNIGHT_ANIMATIONS.idle} scale={1.15} fps={6} loop />
        </View>
      </View>

      {/* Battle Performance Stats Strip */}
      <View style={styles.metricsRow}>
        <View style={styles.metricTile}>
          <AppText variant="caption" color={colors.parchmentDim}>
            {t('campaign.boss.summary.statTurns')}
          </AppText>
          <AppText variant="stat" color={colors.goldBright}>
            {battle.turn}
          </AppText>
        </View>
        {hasBoss && isChapterOne ? (
          <View style={styles.metricTile}>
            <AppText variant="caption" color={colors.parchmentDim}>
              {t('campaign.boss.summary.statRelicsUsed')}
            </AppText>
            <AppText variant="stat" color={colors.sage}>
              {usedRelicCount}/{totalRelicCount}
            </AppText>
          </View>
        ) : null}
        <View style={styles.metricTile}>
          <AppText variant="caption" color={colors.parchmentDim}>
            {t('campaign.boss.summary.statHpLeft')}
          </AppText>
          <AppText variant="stat" color={colors.ivory}>
            {hpPctLeft}%
          </AppText>
        </View>
      </View>

      {/* Chapter 3 Road Lights Up +1 Notch on Every Stage Victory */}
      {isChapterThree && (isDemo || confirmedVictory) ? (
        <View style={styles.roadProgressCard}>
          <AppText variant="label" color={colors.goldBright}>
            {t('campaign.chapterThreeRoad.roadLitSummaryTitle', {
              lit: String(stageNumber),
              total: String(chapterStageCount),
            })}
          </AppText>
          <ChapterThreeRoadPath
            clearedCount={stageNumber}
            justLitIndex={stageNumber - 1}
            compact
            interactive={
              (isDemo && hasNextDemoStage) ||
              (!isDemo &&
                !isSettlementPending &&
                !isSettlementUnconfirmed &&
                battle.stageIndex < chapterStageCount - 1)
            }
            onPressRoad={
              isDemo && hasNextDemoStage
                ? onNextDemoStage
                : !isDemo &&
                    !isSettlementPending &&
                    !isSettlementUnconfirmed &&
                    battle.stageIndex < chapterStageCount - 1
                  ? onFightNextRealStage
                  : undefined
            }
          />
        </View>
      ) : null}

      {/* Chapter 2 Road Lights Up +1 Notch on Every Stage Victory */}
      {isChapterTwo && (isDemo || confirmedVictory) ? (
        <View style={styles.roadProgressCard}>
          <AppText variant="label" color={colors.goldBright}>
            {t('campaign.chapterTwoRoad.roadLitSummaryTitle', {
              lit: String(stageNumber),
              total: String(chapterStageCount),
            })}
          </AppText>
          <ChapterTwoRoadPath
            clearedCount={stageNumber}
            justLitIndex={stageNumber - 1}
            compact
            interactive={
              (isDemo && hasNextDemoStage) ||
              (!isDemo &&
                !isSettlementPending &&
                !isSettlementUnconfirmed &&
                battle.stageIndex < chapterStageCount - 1)
            }
            onPressRoad={
              isDemo && hasNextDemoStage
                ? onNextDemoStage
                : !isDemo &&
                    !isSettlementPending &&
                    !isSettlementUnconfirmed &&
                    battle.stageIndex < chapterStageCount - 1
                  ? onFightNextRealStage
                  : undefined
            }
          />
        </View>
      ) : null}

      {isChapterTwo ? (
        <View style={styles.storyFragmentBox}>
          <AppText variant="label" color={colors.gold}>
            {t('campaign.chapterTwoRoad.storyHeader', { stage: String(stageNumber) })}
          </AppText>
          <AppText variant="heading" color={colors.ivory}>
            {t(`campaign.chapterTwoRoad.stages.s${stageNumber}.title`)}
          </AppText>
          <AppText variant="caption" color={colors.parchment} style={styles.italicCopy}>
            “{t(`campaign.chapterTwoRoad.stages.s${stageNumber}.story`)}”
          </AppText>
        </View>
      ) : !isChapterThree ? (
        <View style={styles.storyFragmentBox}>
          <AppText variant="label" color={colors.gold}>
            {t('campaign.boss.summary.stageStoryHeader')}
          </AppText>
          <AppText variant="caption" color={colors.parchment} style={styles.italicCopy}>
            “{getVictoryStoryFragment()}”
          </AppText>
        </View>
      ) : null}

      {/* Painting Fragment Reclaimed on Chapter 1-3 Boss Defeat */}
      {unlockedFragment ? (
        <View style={styles.earnedRelicCard}>
          <AppText variant="label" color={colors.goldBright}>
            {t('campaign.painting.unlockToastTitle', {
              index: String(unlockedFragment.chapterIndex),
            })}
          </AppText>
          <AppText variant="caption" color={colors.parchment}>
            {t('campaign.painting.unlockToastBody', {
              index: String(unlockedFragment.chapterIndex),
            })}
          </AppText>
          <View style={styles.paintingPreviewFrame}>
            <Image
              source={PAINTING_ASSETS[CAMPAIGN_STORY_PAINTINGS[unlockedFragment.chapterIndex]]}
              resizeMode="contain"
              style={[styles.paintingPreviewImg, WEB_PIXEL_STYLE]}
            />
          </View>
          <AppText variant="heading" color={colors.ivory}>
            {t(`${unlockedFragment.localeKey}.title`)}
          </AppText>
          <AppText variant="caption" color={colors.gold}>
            {t(`${unlockedFragment.localeKey}.boss`)}
          </AppText>
          <AppText variant="caption" color={colors.parchment}>
            {t(`${unlockedFragment.localeKey}.story`)}
          </AppText>
          <AppText variant="caption" color={colors.goldBright} style={styles.italicCopy}>
            {t('campaign.painting.lastWordsLabel')}:{' '}
            {t(`${unlockedFragment.localeKey}.lastWords`)}
          </AppText>
          <AppText variant="caption" color="#FFB4A8">
            {t('campaign.painting.traceLabel')}:{' '}
            {t(`${unlockedFragment.localeKey}.trace`)}
          </AppText>
        </View>
      ) : null}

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

      {/* Newly Earned Story Relic Showcase (Real Mode OR Stage 2/4 Demo Drop) */}
      {!isSettlementPending && !isSettlementUnconfirmed && displayedStoryItems.length > 0 ? (
        <View style={styles.earnedRelicCard}>
          <AppText variant="label" color={colors.goldBright}>
            {t('campaign.boss.summary.earnedRelicHeader')}
          </AppText>
          {displayedStoryItems.map(({ id, effect }) => {
            const meta = storyItemMeta(id, effect, t);
            return (
              <View key={id} style={styles.earnedRelicRow}>
                {effect !== 'unlock-entry' ? (
                  <View style={styles.earnedRelicSocket}>
                    <Image
                      source={
                        meta.icon === 'pouch'
                          ? isChapterThree
                            ? CH3_UI_ASSETS.swampCharm
                            : isChapterTwo
                              ? CH2_UI_ASSETS.leatherPouch
                              : BOSS_UI_ASSETS.lootPouch
                          : BOSS_UI_ASSETS.counterScroll
                      }
                      resizeMode="contain"
                      style={[styles.earnedRelicImg, WEB_PIXEL_STYLE]}
                    />
                  </View>
                ) : null}
                <View style={styles.earnedRelicCopy}>
                  <AppText variant="heading" color={colors.ivory}>
                    {meta.name}
                  </AppText>
                  {meta.weaknessTag ? (
                    <AppText variant="caption" color={colors.goldBright}>
                      {meta.weaknessTag}
                    </AppText>
                  ) : null}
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
        <View style={styles.rewardsBox}>
          <AppText variant="caption" color={colors.parchmentDim}>
            {t('campaign.boss.summary.demoRewardsTag')}
          </AppText>
          {hasBoss && isChapterOne ? (
            <AppText variant="caption" color={colors.gold}>
              {t('campaign.boss.summary.balanceProof')}
            </AppText>
          ) : null}
        </View>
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
          {hasBoss && isChapterOne ? (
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
        {isDemo && stageStoryDrop && bossStage ? (
          <Button
            tone={demoDropPending ? 'primary' : 'secondary'}
            label={
              demoItemAlreadyOwned
                ? t('campaign.boss.combat.ownedRelicBtn', {
                    name: stageStoryDrop.name,
                    stage: String(bossStage.stageIndex + 1),
                  })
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
              nextStageIdx === chapterStageCount - 1
                ? isChapterTwo
                  ? t('campaign.boss.combat.nextStageBossNamed', {
                      stage: String(nextStageIdx + 1),
                      boss: t('campaign.enemies.temple_boss'),
                    })
                  : battle.chapterIndex >= 3
                    ? t('campaign.boss.combat.nextStageNamed', {
                        stage: String(nextStageIdx + 1),
                        enemy: t(findCampaignStage(battle.chapterIndex, nextStageIdx)?.enemy.nameKey ?? ''),
                      })
                    : t('campaign.boss.combat.nextStageBossBtn')
                : isChapterTwo
                  ? t('campaign.boss.combat.nextStageSimple', {
                      stage: String(nextStageIdx + 1),
                    })
                  : battle.chapterIndex >= 3
                    ? t('campaign.boss.combat.nextStageSimple', {
                        stage: String(nextStageIdx + 1),
                      })
                    : t('campaign.boss.combat.nextStageCultistBtn', {
                        stage: String(nextStageIdx + 1),
                        count: String(getStageEnemyCount(battle.chapterIndex, nextStageIdx)),
                      })
            }
            onPress={onNextDemoStage}
            disabled={inputLocked}
          />
        ) : null}

        {!isDemo &&
        !isSettlementPending &&
        !isSettlementUnconfirmed &&
        battle.stageIndex < chapterStageCount - 1 ? (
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

        {onReplayChapter && isChapterFinalStage ? (
          <Button
            tone="secondary"
            label={t('campaign.boss.combat.replayChapterFrom1', {
              chapter: String(battle.chapterIndex),
            })}
            onPress={onReplayChapter}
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
    backgroundColor: '#16130E',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  defeatPanel: {
    borderColor: colors.danger,
    backgroundColor: '#1A100F',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  fledPanel: {
    borderColor: colors.lineStrong,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  victoryHeroBanner: {
    position: 'relative',
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.gold,
    overflow: 'hidden',
    minHeight: 118,
    justifyContent: 'center',
  },
  defeatHeroBanner: {
    position: 'relative',
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.danger,
    overflow: 'hidden',
    minHeight: 118,
    justifyContent: 'center',
  },
  bannerBgImg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  victoryVignette: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(22, 18, 10, 0.76)',
  },
  defeatVignette: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(34, 12, 10, 0.78)',
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.md,
    zIndex: 2,
  },
  bannerTextCol: {
    flex: 1,
    gap: 6,
  },
  defeatSpritesRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  fallenKnightImg: {
    width: 68,
    height: 54,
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
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  metricTile: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  roadProgressCard: {
    gap: spacing.xs,
  },
  storyFragmentBox: {
    backgroundColor: '#221B11',
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: radius.xs,
    padding: spacing.md,
    gap: spacing.xs,
  },
  paintingPreviewFrame: {
    width: '100%',
    aspectRatio: PAINTING_ASPECT_RATIO,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.gold,
    overflow: 'hidden',
    backgroundColor: '#0D0B09',
  },
  paintingPreviewImg: {
    width: '100%',
    height: '100%',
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
    backgroundColor: '#251D10',
    borderWidth: 2,
    borderColor: colors.goldBright,
    borderRadius: radius.xs,
    padding: spacing.md,
    gap: spacing.sm,
  },
  earnedRelicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  earnedRelicSocket: {
    width: 56,
    height: 56,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  earnedRelicImg: {
    width: 42,
    height: 36,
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
    paddingVertical: 5,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.goldDeep,
    backgroundColor: colors.surface,
  },
  lossPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: '#2C1412',
  },
  survivingHpBox: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.xs,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  autopsyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  autopsyChip: {
    flexGrow: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
    borderWidth: 1,
  },
  autopsyPass: {
    backgroundColor: '#152215',
    borderColor: colors.sage,
  },
  autopsyFail: {
    backgroundColor: '#2C1412',
    borderColor: colors.danger,
  },
  diagnosisBox: {
    backgroundColor: '#261412',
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
  },
});
