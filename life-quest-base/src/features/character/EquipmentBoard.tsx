import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { InlineFeedback } from '@/components/ui/InlineFeedback';
import { Panel } from '@/components/ui/Panel';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { findCatalogItem } from '@/domain/catalog/items';
import { equippedItemId, ownsItem } from '@/domain/services/equipmentService';
import { EQUIPMENT_SLOTS, type EquipmentSlot, type PlayerInventory } from '@/domain/types';
import { equipmentErrorMessage, formatStatBonuses } from '@/features/equipment/itemText';
import { RARITY_COLOR } from '@/features/equipment/rarityColor';
import { equipItem } from '@/game/commands/equipItem';
import { unequipItem } from '@/game/commands/unequipItem';
import { useInventoryStore } from '@/stores/inventoryStore';
import { colors, spacing } from '@/theme';

export function EquipmentBoard() {
  const { t } = useTranslation();
  const inventory = useInventoryStore((state) => state.inventory);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!inventory) {
    return null;
  }

  const selected = selectedId ? findCatalogItem(selectedId) : undefined;
  const occupiedId = selected ? equippedItemId(inventory.equipment, selected.slot) : null;
  const replacing = selected !== undefined && occupiedId !== null && occupiedId !== selected.id;

  async function equip(itemId: string) {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const result = await equipItem(itemId);
      const name = t(`items.${result.itemId}.name`);
      setNotice(
        result.replacedItemId
          ? t('equipment.replaced', { name, previous: t(`items.${result.replacedItemId}.name`) })
          : t('equipment.equippedFeedback', { name }),
      );
      setSelectedId(result.itemId);
    } catch (caught) {
      setError(equipmentErrorMessage(caught, t));
    } finally {
      setBusy(false);
    }
  }

  async function unequip(slot: EquipmentSlot) {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const result = await unequipItem(slot);
      setNotice(t('equipment.unequipped', { name: t(`items.${result.itemId}.name`) }));
    } catch (caught) {
      setError(equipmentErrorMessage(caught, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.section}>
      <SectionHeader title={t('character.equipment')} />
      <InlineFeedback message={notice} />
      <InlineFeedback message={error} tone="danger" />
      <Panel>
        {EQUIPMENT_SLOTS.map((slot) => {
          const itemId = equippedItemId(inventory.equipment, slot);
          const item = itemId ? findCatalogItem(itemId) : undefined;
          return (
            <View key={slot} style={styles.slot}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (item) {
                    setSelectedId(item.id);
                  }
                }}
                style={({ pressed }) => [styles.slotCopy, pressed ? styles.pressed : null]}
              >
                <AppText variant="label">{t(`character.slots.${slot}`)}</AppText>
                <AppText variant="heading">{item ? t(`items.${item.id}.name`) : t('character.emptySlot')}</AppText>
                {item ? (
                  <AppText variant="caption" color={colors.goldBright}>
                    {formatStatBonuses(item.statBonuses, t)}
                  </AppText>
                ) : null}
              </Pressable>
              {item ? (
                <View style={styles.slotMeta}>
                  <Badge label={t(`rewards.rarities.${item.rarity}`)} color={RARITY_COLOR[item.rarity]} />
                  <Button
                    label={t('equipment.unequip')}
                    tone="secondary"
                    disabled={busy}
                    onPress={() => {
                      unequip(slot).catch(() => undefined);
                    }}
                  />
                </View>
              ) : null}
            </View>
          );
        })}
      </Panel>

      <SectionHeader title={t('equipment.inventory')} aside={String(inventory.entries.length)} />
      {inventory.entries.length === 0 ? (
        <Panel>
          <EmptyState icon="cube-outline" title={t('equipment.inventoryEmptyTitle')} message={t('equipment.inventoryEmptyMessage')} />
        </Panel>
      ) : (
        inventory.entries.map((entry) => {
          const item = findCatalogItem(entry.itemId);
          const equipped = item ? equippedItemId(inventory.equipment, item.slot) === item.id : false;
          const selectedRow = entry.itemId === selectedId;
          return (
            <Pressable
              key={entry.id}
              accessibilityRole="button"
              onPress={() => setSelectedId(entry.itemId)}
              style={({ pressed }) => [selectedRow ? styles.selected : null, pressed ? styles.pressed : null]}
            >
              <Panel>
                <View style={styles.titleRow}>
                  <AppText variant="heading" style={styles.name}>
                    {item ? t(`items.${item.id}.name`) : t('character.unknownItem')}
                  </AppText>
                  {item ? <Badge label={t(`rewards.rarities.${item.rarity}`)} color={RARITY_COLOR[item.rarity]} /> : null}
                </View>
                {item ? (
                  <>
                    <AppText variant="caption">
                      {equipped
                        ? t('equipment.slotLineEquipped', {
                            slot: t(`character.slots.${item.slot}`),
                            equipped: t('equipment.equipped'),
                          })
                        : t('equipment.slotLine', { slot: t(`character.slots.${item.slot}`) })}
                    </AppText>
                    <AppText variant="body" color={colors.goldBright}>
                      {formatStatBonuses(item.statBonuses, t)}
                    </AppText>
                  </>
                ) : null}
              </Panel>
            </Pressable>
          );
        })
      )}

      <Panel>
        {selected && ownsItem(inventory, selected.id) ? (
          <View style={styles.detail}>
            <AppText variant="label">{t('equipment.detail')}</AppText>
            <AppText variant="heading">{t(`items.${selected.id}.name`)}</AppText>
            <AppText variant="caption">{t(`items.${selected.id}.description`)}</AppText>
            <AppText variant="body" color={colors.goldBright}>
              {formatStatBonuses(selected.statBonuses, t)}
            </AppText>
            {replacing && occupiedId ? (
              <AppText variant="caption">{t('equipment.replaceHint', { name: t(`items.${occupiedId}.name`) })}</AppText>
            ) : null}
            {equippedItemId(inventory.equipment, selected.slot) === selected.id ? (
              <AppText variant="label" color={colors.sage}>
                {t('equipment.equipped')}
              </AppText>
            ) : (
              <Button
                label={replacing ? t('equipment.replace') : t('equipment.equip')}
                disabled={busy}
                onPress={() => {
                  equip(selected.id).catch(() => undefined);
                }}
              />
            )}
          </View>
        ) : (
          <AppText variant="caption">{t('equipment.selectHint')}</AppText>
        )}
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  slot: {
    gap: spacing.sm,
  },
  slotCopy: {
    gap: spacing.xs,
    minHeight: 44,
    justifyContent: 'center',
  },
  slotMeta: {
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  name: {
    flex: 1,
    flexShrink: 1,
  },
  selected: {
    borderWidth: 1,
    borderColor: colors.goldDeep,
  },
  pressed: {
    opacity: 0.72,
  },
  detail: {
    gap: spacing.sm,
  },
});
