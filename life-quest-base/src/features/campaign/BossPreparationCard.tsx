import { useEffect, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, View, type ImageStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Button, Panel, ProgressBar } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import { CHAPTER_ONE_BOSS_STAGE } from '@/domain/catalog/campaign';
import { getCampaignBossPreparation } from '@/domain/services/bossCombatService';
import { campaignActiveSkillIds } from '@/domain/services/combatService';
import type { CampaignProgress } from '@/domain/types';
import {
  BOSS_ANIMATIONS,
  BOSS_MAP_ASSETS,
  BOSS_UI_ASSETS,
  BOSS_VFX_ANIMATIONS,
  KNIGHT_ANIMATIONS,
} from '@/features/campaign/boss/bossAssets';
import { CHAPTER_1_STAGE_COUNT, storyItemMeta } from '@/features/campaign/boss/bossStateAdapter';
import { PixelSprite } from '@/features/campaign/boss/PixelSprite';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { usePlayerStore } from '@/stores/playerStore';
import { useSkillStore } from '@/stores/skillStore';
import { colors, radius, spacing } from '@/theme';

interface BossPreparationCardProps {
  progress: CampaignProgress;
  busy: boolean;
  variant?: 'road' | 'gate';
  overrideOwnedItemIds?: readonly string[];
  isDemoGate?: boolean;
  onToggleDemoRelics?: (fullRelics: boolean) => void;
  onFightCurrent: () => void;
  onCommenceGateBattle?: () => void;
  onOpenBossGatePreview?: () => void;
  onReplayStage: (stageIndex: number, unlockedCap: number) => void;
  onPracticeBossWithoutRelics: () => void;
  onEquipSkills: () => void;
}

const WEB_PIXEL_STYLE =
  Platform.OS === 'web'
    ? ({ imageRendering: 'pixelated' } as unknown as ImageStyle)
    : undefined;

