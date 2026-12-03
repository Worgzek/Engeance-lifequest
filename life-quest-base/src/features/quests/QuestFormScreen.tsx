import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TextField } from '@/components/ui/TextField';
import { DomainError } from '@/domain/errors';
import { rewardForDifficulty } from '@/domain/services/rewardService';
import { recurrenceForType } from '@/domain/services/questService';
import {
  QUEST_CATEGORIES,
  QUEST_DIFFICULTIES,
  QUEST_TYPES,
  type QuestCategory,
  type QuestDifficulty,
  type QuestType,
} from '@/domain/types';
import { createQuestCommand, updateQuestCommand } from '@/game/commands/saveQuest';
import { formatNumber } from '@/lib/format';
import { useQuestStore } from '@/stores/questStore';
import { colors, spacing } from '@/theme';

interface QuestFormScreenProps {
  questId: string | null;
}

export function QuestFormScreen({ questId }: QuestFormScreenProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const quests = useQuestStore((state) => state.quests);
  const existing = questId ? (quests.find((quest) => quest.id === questId) ?? null) : null;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [questType, setQuestType] = useState<QuestType>(existing?.questType ?? 'side');
  const [difficulty, setDifficulty] = useState<QuestDifficulty>(existing?.difficulty ?? 'normal');
  const [category, setCategory] = useState<QuestCategory>(existing?.category ?? 'home');
  const [dueOn, setDueOn] = useState(existing?.dueOn ?? '');
  const [parentQuestId, setParentQuestId] = useState<string | null>(existing?.parentQuestId ?? null);
  const [required, setRequired] = useState(existing?.required ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const reward = rewardForDifficulty(difficulty);
  const mains = quests.filter(
    (quest) => quest.questType === 'main' && quest.status === 'active' && !quest.archivedAt && quest.id !== questId,
  );
  const recurrence = recurrenceForType(questType);

  const save = () => {
    if (saving) {
      return;
    }
    setSaving(true);
    setError(null);
    const draft = {
      title,
      description,
      category,
      difficulty,
      questType,
      parentQuestId: questType === 'side' ? parentQuestId : null,
      dueOn: dueOn.trim().length === 0 ? null : dueOn.trim(),
      required: questType === 'side' && parentQuestId ? required : false,
    };
    const action = existing ? updateQuestCommand(existing.id, draft) : createQuestCommand(draft);
    action
      .then(() => {
        router.back();
      })
      .catch((caught: unknown) => {
        const code = caught instanceof DomainError ? caught.message : 'generic';
        setError(t(`quests.validation.${code}`, { defaultValue: t('quests.validation.generic') }));
      })
      .finally(() => {
        setSaving(false);
      });
  };

  if (existing?.source === 'system') {
    return (
      <Screen width="form">
        <ScreenHeader
          eyebrow={t('quests.eyebrow')}
          subtitle={t('quests.form.systemLocked')}
          title={t('quests.form.editTitle')}
        />
        <Button label={t('onboarding.back')} onPress={() => router.back()} tone="secondary" />
      </Screen>
    );
  }

  return (
    <Screen width="form">
      <ScreenHeader
        eyebrow={t('quests.eyebrow')}
        subtitle={existing ? t('quests.form.editSubtitle') : t('quests.form.createSubtitle')}
        title={existing ? t('quests.form.editTitle') : t('quests.form.createTitle')}
      />
      <Panel>
        <TextField error={null} label={t('quests.form.title')} onChangeText={setTitle} value={title} />
        <TextField
          label={t('quests.form.description')}
          multiline
          onChangeText={setDescription}
          value={description}
        />
        <ChoiceGroup
          label={t('quests.form.type')}
          onSelect={(value) => {
            setQuestType(value);
            if (value !== 'side') {
              setParentQuestId(null);
            }
          }}
          options={QUEST_TYPES.map((value) => ({ id: value, label: t(`quests.types.${value}`) }))}
          selected={questType}
        />
        <ChoiceGroup
          label={t('quests.form.difficulty')}
          onSelect={setDifficulty}
          options={QUEST_DIFFICULTIES.map((value) => ({
            id: value,
            label: t(`quests.difficulties.${value}`),
          }))}
          selected={difficulty}
        />
        <ChoiceGroup
          label={t('quests.form.category')}
          onSelect={setCategory}
          options={QUEST_CATEGORIES.map((value) => ({
            id: value,
            label: t(`quests.categories.${value}`),
            icon: CATEGORY_ICONS[value],
          }))}
          selected={category}
        />
        <TextField
          label={t('quests.form.due')}
          onChangeText={setDueOn}
          placeholder={t('quests.form.duePlaceholder')}
          value={dueOn}
        />
        <View style={styles.block}>
          <AppText variant="label">{t('quests.form.recurrence')}</AppText>
          <AppText variant="caption">{t(`quests.recurrence.${recurrence}`)}</AppText>
        </View>
        {questType === 'side' ? (
          <ChoiceGroup
            label={t('quests.form.parent')}
            onSelect={(value) => {
              setParentQuestId(value === 'none' ? null : value);
            }}
            options={[
              { id: 'none', label: t('quests.form.noParent') },
              ...mains.map((quest) => ({ id: quest.id, label: quest.title })),
            ]}
            selected={parentQuestId ?? 'none'}
          />
        ) : null}
        {questType === 'side' && parentQuestId ? (
          <ChoiceGroup
            label={t('quests.form.subquest')}
            onSelect={(value) => {
              setRequired(value === 'required');
            }}
            options={[
              { id: 'required', label: t('quests.required') },
              { id: 'optional', label: t('quests.optional') },
            ]}
            selected={required ? 'required' : 'optional'}
          />
        ) : null}
        <View style={styles.block}>
          <AppText variant="label">{t('quests.form.preview')}</AppText>
          <AppText variant="heading">
            {t('quests.reward', {
              exp: formatNumber(reward.experience),
              gold: formatNumber(reward.gold),
              goldLabel: t('common.gold'),
            })}
          </AppText>
        </View>
        {error ? (
          <AppText variant="caption" color={colors.danger}>
            {error}
          </AppText>
        ) : null}
      </Panel>
      <View style={styles.actions}>
        <Button
          disabled={saving}
          label={saving ? t('quests.saving') : t('quests.save')}
          onPress={save}
        />
        <Button label={t('onboarding.back')} onPress={() => router.back()} tone="secondary" />
      </View>
    </Screen>
  );
}

const CATEGORY_ICONS = {
  health: 'heart-outline',
  fitness: 'barbell-outline',
  learning: 'book-outline',
  work: 'briefcase-outline',
  mindfulness: 'leaf-outline',
  social: 'people-outline',
  creative: 'color-palette-outline',
  exploration: 'compass-outline',
  home: 'home-outline',
} as const satisfies Record<QuestCategory, keyof typeof Ionicons.glyphMap>;

function ChoiceGroup<T extends string>({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: readonly { id: T; label: string; icon?: keyof typeof Ionicons.glyphMap }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={styles.block}>
      <AppText variant="label">{label}</AppText>
      <View style={styles.choices}>
        {options.map((option) => {
          const active = option.id === selected;
          return (
            <Pressable
              key={option.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                onSelect(option.id);
              }}
              style={[styles.choice, active ? styles.choiceSelected : null]}
            >
              {option.icon ? (
                <Ionicons
                  name={option.icon}
                  size={16}
                  color={active ? colors.ink : colors.goldBright}
                />
              ) : null}
              <AppText variant="caption" color={active ? colors.ink : colors.parchment}>
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacing.sm,
  },
  choices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  choice: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surfaceMuted,
  },
  choiceSelected: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  actions: {
    gap: spacing.sm,
  },
});
