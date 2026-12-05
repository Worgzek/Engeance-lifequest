import { useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, View, type ImageStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Panel, ProgressBar } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import { CAMPAIGN_STORY_FRAGMENTS, type CampaignStoryProgress } from '@/domain/catalog/storyFragments';
import {
  PAINTING_ASSETS,
  PAINTING_ASPECT_RATIO,
  TOTAL_PAINTING_FRAGMENTS,
} from '@/features/campaign/story/paintingAssets';
import { colors, radius, spacing } from '@/theme';

interface StoryPaintingPanelProps {
  story: CampaignStoryProgress;
}

const WEB_PIXEL_STYLE =
  Platform.OS === 'web'
    ? ({ imageRendering: 'pixelated' } as unknown as ImageStyle)
    : undefined;

export function StoryPaintingPanel({ story }: StoryPaintingPanelProps) {
  const { t } = useTranslation();
  const initialSelected = story.fragments.at(-1)?.chapterIndex ?? 1;
  const [selectedPiece, setSelectedPiece] = useState<number>(initialSelected);

  const unlockedChapters: readonly number[] = story.fragments.map(({ chapterIndex }) => chapterIndex);
  const unlockedCount = unlockedChapters.length;
  const fragment = CAMPAIGN_STORY_FRAGMENTS.find(({ chapterIndex }) => chapterIndex === selectedPiece);
  const isSelectedActive = Boolean(fragment);
  const isSelectedUnlocked = unlockedChapters.includes(selectedPiece);
  const fragmentKey = fragment?.localeKey;

  return (
    <Panel style={styles.rootPanel}>
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <AppText variant="label" color={colors.gold}>
            {t('campaign.painting.eyebrow')}
          </AppText>
          <AppText variant="title" color={colors.ivory}>
            {t('campaign.painting.title')}
          </AppText>
          <AppText variant="caption" color={colors.parchmentDim}>
            {t('campaign.painting.subtitle')}
          </AppText>
        </View>
        <View style={styles.countBadge}>
          <AppText variant="label" color={colors.goldBright}>
            {unlockedCount} / {TOTAL_PAINTING_FRAGMENTS}
          </AppText>
        </View>
      </View>

      <View style={styles.progressWrap}>
        <AppText variant="caption" color={colors.parchment}>
          {t('campaign.painting.progressBadge', {
            unlocked: String(unlockedCount),
            total: String(TOTAL_PAINTING_FRAGMENTS),
          })}
        </AppText>
        <ProgressBar value={unlockedCount} max={TOTAL_PAINTING_FRAGMENTS} fill={colors.gold} />
      </View>

      <View style={styles.canvasFrame}>
        <Image
          source={PAINTING_ASSETS[story.artwork]}
          resizeMode="contain"
          style={[styles.canvasLayer, WEB_PIXEL_STYLE]}
        />
      </View>

      <View style={styles.tabsRow}>
        {[1, 2, 3, 4, 5].map((pieceIdx) => {
          const isUpcoming = pieceIdx > 3;
          const isUnlocked = unlockedChapters.includes(pieceIdx);
          const isSelected = selectedPiece === pieceIdx;
          return (
            <Pressable
              key={pieceIdx}
              accessibilityRole="button"
              onPress={() => setSelectedPiece(pieceIdx)}
              style={[
                styles.pieceChip,
                isUnlocked ? styles.pieceChipUnlocked : styles.pieceChipLocked,
                isSelected ? styles.pieceChipSelected : null,
              ]}
            >
              <AppText
                variant="label"
                color={
                  isSelected
                    ? colors.ink
                    : isUnlocked
                      ? colors.goldBright
                      : isUpcoming
                        ? colors.faint
                        : colors.parchmentDim
                }
              >
                {t('campaign.painting.tabLabel', { index: String(pieceIdx) })}{' '}
                {isUnlocked ? '✓' : '🔒'}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <View
        style={[
          styles.loreBox,
          isSelectedUnlocked ? styles.loreBoxUnlocked : styles.loreBoxLocked,
        ]}
      >
        {isSelectedActive && isSelectedUnlocked ? (
          <>
            <View style={styles.loreHeaderRow}>
              <AppText variant="heading" color={colors.goldBright} style={styles.loreTitle}>
                {t(`${fragmentKey}.title`)}
              </AppText>
              <View style={styles.statusTagUnlocked}>
                <AppText variant="caption" color={colors.ink}>
                  {t('campaign.painting.unlockedBadge')}
                </AppText>
              </View>
            </View>
            <AppText variant="label" color={colors.gold}>
              {t(`${fragmentKey}.boss`)}
            </AppText>
            <AppText variant="body" color={colors.ivory}>
              {t(`${fragmentKey}.story`)}
            </AppText>
            <View style={styles.quoteBlock}>
              <AppText variant="label" color={colors.goldBright}>
                {t('campaign.painting.lastWordsLabel')}
              </AppText>
              <AppText variant="caption" color={colors.parchment} style={styles.italicText}>
                {t(`${fragmentKey}.lastWords`)}
              </AppText>
            </View>
            <View style={styles.traceBlock}>
              <AppText variant="label" color={colors.danger}>
                {t('campaign.painting.traceLabel')}
              </AppText>
              <AppText variant="caption" color={colors.ivory}>
                {t(`${fragmentKey}.trace`)}
              </AppText>
            </View>
          </>
        ) : (
          <>
            <View style={styles.loreHeaderRow}>
              <AppText variant="heading" color={colors.parchmentDim} style={styles.loreTitle}>
                {t('campaign.painting.lockedTitle', { index: String(selectedPiece) })}
              </AppText>
              <View style={styles.statusTagLocked}>
                <AppText variant="caption" color={colors.parchmentDim}>
                  {isSelectedActive
                    ? t('campaign.painting.lockedBadge')
                    : t('campaign.painting.upcomingBadge')}
                </AppText>
              </View>
            </View>
            <AppText variant="caption" color={colors.parchmentDim}>
              {isSelectedActive
                ? t('campaign.painting.lockedBody', { index: String(selectedPiece) })
                : t('campaign.painting.upcomingBody')}
            </AppText>
          </>
        )}
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  rootPanel: {
    gap: spacing.md,
    backgroundColor: '#15130F',
    borderColor: colors.goldDeep,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  countBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.gold,
    backgroundColor: '#2B2111',
  },
  progressWrap: {
    gap: 4,
  },
  canvasFrame: {
    position: 'relative',
    width: '100%',
    aspectRatio: PAINTING_ASPECT_RATIO,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.goldDeep,
    overflow: 'hidden',
    backgroundColor: '#0D0B09',
  },
  canvasLayer: {
    width: '100%',
    height: '100%',
  },
  tabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  pieceChip: {
    flexGrow: 1,
    minWidth: 78,
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
    borderWidth: 1,
  },
  pieceChipUnlocked: {
    backgroundColor: '#251D10',
    borderColor: colors.gold,
  },
  pieceChipLocked: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.lineStrong,
  },
  pieceChipSelected: {
    backgroundColor: colors.goldBright,
    borderColor: colors.goldBright,
  },
  loreBox: {
    borderRadius: radius.xs,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  loreBoxUnlocked: {
    backgroundColor: '#1D1810',
    borderColor: colors.gold,
  },
  loreBoxLocked: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.lineStrong,
  },
  loreHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  loreTitle: {
    flex: 1,
  },
  statusTagUnlocked: {
    backgroundColor: colors.sage,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  statusTagLocked: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  quoteBlock: {
    backgroundColor: '#251D10',
    borderLeftWidth: 3,
    borderLeftColor: colors.gold,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: 2,
  },
  traceBlock: {
    backgroundColor: '#271514',
    borderLeftWidth: 3,
    borderLeftColor: colors.danger,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: 2,
  },
  italicText: {
    fontStyle: 'italic',
  },
});