export function BossPreparationCard({
  progress,
  busy,
  variant = 'road',
  overrideOwnedItemIds,
  isDemoGate = false,
  onToggleDemoRelics,
  onFightCurrent,
  onCommenceGateBattle,
  onOpenBossGatePreview,
  onReplayStage,
  onPracticeBossWithoutRelics,
  onEquipSkills,
}: BossPreparationCardProps) {
  const { t } = useTranslation();
  const { isMobile } = useLayoutMode();
  const character = usePlayerStore((state) => state.character);
  const equippedActiveIds = useSkillStore((state) => state.equippedActiveIds);
  const activeSkillIds = campaignActiveSkillIds(CHAPTER_ONE_BOSS_STAGE.chapterIndex, equippedActiveIds);

  const [previewPhase, setPreviewPhase] = useState<1 | 2>(1);

  const rawPrep = getCampaignBossPreparation(progress);
  const items = overrideOwnedItemIds
    ? rawPrep.items.map((item) => ({
        ...item,
        owned: overrideOwnedItemIds.includes(item.id),
      }))
    : rawPrep.items;
  const missingItemIds = items.filter((item) => !item.owned).map((item) => item.id);

  const bossCleared =
    progress.chapterIndex > 1 ||
    (progress.chapterIndex === 1 && progress.stagesCleared >= CHAPTER_1_STAGE_COUNT);
  const ch1UnlockedCount =
    progress.chapterIndex > 1
      ? CHAPTER_1_STAGE_COUNT
      : Math.min(progress.stagesCleared, CHAPTER_1_STAGE_COUNT);

  const ownedCount = items.filter((item) => item.owned).length;
  const totalCount = items.length;
  const missingCount = missingItemIds.length;
  const blockedByMissingItems =
    variant === 'road' && rawPrep.isNext && rawPrep.requiresStoryItems && missingCount > 0;

  // Animated map crossfade + aura pulse (ReduceMotion.Never so it always animates smoothly)
  const phase2MapOpacity = useSharedValue(0);
  const auraPulse = useSharedValue(1);

  useEffect(() => {
    phase2MapOpacity.value = withTiming(previewPhase === 2 ? 1 : 0, {
      duration: 420,
      reduceMotion: ReduceMotion.Never,
    });
  }, [previewPhase, phase2MapOpacity]);

  useEffect(() => {
    auraPulse.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 750, reduceMotion: ReduceMotion.Never }),
        withTiming(0.95, { duration: 750, reduceMotion: ReduceMotion.Never }),
      ),
      -1,
      true,
      undefined,
      ReduceMotion.Never,
    );
  }, [auraPulse]);

  const phase2OverlayStyle = useAnimatedStyle(() => ({
    opacity: phase2MapOpacity.value,
  }));

  const auraAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: auraPulse.value }],
  }));

  const statusBannerText =
    variant === 'gate'
      ? t('campaign.boss.prep.gateBadge')
      : bossCleared
        ? t('campaign.boss.prep.bossClearedBanner')
        : rawPrep.isNext
          ? t('campaign.boss.prep.bossNextBanner')
          : t('campaign.boss.prep.bossLockedBanner');

  const statusBannerColor =
    variant === 'gate'
      ? colors.goldBright
      : bossCleared
        ? colors.sage
        : rawPrep.isNext
          ? colors.goldBright
          : colors.parchmentDim;

  const bossMaxHp = CHAPTER_ONE_BOSS_STAGE.enemy.maxHp;
  const playerDisplayName = character?.name ?? t('campaign.combat.you');
  const playerLevel = character?.level ?? 1;

  return (
    <Panel style={[styles.rootPanel, variant === 'gate' || rawPrep.isNext ? styles.goldFrame : null]}>
      {/* TOP TITLE & DEMO PRESET SWITCHER */}
      <View style={styles.headerBar}>
        <View style={styles.headerCopy}>
          <View
            style={[
              styles.eyebrowBadge,
              variant === 'gate' || rawPrep.isNext
                ? styles.eyebrowActive
                : bossCleared
                  ? styles.eyebrowCleared
                  : styles.eyebrowMuted,
            ]}
          >
            <AppText variant="label" color={statusBannerColor}>
              {statusBannerText}
            </AppText>
          </View>
          <AppText variant="title" color={colors.ivory}>
            {t('campaign.boss.name')}
          </AppText>
          <AppText variant="caption" color={colors.gold}>
            {t('campaign.boss.prep.statsLine')}
          </AppText>
        </View>

        {variant === 'gate' && isDemoGate && onToggleDemoRelics ? (
          <View style={styles.presetSwitchRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => onToggleDemoRelics(true)}
              style={[
                styles.presetChip,
                missingCount === 0 ? styles.presetChipActive : null,
              ]}
            >
              <AppText
                variant="caption"
                color={missingCount === 0 ? colors.ink : colors.goldBright}
              >
                {t('campaign.boss.prep.gatePresetFull')}
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => onToggleDemoRelics(false)}
              style={[
                styles.presetChip,
                missingCount > 0 ? styles.presetChipWarnActive : null,
              ]}
            >
              <AppText
                variant="caption"
                color={missingCount > 0 ? colors.ivory : colors.parchmentDim}
              >
                {t('campaign.boss.prep.gatePresetMissing')}
              </AppText>
            </Pressable>
          </View>
        ) : null}
      </View>

      {/* CINEMATIC PIXEL-2D STAND-OFF DIORAMA */}
      <View style={[styles.dioramaFrame, previewPhase === 2 ? styles.dioramaFramePhase2 : null]}>
        <Image
          source={BOSS_MAP_ASSETS.phase1}
          resizeMode="cover"
          style={[styles.mapBg, WEB_PIXEL_STYLE]}
        />
        <Animated.Image
          source={BOSS_MAP_ASSETS.phase2}
          resizeMode="cover"
          style={[styles.mapBg, WEB_PIXEL_STYLE, phase2OverlayStyle]}
        />
        <View style={styles.dioramaVignette} pointerEvents="none" />

        {/* Diorama Top HUD: Pixel Boss HP Bar + Interactive Phase 1 / Phase 2 Inspector */}
        <View style={styles.dioramaTopRow}>
          <View style={styles.miniBossBarWrap}>
            <Image
              source={BOSS_UI_ASSETS.healthBarFull}
              resizeMode="contain"
              style={[styles.miniBossBarImg, WEB_PIXEL_STYLE]}
            />
            <AppText variant="caption" color={colors.ivory} style={styles.hpOverlayLabel}>
              {previewPhase === 1 ? `${bossMaxHp} / ${bossMaxHp} HP` : `≤ ${Math.floor(bossMaxHp / 2)} / ${bossMaxHp} HP`}
            </AppText>
          </View>

          <View style={styles.phaseToggleGroup}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setPreviewPhase(1)}
              style={[
                styles.phaseTab,
                previewPhase === 1 ? styles.phaseTabActiveP1 : null,
              ]}
            >
              <AppText
                variant="label"
                color={previewPhase === 1 ? colors.ink : colors.goldBright}
              >
                {t('campaign.boss.prep.phase1Tab')}
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setPreviewPhase(2)}
              style={[
                styles.phaseTab,
                previewPhase === 2 ? styles.phaseTabActiveP2 : null,
              ]}
            >
              <AppText
                variant="label"
                color={previewPhase === 2 ? colors.ivory : colors.parchmentDim}
              >
                {t('campaign.boss.prep.phase2Tab')}
              </AppText>
            </Pressable>
          </View>
        </View>

        {/* Stand-Off Floor: Live Knight vs VS Crest vs Live Boss */}
        <View style={styles.standoffFloor}>
          <View style={styles.fighterPedestal}>
            <View style={styles.groundShadow} />
            <PixelSprite
              frames={KNIGHT_ANIMATIONS.idle}
              scale={isMobile ? 1.15 : 1.35}
              fps={6}
              loop
            />
            <View style={styles.fighterPlate}>
              <AppText variant="label" color={colors.ivory} numberOfLines={1}>
                {playerDisplayName}
              </AppText>
              <AppText variant="caption" color={colors.sage}>
                {t('campaign.boss.prep.heroReadyTag', { level: String(playerLevel) })}
              </AppText>
            </View>
          </View>

          <View style={styles.vsDiamond}>
            <AppText variant="label" color={colors.goldBright}>
              ⚔️ {t('campaign.boss.prep.vsLabel')}
            </AppText>
          </View>

          <View style={styles.fighterPedestal}>
            <Animated.View
              pointerEvents="none"
              style={[
                previewPhase === 1 ? styles.shieldPreviewAura : styles.enragePreviewAura,
                auraAnimatedStyle,
              ]}
            />
            <View style={styles.groundShadowBoss} />
            <PixelSprite
              frames={
                previewPhase === 1 ? BOSS_ANIMATIONS.phase1Idle : BOSS_ANIMATIONS.phase2Idle
              }
              scale={isMobile ? 1.25 : 1.48}
              fps={5}
              loop
              flipX
            />
            {previewPhase === 2 ? (
              <View style={styles.bossFlameOverlay} pointerEvents="none">
                <PixelSprite frames={BOSS_VFX_ANIMATIONS.fireTrail} scale={1.15} fps={9} loop />
              </View>
            ) : null}
            <View
              style={[
                styles.fighterPlate,
                previewPhase === 2 ? styles.fighterPlateDanger : styles.fighterPlateBoss,
              ]}
            >
              <AppText variant="label" color={colors.goldBright} numberOfLines={1}>
                {t('campaign.boss.name')}
              </AppText>
              <AppText
                variant="caption"
                color={previewPhase === 2 ? '#FF9F8E' : colors.parchment}
              >
                {previewPhase === 1 ? '🛡️ −50% DMG' : '🔥 +5 ATK'}
              </AppText>
            </View>
          </View>
        </View>

        {/* Phase Mechanic Intel Callout Strip */}
        <View
          style={[
            styles.intelBanner,
            previewPhase === 2 ? styles.intelBannerP2 : styles.intelBannerP1,
          ]}
        >
          <AppText
            variant="label"
            color={previewPhase === 2 ? '#FFB4A8' : colors.goldBright}
          >
            {previewPhase === 1
              ? t('campaign.boss.prep.phase1IntelTitle')
              : t('campaign.boss.prep.phase2IntelTitle')}
          </AppText>
          <AppText variant="caption" color={colors.ivory}>
            {previewPhase === 1
              ? t('campaign.boss.prep.phase1IntelDesc')
              : t('campaign.boss.prep.phase2IntelDesc')}
          </AppText>
        </View>
      </View>

      {/* INTERACTIVE 5-STAGE ASHWOOD PROGRESSION TRAIL (Road Mode) */}
      {variant === 'road' ? (
        <View style={styles.sectionBlock}>
          <View style={styles.sectionTitleRow}>
            <AppText variant="label" color={colors.gold}>
              {t('campaign.boss.prep.stageRoadHeader')}
            </AppText>
            <AppText variant="caption" color={colors.parchmentDim}>
              {t('campaign.stageProgress', {
                cleared: String(ch1UnlockedCount),
                total: String(CHAPTER_1_STAGE_COUNT),
              })}
            </AppText>
          </View>

          <ProgressBar value={ch1UnlockedCount} max={CHAPTER_1_STAGE_COUNT} fill={colors.gold} />

          <View style={styles.stageTrackRow}>
            {[0, 1, 2, 3, 4].map((idx) => {
              const isCleared = idx < ch1UnlockedCount;
              const isCurrent = progress.chapterIndex === 1 && idx === progress.stagesCleared;
              const isBossNode = idx === CHAPTER_1_STAGE_COUNT - 1;
              const canTap = !busy && (isCleared || isCurrent || isBossNode);

              const relicSource = items.find((entry) => entry.sourceStageIndex === idx);
              const relicMeta = relicSource
                ? storyItemMeta(relicSource.id, relicSource.effect, t)
                : null;

              const iconSource = isBossNode
                ? BOSS_ANIMATIONS.phase1Idle[0].source
                : relicMeta
                  ? relicMeta.icon === 'pouch'
                    ? BOSS_UI_ASSETS.lootPouch
                    : BOSS_UI_ASSETS.counterScroll
                  : BOSS_UI_ASSETS.cultistAvatar;

              return (
                <Pressable
                  key={idx}
                  accessibilityRole="button"
                  disabled={!canTap}
                  onPress={() => {
                    if (isCurrent) {
                      onFightCurrent();
                    } else if (isCleared) {
                      onReplayStage(idx, ch1UnlockedCount);
                    } else if (isBossNode && onOpenBossGatePreview) {
                      onOpenBossGatePreview();
                    }
                  }}
                  style={({ pressed }) => [
                    styles.stageTile,
                    isCleared ? styles.stageTileCleared : null,
                    isCurrent ? styles.stageTileCurrent : null,
                    isBossNode && !isCleared ? styles.stageTileBoss : null,
                    pressed && canTap ? styles.stageTilePressed : null,
                  ]}
                >
                  <View style={styles.stageTileTop}>
                    <Image
                      source={iconSource}
                      resizeMode="contain"
                      style={[
                        styles.stageTileIcon,
                        !isCleared && !isCurrent && !isBossNode ? styles.lockedSprite : null,
                        WEB_PIXEL_STYLE,
                      ]}
                    />
                    <AppText
                      variant="label"
                      color={
                        isCurrent
                          ? colors.goldBright
                          : isCleared
                            ? colors.sage
                            : isBossNode
                              ? '#FF8A7A'
                              : colors.muted
                      }
                    >
                      {isBossNode
                        ? isCleared
                          ? t('campaign.boss.prep.stageNodeBossCleared')
                          : t('campaign.boss.prep.stageNodeBoss')
                        : isCleared
                          ? t('campaign.boss.prep.stageNodeCleared', { stage: String(idx + 1) })
                          : isCurrent
                            ? t('campaign.boss.prep.stageNodeCurrent', { stage: String(idx + 1) })
                            : t('campaign.boss.prep.stageNodeLocked', { stage: String(idx + 1) })}
                    </AppText>
                  </View>
                  {relicMeta ? (
                    <AppText
                      variant="caption"
                      color={relicSource?.owned ? colors.sage : colors.goldBright}
                      numberOfLines={1}
                    >
                      {relicSource?.owned ? '✓ ' : '★ '}
                      {relicMeta.name}
                    </AppText>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* 2 ORNATE STORY RELIC PEDESTAL SLOTS */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionTitleRow}>
          <AppText variant="label" color={colors.goldBright}>
            {t('campaign.boss.prep.relicsHeader', {
              owned: String(ownedCount),
              total: String(totalCount),
            })}
          </AppText>
          <AppText
            variant="label"
            color={missingCount === 0 ? colors.sage : colors.gold}
          >
            {Math.round((ownedCount / Math.max(1, totalCount)) * 100)}%
          </AppText>
        </View>

        <View style={isMobile ? styles.pedestalStack : styles.pedestalRow}>
          {items.map((item) => {
            const meta = storyItemMeta(item.id, item.effect, t);
            const sourceStageNum = item.sourceStageIndex + 1;
            const targetPhase: 1 | 2 = item.effect === 'break-shield' ? 1 : 2;
            const isSelectedPhase = previewPhase === targetPhase;
            const canPlaySourceNow =
              !busy &&
              !item.owned &&
              ((variant === 'road' &&
                progress.chapterIndex === 1 &&
                progress.stagesCleared >= item.sourceStageIndex) ||
                variant === 'gate');

            return (
              <View
                key={item.id}
                style={[
                  styles.pedestalCard,
                  item.owned ? styles.pedestalOwned : styles.pedestalMissing,
                  isSelectedPhase ? styles.pedestalFocused : null,
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setPreviewPhase(targetPhase)}
                  style={styles.pedestalDetails}
                >
                  {/* Top Socket + Title */}
                  <View style={styles.pedestalHeader}>
                    <View
                      style={[
                        styles.pedestalSocket,
                        item.owned ? styles.socketOwned : styles.socketMissing,
                      ]}
                    >
                      <Image
                        source={
                          meta.icon === 'pouch'
                            ? BOSS_UI_ASSETS.lootPouch
                            : BOSS_UI_ASSETS.counterScroll
                        }
                        resizeMode="contain"
                        style={[
                          styles.pedestalSprite,
                          !item.owned ? styles.lockedSprite : null,
                          WEB_PIXEL_STYLE,
                        ]}
                      />
                    </View>

                    <View style={styles.pedestalTitleCol}>
                      <View
                        style={[
                          styles.ownershipPill,
                          item.owned ? styles.ownershipOwned : styles.ownershipMissing,
                        ]}
                      >
                        <AppText
                          variant="caption"
                          color={item.owned ? colors.ink : colors.goldBright}
                        >
                          {item.owned
                            ? t('campaign.boss.prep.ownedBadge')
                            : t('campaign.boss.prep.missingBadge', {
                                stage: String(sourceStageNum),
                              })}
                        </AppText>
                      </View>
                      <AppText
                        variant="heading"
                        color={item.owned ? colors.ivory : colors.parchmentDim}
                      >
                        {meta.name}
                      </AppText>
                    </View>
                  </View>

                  {/* Direct Boss Weakness Link Strip */}
                  <View
                    style={[
                      styles.counterLinkBox,
                      targetPhase === 2 ? styles.counterLinkP2 : styles.counterLinkP1,
                    ]}
                  >
                    <AppText
                      variant="label"
                      color={targetPhase === 2 ? '#FFB4A8' : colors.goldBright}
                    >
                      🎯 {t('campaign.boss.prep.counterLinkLabel')} · {meta.weaknessTag}
                    </AppText>
                    <AppText variant="caption" color={colors.ivory}>
                      {meta.description}
                    </AppText>
                  </View>

                  {/* Story Lore */}
                  <AppText variant="caption" color={colors.parchmentDim} style={styles.loreQuote}>
                    “{meta.lore}”
                  </AppText>
                </Pressable>

                {!item.owned && canPlaySourceNow ? (
                  <Button
                    tone="secondary"
                    label={t('campaign.boss.prep.collectStageBtn', {
                      stage: String(sourceStageNum),
                    })}
                    onPress={() => {
                      if (variant === 'road' && progress.stagesCleared === item.sourceStageIndex) {
                        onFightCurrent();
                      } else {
                        onReplayStage(item.sourceStageIndex, Math.max(ch1UnlockedCount, item.sourceStageIndex + 1));
                      }
                    }}
                    disabled={busy}
                  />
                ) : null}
              </View>
            );
          })}
        </View>

        {/* Tactical Readiness Meter */}
        <View
          style={[
            styles.readinessBanner,
            missingCount === 0 ? styles.readinessBannerReady : styles.readinessBannerWarn,
          ]}
        >
          <View style={styles.readinessTopRow}>
            <AppText variant="label" color={missingCount === 0 ? colors.sage : colors.goldBright}>
              {t('campaign.boss.prep.readinessLabel')}
            </AppText>
            <AppText variant="label" color={colors.ivory}>
              {ownedCount} / {totalCount}
            </AppText>
          </View>
          <ProgressBar
            value={ownedCount}
            max={Math.max(1, totalCount)}
            fill={missingCount === 0 ? colors.sage : colors.danger}
          />
          <AppText
            variant="caption"
            color={missingCount === 0 ? colors.parchment : '#FFD2CE'}
          >
            {missingCount === 0
              ? `✓ ${t('campaign.boss.prep.readyAllRelics')}`
              : blockedByMissingItems
                ? `🔒 ${t('campaign.boss.prep.missingBlockedWarn')}`
                : `⚠️ ${t('campaign.boss.prep.missingRelicsWarn', {
                    count: String(missingCount),
                  })}`}
          </AppText>
        </View>
      </View>

      {/* CHARACTER EQUIPPED LOADOUT STRIP */}
      <View style={styles.loadoutStrip}>
        <View style={styles.loadoutLeft}>
          <AppText variant="label" color={colors.gold}>
            {t('campaign.boss.prep.loadoutHeader')}
          </AppText>
          <View style={styles.skillChipWrap}>
            {activeSkillIds.map((skillId) => (
              <View key={skillId} style={styles.skillBadge}>
                <AppText variant="caption" color={colors.goldBright}>
                  ⚡ {t(`skills.${skillId}.name`, { defaultValue: skillId })}
                </AppText>
              </View>
            ))}
          </View>
        </View>
        {equippedActiveIds.length === 0 ? (
          <Button
            tone="secondary"
            label={t('campaign.boss.prep.equipSkillCta')}
            onPress={onEquipSkills}
            disabled={busy}
          />
        ) : null}
      </View>

      {/* PRIMARY ACTIONS */}
      {variant === 'gate' && onCommenceGateBattle ? (
        <View style={styles.ctaGroup}>
          <Button
            label={t('campaign.boss.prep.gateStartFightCta')}
            onPress={onCommenceGateBattle}
            disabled={busy}
          />
        </View>
      ) : (
        <View style={styles.ctaGroup}>
          {rawPrep.isNext ? (
            <Button
              label={busy ? t('campaign.opening') : t('campaign.boss.prep.fightBossCta')}
              onPress={onFightCurrent}
              disabled={busy || blockedByMissingItems}
            />
          ) : (
            <Button
              label={busy ? t('campaign.opening') : t('campaign.fightNext')}
              onPress={onFightCurrent}
              disabled={busy}
            />
          )}

          <View style={isMobile ? styles.secondaryCtaStack : styles.secondaryCtaRow}>
            {onOpenBossGatePreview && !rawPrep.isNext ? (
              <View style={styles.ctaFlex}>
                <Button
                  tone="secondary"
                  label={t('campaign.boss.prep.openBossBriefingCta')}
                  onPress={onOpenBossGatePreview}
                  disabled={busy}
                />
              </View>
            ) : null}
            <View style={styles.ctaFlex}>
              <Button
                tone="secondary"
                label={t('campaign.boss.prep.practiceMissingCta')}
                onPress={onPracticeBossWithoutRelics}
                disabled={busy}
              />
            </View>
          </View>
        </View>
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  rootPanel: {
    gap: spacing.md,
    backgroundColor: '#15130F',
  },
  goldFrame: {
    borderColor: colors.gold,
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  headerCopy: {
    gap: 3,
    flex: 1,
    minWidth: 200,
  },
  eyebrowBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.xs,
    borderWidth: 1,
    marginBottom: 2,
  },
  eyebrowActive: {
    backgroundColor: '#2D2110',
    borderColor: colors.gold,
  },
  eyebrowCleared: {
    backgroundColor: '#162316',
    borderColor: colors.sage,
  },
  eyebrowMuted: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.lineStrong,
  },
  presetSwitchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  presetChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.goldDeep,
    backgroundColor: colors.surfaceMuted,
  },
  presetChipActive: {
    backgroundColor: colors.goldBright,
    borderColor: colors.goldBright,
  },
  presetChipWarnActive: {
    backgroundColor: colors.danger,
    borderColor: '#FF8A7A',
  },
  dioramaFrame: {
    position: 'relative',
    borderWidth: 2,
    borderColor: colors.goldDeep,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.background,
    padding: spacing.md,
    gap: spacing.sm,
  },
  dioramaFramePhase2: {
    borderColor: colors.danger,
  },
  mapBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  dioramaVignette: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(11, 10, 8, 0.42)',
  },
  dioramaTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    zIndex: 4,
  },
  miniBossBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(15, 13, 10, 0.85)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  miniBossBarImg: {
    width: 132,
    height: 30,
  },
  hpOverlayLabel: {
    fontWeight: '600',
  },
  phaseToggleGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  phaseTab: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.goldDeep,
    backgroundColor: 'rgba(20, 17, 13, 0.9)',
  },
  phaseTabActiveP1: {
    backgroundColor: colors.goldBright,
    borderColor: colors.goldBright,
  },
  phaseTabActiveP2: {
    backgroundColor: colors.danger,
    borderColor: '#FF8A7A',
  },
  standoffFloor: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    minHeight: 195,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
    zIndex: 4,
  },
  fighterPedestal: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.xs,
    minWidth: 120,
  },
  groundShadow: {
    position: 'absolute',
    bottom: 42,
    width: 86,
    height: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
  },
  groundShadowBoss: {
    position: 'absolute',
    bottom: 42,
    width: 112,
    height: 16,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
  },
  shieldPreviewAura: {
    position: 'absolute',
    bottom: 44,
    width: 144,
    height: 144,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(232, 213, 163, 0.88)',
    backgroundColor: 'rgba(196, 164, 106, 0.18)',
  },
  enragePreviewAura: {
    position: 'absolute',
    bottom: 44,
    width: 148,
    height: 148,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(232, 106, 90, 0.9)',
    backgroundColor: 'rgba(168, 75, 66, 0.24)',
  },
  bossFlameOverlay: {
    position: 'absolute',
    bottom: 48,
  },
  fighterPlate: {
    backgroundColor: 'rgba(15, 13, 10, 0.92)',
    borderWidth: 1,
    borderColor: colors.goldDeep,
    borderRadius: radius.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    alignItems: 'center',
    minWidth: 118,
  },
  fighterPlateBoss: {
    borderColor: colors.gold,
  },
  fighterPlateDanger: {
    borderColor: '#FF8A7A',
    backgroundColor: 'rgba(42, 16, 14, 0.92)',
  },
  vsDiamond: {
    alignSelf: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    backgroundColor: 'rgba(20, 16, 12, 0.92)',
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: radius.xs,
  },
  intelBanner: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xs,
    borderWidth: 1,
    gap: 2,
    zIndex: 4,
  },
  intelBannerP1: {
    backgroundColor: 'rgba(36, 27, 13, 0.94)',
    borderColor: colors.gold,
  },
  intelBannerP2: {
    backgroundColor: 'rgba(52, 18, 15, 0.94)',
    borderColor: '#FF8A7A',
  },
  sectionBlock: {
    gap: spacing.sm,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stageTrackRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  stageTile: {
    flexGrow: 1,
    flexBasis: '18%',
    minWidth: 108,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.xs,
    padding: spacing.sm,
    gap: 4,
  },
  stageTileCleared: {
    borderColor: colors.goldDeep,
    backgroundColor: '#191813',
  },
  stageTileCurrent: {
    borderColor: colors.goldBright,
    backgroundColor: '#2B2112',
  },
  stageTileBoss: {
    borderColor: colors.danger,
    backgroundColor: '#241311',
  },
  stageTilePressed: {
    opacity: 0.85,
  },
  stageTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stageTileIcon: {
    width: 26,
    height: 26,
  },
  lockedSprite: {
    opacity: 0.35,
  },
  pedestalRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pedestalStack: {
    gap: spacing.sm,
  },
  pedestalCard: {
    flex: 1,
    borderRadius: radius.xs,
    borderWidth: 2,
    padding: spacing.md,
    gap: spacing.sm,
  },
  pedestalOwned: {
    backgroundColor: '#211A10',
    borderColor: colors.gold,
  },
  pedestalMissing: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.lineStrong,
  },
  pedestalFocused: {
    borderColor: colors.goldBright,
  },
  pedestalDetails: {
    gap: spacing.sm,
  },
  pedestalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pedestalSocket: {
    width: 58,
    height: 58,
    borderRadius: radius.xs,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  socketOwned: {
    backgroundColor: '#120F0A',
    borderColor: colors.goldBright,
  },
  socketMissing: {
    backgroundColor: colors.background,
    borderColor: colors.line,
  },
  pedestalSprite: {
    width: 42,
    height: 38,
  },
  pedestalTitleCol: {
    flex: 1,
    gap: 4,
  },
  ownershipPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  ownershipOwned: {
    backgroundColor: colors.goldBright,
  },
  ownershipMissing: {
    backgroundColor: '#2D2112',
    borderWidth: 1,
    borderColor: colors.goldDeep,
  },
  counterLinkBox: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
    borderWidth: 1,
    gap: 2,
  },
  counterLinkP1: {
    backgroundColor: '#2A2010',
    borderColor: colors.goldDeep,
  },
  counterLinkP2: {
    backgroundColor: '#2F1513',
    borderColor: colors.danger,
  },
  loreQuote: {
    fontStyle: 'italic',
  },
  readinessBanner: {
    padding: spacing.md,
    borderRadius: radius.xs,
    borderWidth: 1,
    gap: spacing.xs,
  },
  readinessBannerReady: {
    backgroundColor: '#152115',
    borderColor: colors.sage,
  },
  readinessBannerWarn: {
    backgroundColor: '#281713',
    borderColor: colors.danger,
  },
  readinessTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  loadoutStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.xs,
    padding: spacing.md,
  },
  loadoutLeft: {
    flex: 1,
    minWidth: 200,
    gap: spacing.xs,
  },
  skillChipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  skillBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.gold,
    backgroundColor: '#241D11',
  },
  ctaGroup: {
    gap: spacing.xs,
  },
  secondaryCtaRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  secondaryCtaStack: {
    gap: spacing.xs,
  },
  ctaFlex: {
    flex: 1,
  },
});
