import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { DestinationHeader } from '@/components/layout/DestinationHeader';
import { CoinMark, Panel, Screen } from '@/components/ui';
import { AppText } from '@/components/ui/AppText';
import { EquipmentShop } from '@/features/rewards/EquipmentShop';
import { formatNumber } from '@/lib/format';
import { useInventoryStore } from '@/stores/inventoryStore';
import { usePlayerStore } from '@/stores/playerStore';
import { colors, spacing } from '@/theme';

export function RewardsScreen() {
  const { t } = useTranslation();
  const player = usePlayerStore((state) => state.player);
  const inventory = useInventoryStore((state) => state.inventory);

  if (!player || !inventory) {
    return (
      <Screen>
        <DestinationHeader
          eyebrow={t('rewards.eyebrow')}
          title={t('rewards.title')}
          subtitle={t('character.saveNotReady')}
        />
      </Screen>
    );
  }

  const vault = (
    <Panel style={styles.vault}>
      <AppText variant="label">{t('rewards.gold')}</AppText>
      <View
        style={styles.goldRow}
        accessibilityLabel={t('rewards.goldLabel', { amount: player.gold })}
      >
        <CoinMark />
        <AppText variant="display">{formatNumber(player.gold)}</AppText>
      </View>
      <AppText variant="caption">
        {t('rewards.earned', { amount: formatNumber(player.lifetimeGoldEarned) })}
      </AppText>
    </Panel>
  );

  return (
    <Screen>
      <DestinationHeader
        eyebrow={t('rewards.eyebrow')}
        title={t('rewards.title')}
        subtitle={t('rewards.subtitle')}
      />
      {vault}
      <EquipmentShop player={player} inventory={inventory} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  vault: {
    borderColor: colors.lineStrong,
  },
  goldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
});
