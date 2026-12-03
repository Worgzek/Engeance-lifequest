import { useLocalSearchParams } from 'expo-router';

import { QuestFormScreen } from '@/features/quests/QuestFormScreen';

export default function QuestEditRoute() {
  const params = useLocalSearchParams<{ id?: string }>();
  const questId = typeof params.id === 'string' ? params.id : null;
  return <QuestFormScreen questId={questId} />;
}
