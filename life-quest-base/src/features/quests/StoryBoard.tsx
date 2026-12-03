import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/Badge';
import { AppText } from '@/components/ui/AppText';
import { Panel } from '@/components/ui/Panel';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SectionHeader } from '@/components/ui/SectionHeader';
import {
  storyBoard,
  type StoryChapterView,
  type StoryObjectiveView,
} from '@/domain/services/systemQuestService';
import { formatNumber } from '@/lib/format';
import { useQuestStore } from '@/stores/questStore';
import { colors, spacing } from '@/theme';

export function StoryBoard() {
  const { t } = useTranslation();
  const quests = useQuestStore((state) => state.quests);
  const board = storyBoard(quests);
  /** Explicit open/close only. Defaults: available → open, completed/locked → closed. */
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});

  function isOpen(chapter: StoryChapterView): boolean {
    if (chapter.templateId in overrides) {
      return overrides[chapter.templateId]!;
    }
    return chapter.state === 'available';
  }

  function toggle(chapter: StoryChapterView) {
    const presently = isOpen(chapter);
    setOverrides((current) => ({ ...current, [chapter.templateId]: !presently }));
  }

  return (
    <View style={styles.section}>
      <SectionHeader title={t('quests.dashboard.story')} />
      {board.chapters.map((chapter) => {
        const title = t(`quests.catalog.${chapter.templateId}.title`);
        const recommended = board.recommendedTemplateId === chapter.templateId;
        const open = isOpen(chapter);
        const locked = chapter.state === 'locked';
        const completed = chapter.state === 'completed';

        return (
          <Panel key={chapter.templateId} style={locked ? styles.lockedPanel : undefined}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              onPress={() => toggle(chapter)}
              style={({ pressed }) => [styles.headerPress, pressed ? styles.pressed : null]}
            >
              <View style={styles.titleRow}>
                <View style={styles.titleCopy}>
                  <AppText variant="label">
                    {t('quests.story.chapter', { number: formatNumber(chapter.number) })}
                  </AppText>
                  <AppText variant="heading" color={locked ? colors.muted : colors.ivory}>
                    {title}
                  </AppText>
                </View>
                {recommended ? <Badge label={t('quests.story.recommended')} /> : null}
                {completed ? <Badge label={t('quests.recorded')} /> : null}
                {locked ? <Badge label={t('quests.story.locked')} /> : null}
                <Ionicons
                  name={open ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.gold}
                />
              </View>
            </Pressable>

            <ProgressBar max={Math.max(chapter.requiredTotal, 1)} value={chapter.requiredDone} />
            <AppText variant="caption">
              {t('quests.story.progress', {
                done: formatNumber(chapter.requiredDone),
                total: formatNumber(chapter.requiredTotal),
              })}
            </AppText>

            {locked && chapter.lockedBy ? (
              <AppText variant="caption" color={colors.faint}>
                {t('quests.story.lockedChapter', {
                  name: t(`quests.catalog.${chapter.lockedBy}.title`),
                })}
              </AppText>
            ) : null}

            {open ? (
              <View style={styles.body}>
                <AppText variant="caption">
                  {t(`quests.catalog.${chapter.templateId}.description`)}
                </AppText>
                {chapter.state === 'available' && recommended ? (
                  <StoryLink questId={chapter.questId} label={t('quests.story.close')} />
                ) : null}
                <View style={styles.objectives}>
                  {chapter.objectives.map((objective) => (
                    <ObjectiveRow
                      chapterLocked={locked}
                      key={objective.templateId}
                      objective={objective}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </Panel>
        );
      })}
    </View>
  );
}

function ObjectiveRow({
  objective,
  chapterLocked,
}: {
  objective: StoryObjectiveView;
  chapterLocked: boolean;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const title = t(`quests.catalog.${objective.templateId}.title`);
  const description = t(`quests.catalog.${objective.templateId}.description`);
  const locked = objective.state === 'locked';
  const body = (
    <View style={styles.objective}>
      <View style={styles.titleRow}>
        <AppText color={locked ? colors.muted : colors.ivory} style={styles.titleCopy}>
          {title}
        </AppText>
        {objective.recommended ? <Badge label={t('quests.story.recommended')} /> : null}
        <Badge label={objective.required ? t('quests.story.required') : t('quests.story.optional')} />
      </View>
      <AppText variant="caption">{description}</AppText>
      {objective.state === 'completed' ? (
        <AppText variant="caption" color={colors.sage}>
          {t('quests.recorded')}
        </AppText>
      ) : null}
      {locked && !chapterLocked && objective.lockedBy ? (
        <AppText variant="caption">
          {t('quests.story.lockedQuest', {
            name: t(`quests.catalog.${objective.lockedBy}.title`),
          })}
        </AppText>
      ) : null}
    </View>
  );

  if (!objective.questId || locked) {
    return body;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={() => {
        router.push(`/quest/${objective.questId}`);
      }}
      style={({ pressed }) => [pressed ? styles.pressed : null]}
    >
      {body}
    </Pressable>
  );
}

function StoryLink({ questId, label }: { questId: string | null; label: string }) {
  const router = useRouter();
  if (!questId) {
    return null;
  }
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        router.push(`/quest/${questId}`);
      }}
      style={({ pressed }) => [styles.link, pressed ? styles.pressed : null]}
    >
      <AppText variant="label" color={colors.gold}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  lockedPanel: {
    borderColor: colors.line,
    opacity: 0.92,
  },
  headerPress: {
    gap: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  titleCopy: {
    flexGrow: 1,
    flexShrink: 1,
  },
  body: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  objectives: {
    gap: spacing.md,
  },
  link: {
    minHeight: 44,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  objective: {
    gap: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: spacing.sm,
  },
});
