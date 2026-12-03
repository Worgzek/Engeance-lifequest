import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Panel } from '@/components/ui/Panel';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { EQUIPMENT_CATALOG } from '@/domain/catalog/items';
import { ownsItem } from '@/domain/services/equipmentService';
import { EQUIPMENT_SLOTS, type Player, type PlayerInventory } from '@/domain/types';
import { equipmentErrorMessage, formatStatBonuses } from '@/features/equipment/itemText';
import { RARITY_COLOR } from '@/features/equipment/rarityColor';
import { purchaseItem } from '@/game/commands/purchaseItem';
import { formatNumber } from '@/lib/format';
import { colors, spacing } from '@/theme';

interface EquipmentShopProps {
  player: Player;
  inventory: PlayerInventory;
}

export function EquipmentShop({ player, inventory }: EquipmentShopProps) {
  const { t } = useTranslation();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function buy(itemId: string) {
    setBusyId(itemId);
    setNotice(null);
    setError(null);
    try {
      await purchaseItem(itemId);
      setNotice(t('equipment.purchased', { name: t(`items.${itemId}.name`) }));
    } catch (caught) {
      setError(equipmentErrorMessage(caught, t));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <View style={styles.section}>
      <SectionHeader title={t('equipment.shopTitle')} aside={t('equipment.shopCount', { count: formatNumber(EQUIPMENT_CATALOG.length) })} />
      <AppText variant="caption">{t('equipment.shopCaption')}</AppText>
      <InlineFeedback message={notice} />
      <InlineFeedback message={error} tone="danger" />
      {EQUIPMENT_SLOTS.map((slot) => (
        <View key={slot} style={styles.group}>
          <AppText variant="label">{t(`character.slots.${slot}`)}</AppText>
          {EQUIPMENT_CATALOG.filter((item) => item.slot === slot).map((item) => {
            const owned = ownsItem(inventory, item.id);
            const short = player.gold < item.price;
            return (
              <Panel key={item.id}>
                <View style={styles.titleRow}>
                  <AppText variant="heading" style={styles.name}>
                    {t(`items.${item.id}.name`)}
                  </AppText>
                  <Badge label={t(`rewards.rarities.${item.rarity}`)} color={RARITY_COLOR[item.rarity]} />
                </View>
                <AppText variant="caption">{t(`items.${item.id}.description`)}</AppText>
                <AppText variant="body" color={colors.goldBright}>
                  {formatStatBonuses(item.statBonuses, t)}
                </AppText>
                {owned ? (
                  <AppText variant="label" color={colors.sage}>
                    {t('equipment.owned')}
                  </AppText>
                ) : (
                  <View style={styles.buy}>
                    {short ? (
                      <AppText variant="caption" color={colors.danger}>
                        {t('equipment.errors.gold_short')}
                      </AppText>
                    ) : null}
                    <Button
                      label={t('equipment.buy', { price: formatNumber(item.price) })}
                      disabled={busyId !== null || short}
                      onPress={() => {
                        buy(item.id).catch(() => undefined);
                      }}
                    />
                  </View>
                )}
              </Panel>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  group: {
    gap: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  name: {
    flex: 1,
  },
  buy: {
    gap: spacing.sm,
  },
});
