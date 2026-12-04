import { Image, Platform, Pressable, StyleSheet, View, type ImageStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button, Panel } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import { getCampaignBossPreparation } from '@/domain/services/bossCombatService';
import type { CampaignProgress } from '@/domain/types';
import { BOSS_ANIMATIONS, BOSS_UI_ASSETS } from '@/features/campaign/boss/bossAssets';
import { CHAPTER_1_STAGE_COUNT, storyItemMeta } from '@/features/campaign/boss/bossStateAdapter';
import { useLayoutMode } from '@/layout/useLayoutMode';
import { useSkillStore } from '@/stores/skillStore';
import { colors, radius, spacing } from '@/theme';

interface BossPreparationCardProps {
  progress: CampaignProgress;
  busy: boolean;
  onFightCurrent: () => void;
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
  onFightCurrent,
  onReplayStage,
  onPracticeBossWithoutRelics,
  onEquipSkills,
}: BossPreparationCardProps) {
  const { t } = useTranslation();
  const { isMobile } = useLayoutMode();
  const equippedActiveIds = useSkillStore((state) => state.equippedActiveIds);

  const bossPrep = getCampaignBossPreparation(progress);
  const bossCleared = progress.chapterIndex > 1 || (progress.chapterIndex === 1 && progress.stagesCleared >= CHAPTER_1_STAGE_COUNT);
  const ch1UnlockedCount = progress.chapterIndex > 1
    ? CHAPTER_1_STAGE_COUNT
    : Math.min(progress.stagesCleared, CHAPTER_1_STAGE_COUNT);

  const ownedCount = bossPrep.items.filter((item) => item.owned).length;
  const totalCount = bossPrep.items.length;
  const missingCount = bossPrep.missingItemIds.length;
  const blockedByMissingItems = bossPrep.isNext && bossPrep.requiresStoryItems && missingCount > 0;

  const statusBannerText = bossCleared
    ? t('campaign.boss.prep.bossClearedBanner')
    : bossPrep.isNext
      ? t('campaign.boss.prep.bossNextBanner')
      : t('campaign.boss.prep.bossLockedBanner');

  const statusBannerColor = bossCleared
    ? colors.sage
    : bossPrep.isNext
      ? colors.goldBright
      : colors.parchmentDim;

  return (
    <Panel style={[styles.rootPanel, bossPrep.isNext ? styles.bossNextBorder : null]}>
      {/* Header Banner */}
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <AppText variant="label" color={colors.gold}>
            {t('campaign.boss.prep.eyebrow')}
          </AppText>
          <AppText variant="heading" color={colors.ivory}>
            {t('campaign.boss.name')}
          </AppText>
        </View>
        <View
          style={[
            styles.statusBadge,
            bossCleared
              ? styles.statusCleared
              : bossPrep.isNext
                ? styles.statusActive
                : styles.statusLocked,
          ]}
        >
          <AppText variant="caption" color={statusBannerColor}>
            {statusBannerText}
          </AppText>
        </View>
      </View>

      {/* Boss Pixel 2D Dossier */}
      <View style={[styles.dossierCard, isMobile ? styles.dossierStack : styles.dossierRow]}>
        <View style={styles.bossPortraitBox}>
          <Image
            source={BOSS_ANIMATIONS.phase1Idle[0].source}
            resizeMode="contain"
            style={[styles.bossPortrait, WEB_PIXEL_STYLE]}
          />
        </View>
        <View style={styles.dossierInfo}>
          <AppText variant="label" color={colors.goldBright}>
            {t('campaign.boss.prep.statsLine')}
          </AppText>
          <AppText variant="caption" color={colors.parchment}>
            {t('campaign.boss.prep.weaknessSummary')}
          </AppText>
        </View>
      </View>

      {/* Interactive 5-Stage Chapter 1 Road */}
      <View style={styles.sectionBlock}>
        <AppText variant="label" color={colors.gold}>
          {t('campaign.boss.prep.stageRoadHeader')}
        </AppText>
        <View style={styles.stageRoadRow}>
          {[0, 1, 2, 3, 4].map((idx) => {
            const isCleared = idx < ch1UnlockedCount;
            const isCurrent = progress.chapterIndex === 1 && idx === progress.stagesCleared;
            const isBossNode = idx === CHAPTER_1_STAGE_COUNT - 1;
            const canTap = !busy && (isCleared || isCurrent);

            const relicSource = bossPrep.items.find((entry) => entry.sourceStageIndex === idx);
            const relicMeta = relicSource ? storyItemMeta(relicSource.id, relicSource.effect, t) : null;

            const nodeTitle = isBossNode
              ? isCleared
                ? t('campaign.boss.prep.stageNodeBossCleared')
                : t('campaign.boss.prep.stageNodeBoss')
              : isCleared
                ? t('campaign.boss.prep.stageNodeCleared', { stage: String(idx + 1) })
                : isCurrent
                  ? t('campaign.boss.prep.stageNodeCurrent', { stage: String(idx + 1) })
                  : t('campaign.boss.prep.stageNodeLocked', { stage: String(idx + 1) });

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
                  }
                }}
                style={({ pressed }) => [
                  styles.stageNode,
                  isCleared ? styles.stageNodeCleared : null,
                  isCurrent ? styles.stageNodeCurrent : null,
                  isBossNode && !isCleared ? styles.stageNodeBoss : null,
                  !canTap ? styles.stageNodeDisabled : null,
                  pressed && canTap ? styles.stageNodePressed : null,
                ]}
              >
                <AppText
                  variant="label"
                  color={
                    isCurrent
                      ? colors.goldBright
                      : isCleared
                        ? colors.sage
                        : isBossNode
                          ? colors.danger
                          : colors.muted
                  }
                >
                  {nodeTitle}
                </AppText>
                {relicMeta ? (
                  <AppText
                    variant="caption"
                    color={relicSource?.owned ? colors.sage : colors.gold}
                    numberOfLines={1}
                  >
                    {relicMeta.icon === 'scroll' ? '📜 ' : '🎒 '}
                    {relicMeta.name}
                  </AppText>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Special Story Relics & Boss Weakness Link */}
      <View style={styles.sectionBlock}>
        <AppText variant="label" color={colors.goldBright}>
          {t('campaign.boss.prep.relicsHeader', {
            owned: String(ownedCount),
            total: String(totalCount),
          })}
        </AppText>

        <View style={isMobile ? styles.relicsStack : styles.relicsRow}>
          {bossPrep.items.map((item) => {
            const meta = storyItemMeta(item.id, item.effect, t);
            const sourceStageNumber = item.sourceStageIndex + 1;
            const canJumpToSource =
              !busy &&
              !item.owned &&
              progress.chapterIndex === 1 &&
              progress.stagesCleared === item.sourceStageIndex;

            return (
              <View
                key={item.id}
                style={[
                  styles.relicCard,
                  item.owned ? styles.relicCardOwned : styles.relicCardMissing,
                ]}
              >
                <View style={styles.relicTopRow}>
                  <View style={styles.relicIconFrame}>
                    <Image
                      source={
                        meta.icon === 'pouch'
                          ? BOSS_UI_ASSETS.lootPouch
                          : BOSS_UI_ASSETS.counterScroll
                      }
                      resizeMode="contain"
                      style={[
                        styles.relicIcon,
                        !item.owned ? styles.relicIconLocked : null,
                        WEB_PIXEL_STYLE,
                      ]}
                    />
                  </View>
                  <View style={styles.relicHeadCopy}>
                    <AppText variant="label" color={item.owned ? colors.ivory : colors.parchmentDim}>
                      {meta.name}
                    </AppText>
                    <View style={styles.relicTagsRow}>
                      <View
                        style={[
                          styles.miniPill,
                          item.owned ? styles.pillOwned : styles.pillMissing,
                        ]}
                      >
                        <AppText
                          variant="caption"
                          color={item.owned ? colors.sage : colors.goldBright}
                        >
                          {item.owned
                            ? t('campaign.boss.prep.ownedBadge')
                            : t('campaign.boss.prep.missingBadge', {
                                stage: String(sourceStageNumber),
                              })}
                        </AppText>
                      </View>
                      <View style={styles.miniPill}>
                        <AppText variant="caption" color={colors.gold}>
                          {meta.weaknessTag}
                        </AppText>
                      </View>
                    </View>
                  </View>
                </View>

                <AppText variant="caption" color={colors.parchment}>
                  {meta.description}
                </AppText>
                <AppText variant="caption" color={colors.parchmentDim} style={styles.loreItalic}>
                  “{meta.lore}”
                </AppText>

                {canJumpToSource ? (
                  <Button
                    tone="secondary"
                    label={t('campaign.boss.prep.collectStageBtn', {
                      stage: String(sourceStageNumber),
                    })}
                    onPress={onFightCurrent}
                    disabled={busy}
                  />
                ) : null}
              </View>
            );
          })}
        </View>

        {/* Readiness Callout */}
        <View
          style={[
            styles.readinessBox,
            missingCount === 0 ? styles.readinessReady : styles.readinessWarn,
          ]}
        >
          <AppText
            variant="caption"
            color={missingCount === 0 ? colors.sage : colors.goldBright}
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

      {/* Character Equipped Skill Loadout Check */}
      <View style={styles.loadoutBar}>
        <View style={styles.loadoutCopy}>
          <AppText variant="label" color={colors.gold}>
            {t('campaign.boss.prep.loadoutHeader')}
          </AppText>
          {equippedActiveIds.length > 0 ? (
            <View style={styles.skillChipsRow}>
              {equippedActiveIds.map((skillId) => (
                <View key={skillId} style={styles.skillChip}>
                  <AppText variant="caption" color={colors.goldBright}>
                    ⚡ {t(`skills.${skillId}.name`, { defaultValue: skillId })}
                  </AppText>
                </View>
              ))}
            </View>
          ) : (
            <AppText variant="caption" color={colors.danger}>
              {t('campaign.boss.prep.loadoutNoSkillWarn')}
            </AppText>
          )}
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

      {/* Finale Entry & Demo Missing-Relics Test Action */}
      <View style={styles.ctaStack}>
        {bossPrep.isNext ? (
          <Button
            label={busy ? t('campaign.opening') : t('campaign.boss.prep.fightBossCta')}
            onPress={onFightCurrent}
            disabled={busy || blockedByMissingItems}
          />
        ) : null}
        <Button
          tone="secondary"
          label={t('campaign.boss.prep.practiceMissingCta')}
          onPress={onPracticeBossWithoutRelics}
          disabled={busy}
        />
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  rootPanel: {
    gap: spacing.md,
  },
  bossNextBorder: {
    borderColor: colors.gold,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  headerCopy: {
    flex: 1,
    minWidth: 180,
    gap: 2,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
    borderWidth: 1,
  },
  statusCleared: {
    backgroundColor: '#162116',
    borderColor: colors.sage,
  },
  statusActive: {
    backgroundColor: '#2B2111',
    borderColor: colors.gold,
  },
  statusLocked: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.line,
  },
  dossierCard: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.xs,
    padding: spacing.md,
    gap: spacing.md,
  },
  dossierRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dossierStack: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  bossPortraitBox: {
    width: 84,
    height: 84,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.goldDeep,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  bossPortrait: {
    width: 74,
    height: 74,
  },
  dossierInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  sectionBlock: {
    gap: spacing.sm,
  },
  stageRoadRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  stageNode: {
    flexGrow: 1,
    minWidth: 112,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.xs,
    backgroundColor: colors.surfaceMuted,
    gap: 2,
  },
  stageNodeCleared: {
    borderColor: colors.goldDeep,
  },
  stageNodeCurrent: {
    backgroundColor: '#271E11',
    borderColor: colors.gold,
  },
  stageNodeBoss: {
    backgroundColor: '#221311',
    borderColor: colors.danger,
  },
  stageNodeDisabled: {
    opacity: 0.65,
  },
  stageNodePressed: {
    backgroundColor: colors.surface,
  },
  relicsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  relicsStack: {
    gap: spacing.sm,
  },
  relicCard: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderRadius: radius.xs,
    padding: spacing.md,
    gap: spacing.xs,
  },
  relicCardOwned: {
    borderColor: colors.gold,
  },
  relicCardMissing: {
    borderColor: colors.line,
  },
  relicTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  relicIconFrame: {
    width: 48,
    height: 48,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.goldDeep,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  relicIcon: {
    width: 36,
    height: 32,
  },
  relicIconLocked: {
    opacity: 0.4,
  },
  relicHeadCopy: {
    flex: 1,
    gap: 4,
  },
  relicTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  miniPill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
  },
  pillOwned: {
    borderColor: colors.sage,
    backgroundColor: '#162116',
  },
  pillMissing: {
    borderColor: colors.goldDeep,
    backgroundColor: '#261E12',
  },
  loreItalic: {
    fontStyle: 'italic',
  },
  readinessBox: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xs,
    borderWidth: 1,
  },
  readinessReady: {
    backgroundColor: '#152015',
    borderColor: colors.sage,
  },
  readinessWarn: {
    backgroundColor: '#261C10',
    borderColor: colors.goldDeep,
  },
  loadoutBar: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.xs,
    padding: spacing.md,
    gap: spacing.sm,
  },
  loadoutCopy: {
    gap: spacing.xs,
  },
  skillChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  skillChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.goldDeep,
    backgroundColor: colors.surface,
  },
  ctaStack: {
    gap: spacing.xs,
  },
});
