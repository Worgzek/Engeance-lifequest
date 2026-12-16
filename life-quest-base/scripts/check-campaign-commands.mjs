import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { state } from './fixtures/campaign-repositories.mjs';

const fixture = new URL('./fixtures/campaign-repositories.mjs', import.meta.url);
const src = new URL('../src/', import.meta.url);
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@/stores/authStore' || specifier.startsWith('@/data/repositories/') || specifier === '@/i18n') {
      return { shortCircuit: true, url: fixture.href };
    }
    if (specifier.startsWith('@/data/supabase/')) {
      throw new Error('The campaign command checks must use stubbed repositories.');
    }
    if (specifier.startsWith('@/')) {
      const path = specifier.slice(2);
      const file = new URL(path + '.ts', src);
      return nextResolve((existsSync(file) ? file : new URL(path + '/index.ts', src)).href, context);
    }
    return nextResolve(specifier, context);
  },
});
globalThis.fetch = async () => { throw new Error('Network is disabled in campaign command checks.'); };

const fromApp = (path) => import(new URL('../' + path, import.meta.url));
const { startCampaignBattle } = await fromApp('src/game/commands/startCampaignBattle.ts');
const { loadCampaignProgress } = await fromApp('src/game/commands/loadCampaignProgress.ts');
const { performCampaignAction, submitCampaignAction } = await fromApp('src/game/commands/performCampaignAction.ts');
const { useCampaignStore } = await fromApp('src/stores/campaignStore.ts');
const { usePlayerStore } = await fromApp('src/stores/playerStore.ts');
const { useSkillStore } = await fromApp('src/stores/skillStore.ts');
const { createBaseStats } = await fromApp('src/domain/services/statsService.ts');
const {
  availableCampaignStoryItems,
  createCampaignBossState,
  getCampaignBossPreparation,
} = await fromApp('src/domain/services/bossCombatService.ts');
const { CAMPAIGN_CHAPTERS, findCampaignBossStage, findCampaignStage, SWAMP_CHARM_ID } =
  await fromApp('src/domain/catalog/campaign.ts');
const { getCampaignStoryProgress } = await fromApp('src/domain/catalog/storyFragments.ts');
const { CAMPAIGN_SKILL_MP_COST } = await fromApp('src/domain/rules.ts');
const { resolveCampaignAction, startCampaignBattle: createBattle } = await fromApp('src/domain/services/combatService.ts');
const { createDemoBattleState, getStageStoryItemDrop, mapStoryItemsForUi, ownedIdsFromUnlockedStages, storyItemMeta } =
  await fromApp('src/features/campaign/boss/bossStateAdapter.ts');
const now = '2026-12-04T00:00:00Z';
const store = useCampaignStore.getState();
const initialProgress = { playerId: 'fixture-p', chapterIndex: 1, stagesCleared: 4, updatedAt: now };

async function reset(stagesCleared = 4, chapterIndex = 1) {
  store.setProgress(null);
  Object.assign(state, {
    activeUserId: initialProgress.playerId,
    player: { id: 'fixture-p', gold: 100, lifetimeGoldEarned: 100, onboardingCompleted: true },
    character: { id: 'fixture-c', playerId: 'fixture-p', level: 1, experience: 0, stats: createBaseStats(),
      classId: 'warrior', unspentStatPoints: 0, unspentSkillPoints: 0 },
    inventory: { playerId: 'fixture-p', entries: [],
      equipment: { playerId: 'fixture-p', weaponItemId: null, armorItemId: null, accessoryItemId: null } },
    progress: { ...initialProgress, chapterIndex, stagesCleared },
    calls: [],
    failCharacterSave: false,
    failRefresh: false,
  });
  usePlayerStore.getState().setProfile(state.player, state.character);
  useSkillStore.getState().setEquippedActiveIds(['power_strike']);
  return startCampaignBattle();
}
const status = () => useCampaignStore.getState().summary;
const makeKillable = (battle) => store.setBattle({ ...battle, enemy: { ...battle.enemy, hp: 1 } });
const makeFragile = (battle) => store.setBattle({ ...battle, player: { ...battle.player, hp: 1 } });

Math.random = () => 0.5;
const starting = await reset();
useSkillStore.getState().setEquippedActiveIds([]);
assert.deepEqual(await submitCampaignAction({type:'skill', skillId:'arcane_bolt'}),
  {accepted:false, reason:'skill_equip_invalid'});
useSkillStore.getState().setEquippedActiveIds(['power_strike']);
assert.deepEqual(await submitCampaignAction({type:'skill', skillId:'random'}), {accepted:false, reason:'skill_equip_invalid'});
assert.strictEqual(useCampaignStore.getState().battle, starting);
const first = submitCampaignAction({type:'use-item', itemId:starting.boss.items[0].id});
assert.deepEqual(await submitCampaignAction({type:'attack'}), {accepted:false, reason:'battle_busy'});
assert.equal((await first).battle.boss.shieldActive, false);
assert.deepEqual(await submitCampaignAction({type:'use-item', itemId:starting.boss.items[0].id}), {accepted:false, reason:'story_item_already_used'});
await performCampaignAction('skill', 'power_strike');
assert.deepEqual(state.calls, []);

const winBattle = await reset();
makeKillable(winBattle);
state.failRefresh = true;
const outcome = submitCampaignAction({type:'attack'});
assert.deepEqual(await submitCampaignAction({type:'attack'}), {accepted:false, reason:'battle_busy'});
assert.equal((await outcome).summary.settlement, 'confirmed');
assert.equal(status().refreshRequired, true);
assert.equal(status().rewards.gold, 3);
assert.equal(state.progress.chapterIndex, 2);
assert.deepEqual(state.calls.slice(0, 3), ['player', 'character', 'progress']);
assert.deepEqual(await submitCampaignAction({type:'attack'}), {accepted:false, reason:'battle_over'});

const itemStage = await reset(1);
makeKillable(itemStage);
const itemWin = await submitCampaignAction({type:'attack'});
assert.deepEqual(itemWin.summary.earnedStoryItemIds, ['ch1-shield-counter']);
assert.equal(state.progress.stagesCleared, 2);

const lossBattle = await reset();
makeFragile(lossBattle);
const loss = await submitCampaignAction({type:'attack'});
assert.equal(loss.summary.outcome, 'defeat');
assert.equal(loss.summary.rewards.goldLost, 18);
assert.equal(state.player.gold, 82);
assert.deepEqual(state.calls, ['player']);

await reset();
Math.random = () => 0.1;
const flee = await submitCampaignAction({type:'run'});
assert.equal(flee.summary.settlement, 'not-required');
assert.equal(flee.battle.outcome, 'fled');
assert.deepEqual(state.calls, []);

const partialBattle = await reset();
Math.random = () => 0.5;
makeKillable(partialBattle);
state.failCharacterSave = true;
const partial = await submitCampaignAction({type:'attack'});
assert.equal(partial.summary.settlement, 'unconfirmed');
assert.equal(partial.summary.rewards, null);
assert.equal(useCampaignStore.getState().lastRewards, null);
assert.deepEqual(state.calls, ['player','character']);
assert.deepEqual(await submitCampaignAction({type:'attack'}), {accepted:false, reason:'battle_over'});
store.setBattle(null);
await assert.rejects(startCampaignBattle(), {message:'campaign_settlement_unconfirmed'});

const staleBattle = await reset();
makeKillable(staleBattle);
state.progress = { ...initialProgress, chapterIndex: 2, stagesCleared: 0 };
assert.deepEqual(await submitCampaignAction({type:'attack'}), {accepted:false, reason:'campaign_stage_mismatch'});
assert.deepEqual(state.calls, []);
await reset();
state.player = { ...state.player, id: 'other-fixture-p' };
assert.deepEqual(await submitCampaignAction({type:'attack'}), {accepted:false, reason:'battle_stale'});
assert.deepEqual(state.calls, []);
async function dismissDuringSettlement(dismiss, failCharacterSave = false) {
  makeKillable(await reset());
  const reachedWrite = Promise.withResolvers();
  const releaseWrite = Promise.withResolvers();
  state.beforeCharacterSave = () => {
    reachedWrite.resolve();
    return releaseWrite.promise;
  };
  state.failCharacterSave = failCharacterSave;
  const turn = submitCampaignAction({ type: 'attack' });
  await reachedWrite.promise;
  assert.equal(status().settlement, 'pending');
  dismiss();
  releaseWrite.resolve();
  assert.deepEqual(await turn, { accepted: false, reason: 'battle_stale' });
  assert.equal(useCampaignStore.getState().battle, null);
  delete state.beforeCharacterSave;
}

await dismissDuringSettlement(() => store.setBattle(null), true);
assert.equal(status().settlement, 'unconfirmed');
assert.equal(useCampaignStore.getState().lastRewards, null);
await assert.rejects(startCampaignBattle(), { message: 'campaign_settlement_unconfirmed' });

await dismissDuringSettlement(() => store.setBattle(null));
assert.equal(status().settlement, 'confirmed');
assert.equal(useCampaignStore.getState().progress.chapterIndex, 2);
assert.equal((await startCampaignBattle()).stageId, 'campaign-ch2-st1');

await dismissDuringSettlement(() => store.setProgress({ ...initialProgress, playerId: 'different-user' }));
assert.equal(status(), null);
assert.equal(useCampaignStore.getState().progress.playerId, 'different-user');

console.log('Campaign command smoke passed, including dismissed-save failure and success, account switch, and stage restart.');

const legacyBattle = await reset();
makeKillable(legacyBattle);
state.failCharacterSave = true;
await assert.rejects(performCampaignAction('attack'), { message: 'campaign_settlement_unconfirmed' });
assert.equal(status().settlement, 'unconfirmed');
assert.equal(useCampaignStore.getState().battle.outcome, 'victory');
assert.equal(useCampaignStore.getState().lastRewards, null);

const invalidBattle = await reset();
assert.deepEqual(await submitCampaignAction({ type: 'unknown-action' }), { accepted: false, reason: 'campaign_action_invalid' });
assert.strictEqual(useCampaignStore.getState().battle, invalidBattle);

makeKillable(await reset());
const beforeReadFailure = useCampaignStore.getState().battle;
state.beforeProgressRead = () => { throw new Error('Simulated progress read failure'); };
assert.deepEqual(await submitCampaignAction({ type: 'attack' }), { accepted: false, reason: 'campaign_unavailable' });
assert.strictEqual(useCampaignStore.getState().battle, beforeReadFailure);
assert.equal(status(), null);
assert.deepEqual(state.calls, []);
delete state.beforeProgressRead;
assert.equal((await submitCampaignAction({ type: 'attack' })).summary.settlement, 'confirmed');

const newerPlayer = { ...state.player, id: 'different-user' };
const newerCharacter = { ...state.character, id: 'different-character', playerId: newerPlayer.id };
const switchUser = () => {
  state.activeUserId = newerPlayer.id;
  state.player = newerPlayer;
  state.character = newerCharacter;
  usePlayerStore.getState().setProfile(newerPlayer, newerCharacter);
};
const oldStartRead = Promise.withResolvers();
const releaseStart = Promise.withResolvers();
state.beforeProgressRead = () => {
  oldStartRead.resolve();
  return releaseStart.promise;
};
const staleStart = startCampaignBattle();
await oldStartRead.promise;
switchUser();
store.setProgress({ ...initialProgress, playerId: newerPlayer.id, stagesCleared: 0 });
releaseStart.resolve();
await assert.rejects(staleStart, { message: 'battle_stale' });
assert.equal(useCampaignStore.getState().progress.playerId, newerPlayer.id);
assert.equal(useCampaignStore.getState().battle, null);
delete state.beforeProgressRead;

await reset(9, 2);
const oldLoadRead = Promise.withResolvers();
const releaseLoad = Promise.withResolvers();
state.beforeProgressRead = () => {
  oldLoadRead.resolve();
  return releaseLoad.promise;
};
const staleLoad = loadCampaignProgress();
await oldLoadRead.promise;
switchUser();
const otherAccountProgress = { ...initialProgress, playerId: newerPlayer.id, stagesCleared: 0 };
store.setProgress(otherAccountProgress);
releaseLoad.resolve();
await assert.rejects(staleLoad, { message: 'battle_stale' });
assert.strictEqual(useCampaignStore.getState().progress, otherAccountProgress);
assert.equal(useCampaignStore.getState().battle, null);
delete state.beforeProgressRead;

makeKillable(await reset());
const oldVictoryWrite = Promise.withResolvers();
const releaseVictory = Promise.withResolvers();
state.beforeProgressSave = () => {
  oldVictoryWrite.resolve();
  return releaseVictory.promise;
};
const staleVictory = submitCampaignAction({ type: 'attack' });
await oldVictoryWrite.promise;
switchUser();
// The new profile can hydrate before the new campaign progress.
releaseVictory.resolve();
assert.deepEqual(await staleVictory, { accepted: false, reason: 'battle_stale' });
assert.equal(usePlayerStore.getState().player.id, newerPlayer.id);
assert.equal(useCampaignStore.getState().summary, null);
delete state.beforeProgressSave;
console.log('Review regressions passed: legacy save error, unknown action, pre-write failure and retry, and delayed commands across accounts.');

let fight = await reset(0);
let actions = 0;
const earned = [];
for (let stage = 1; stage <= 5; stage += 1) {
  assert.equal(fight.stageId, `campaign-ch1-st${stage}`);
  for (let turn = 0; turn < 30 && fight.outcome === 'ongoing'; turn += 1) {
    const item = availableCampaignStoryItems(fight)[0];
    const action = item ? { type: 'use-item', itemId: item.id } : { type: fight.player.mp >= 8 ? 'skill' : 'attack' };
    const result = await submitCampaignAction(action);
    assert.equal(result.accepted, true);
    fight = result.battle;
    actions += 1;
  }
  assert.equal(fight.outcome, 'victory');
  assert.equal(status().settlement, 'confirmed');
  earned.push(...status().earnedStoryItemIds);
  if (stage === 5) {
    assert.equal(fight.events.filter(({ type }) => type === 'story-item-used').length, 2);
    store.setProgress(null);
    const restored = await loadCampaignProgress();
    assert.deepEqual([restored.chapterIndex, restored.stagesCleared], [2, 0]);
  }
  fight = await startCampaignBattle();
}
assert.deepEqual(earned, ['ch1-shield-counter', 'ch1-enrage-counter']);
assert.equal(fight.stageId, 'campaign-ch2-st1');
assert.equal(fight.boss, null);
console.log(`Full Chapter 1 command playthrough passed: ${actions} actions, both counters earned, Chapter 2 opened.`);

const demo = createDemoBattleState({
  stageIndex: 4, ownedItemIds: earned, character: null, inventory: null, items: [], skills: [],
});
assert.equal(demo.stageId, 'campaign-ch1-st5');
assert.equal(demo.boss.shieldActive, true);
assert.deepEqual(mapStoryItemsForUi(demo.boss.items, new Set([earned[0]])).map(({ id, available }) => [id, available]),
  [[earned[0], true], [earned[1], false]]);

const roster = [
  'mummy', 'mummy', 'scorpion', 'mummy', 'elite_scorpion',
  'mummy', 'scorpion', 'scorpion', 'temple_guardian_mummy', 'temple_boss',
];
const templeStage = findCampaignBossStage(2);
const pouch = 'ch2-leather-pouch';
const key = 'ch2-golden-key';
const templePrep = (stagesCleared, chapterIndex = 2) =>
  getCampaignBossPreparation({ ...initialProgress, chapterIndex, stagesCleared }, templeStage);
assert.deepEqual(templePrep(4).missingItemIds, [pouch, key]);
assert.deepEqual(templePrep(5).missingItemIds, [key]);
assert.deepEqual(templePrep(8).missingRequiredItemIds, [key]);
assert.deepEqual(templePrep(9).requiredItemIds, [key]);
assert.deepEqual(templePrep(9).missingRequiredItemIds, []);
assert.equal(templePrep(9).isNext, true);
assert.deepEqual(templePrep(2, 3).missingItemIds, []);
assert.throws(() => createCampaignBossState(templeStage.boss, [pouch]), { message: 'boss_items_required' });
assert.deepEqual(createCampaignBossState(templeStage.boss, [key]).items.map(({ owned }) => owned), [false, true]);

const chapterTwoActions = [];
let bossStart;
for (const [index, encounterKey] of roster.entries()) {
  const stage = findCampaignStage(2, index);
  assert.equal(fight.stageId, `campaign-ch2-st${index + 1}`);
  assert.equal(stage.encounterKey, encounterKey);
  assert.equal(stage.mapKey, index === 9 ? 'ancient_temple' : 'desert');
  if (index === 9) {
    bossStart = fight;
    assert.deepEqual([fight.enemy.maxHp, fight.enemy.attack, fight.enemy.defense], [180, 18, 10]);
    assert.deepEqual(fight.boss.items.map(({ id, owned, used }) => [id, owned, used]), [
      [pouch, true, false], [key, true, false],
    ]);
    assert.deepEqual(mapStoryItemsForUi(fight.boss.items, new Set()).map(({ id, name }) => [id, name]),
      [[pouch, 'Leather Pouch']]);
    assert.equal(storyItemMeta(key, 'unlock-entry').name, 'Golden Key');
    assert.deepEqual(await submitCampaignAction({ type: 'use-item', itemId: key }),
      { accepted: false, reason: 'story_item_invalid' });
    assert.deepEqual(await submitCampaignAction({ type: 'use-item', itemId: pouch }),
      { accepted: false, reason: 'poison_inactive' });
  }
  let turns = 0;
  while (fight.outcome === 'ongoing' && turns < 30) {
    const item = availableCampaignStoryItems(fight)[0];
    const action = item ? { type: 'use-item', itemId: item.id } : { type: fight.player.mp >= 8 ? 'skill' : 'attack' };
    const result = await submitCampaignAction(action);
    assert.equal(result.accepted, true);
    fight = result.battle;
    turns += 1;
  }
  assert.equal(fight.outcome, 'victory', `Chapter 2 stage ${index + 1} after ${turns} actions`);
  assert.equal(status().settlement, 'confirmed');
  assert.deepEqual(status().earnedStoryItemIds, index === 4 ? [pouch] : index === 8 ? [key] : []);
  chapterTwoActions.push(turns);
  store.setProgress(null); // Rebuild ownership from persisted progress after each victory.
  fight = await startCampaignBattle();
}
assert.equal(fight.stageId, 'campaign-ch3-st1');
assert.equal(state.progress.chapterIndex, 3);
assert.equal(state.progress.stagesCleared, 0);
console.log(`Full Chapter 2 command playthrough passed: stage actions [${chapterTwoActions}], Chapter 3 opened.`);

const resolve = (battle, action = 'attack', roll = 0.5) =>
  resolveCampaignAction(battle, action, action === 'skill' ? 'power_strike' : null, 1, roll);
const usePouch = { type: 'use-item', itemId: pouch };
const eventsSince = (before, after) => after.events.slice(before.events.length);
const lowDamage = { ...bossStart, player: { ...bossStart.player, attack: 5, defense: 100 } };
const firstCounter = resolve(lowDamage);
const secondCounter = resolve(firstCounter, 'run', 0.99);
assert.equal(secondCounter.boss.phaseCounterattacks, 2);
assert.equal(secondCounter.boss.poison, null);
const poisoned = resolve(secondCounter);
assert.deepEqual(eventsSince(secondCounter, poisoned).map(({ type }) => type), ['player-hit', 'enemy-hit', 'poison-applied']);
assert.deepEqual(poisoned.boss.poison, { damagePerTurn: 3, turnsRemaining: 2 });
assert.equal(poisoned.events.at(-1).vfx, 'venom_droplet');
assert.deepEqual(poisoned.events.at(-1).poison, poisoned.boss.poison);
assert.deepEqual(availableCampaignStoryItems(poisoned).map(({ id }) => id), [pouch]);
const unownedPouch = {
  ...poisoned, boss: { ...poisoned.boss, items: createCampaignBossState(templeStage.boss, [key]).items },
};
assert.deepEqual(availableCampaignStoryItems(unownedPouch), []);
assert.throws(() => resolve(unownedPouch, usePouch), { message: 'story_item_not_owned' });
const firstTick = resolve(poisoned);
const secondTick = resolve(firstTick);
assert.equal(firstTick.boss.poison.turnsRemaining, 1);
assert.equal(secondTick.boss.poison, null);
assert.deepEqual(eventsSince(poisoned, secondTick).filter(({ type }) => type === 'poison-tick')
  .map(({ damage, turnsRemaining }) => [damage, turnsRemaining]), [[3, 1], [3, 0]]);
const cleansed = resolve(poisoned, usePouch);
assert.deepEqual(eventsSince(poisoned, cleansed).map(({ type }) => type),
  ['story-item-used', 'poison-cleansed', 'enemy-hit']);
assert.equal(cleansed.boss.poison, null);
const poisonedAgain = resolve(resolve(cleansed));
assert.ok(poisonedAgain.boss.poison);
assert.throws(() => resolve(poisonedAgain, usePouch), { message: 'story_item_already_used' });
const poisonDefeat = resolve({ ...poisoned, player: { ...poisoned.player, hp: 2 } });
assert.equal(poisonDefeat.outcome, 'defeat');
assert.deepEqual(eventsSince(poisoned, poisonDefeat).map(({ type }) => type),
  ['player-hit', 'poison-tick', 'battle-ended']);
assert.equal(poisonDefeat.events.at(-2).damage, 2);
const escaped = resolve(poisoned, 'run', 0);
assert.equal(escaped.outcome, 'fled');
assert.deepEqual(eventsSince(poisoned, escaped).map(({ type }) => type), ['battle-ended']);

const crossing = { ...poisoned, enemy: { ...poisoned.enemy, hp: 91 } };
const phaseTwo = resolve(crossing);
assert.equal(phaseTwo.enemy.hp, 90);
assert.equal(phaseTwo.boss.phase, 2);
assert.equal(phaseTwo.boss.phaseCounterattacks, 1);
assert.equal(phaseTwo.boss.poison.turnsRemaining, 1);
assert.equal(phaseTwo.boss.enrage, 'inactive');
assert.equal(phaseTwo.boss.shieldActive, false);
const quicksand = resolve(phaseTwo);
assert.equal(quicksand.boss.poison, null);
assert.deepEqual(quicksand.boss.quicksand, { skillPenaltyPercent: 25 });
assert.equal(quicksand.events.at(-1).vfx, 'quicksand_pool');
const unaffected = resolve(quicksand);
assert.equal(quicksand.enemy.hp - unaffected.enemy.hp, 1);
assert.deepEqual(unaffected.boss.quicksand, quicksand.boss.quicksand);
const mpEmpty = { ...quicksand, player: { ...quicksand.player, mp: 0 } };
assert.throws(() => resolve(mpEmpty, 'skill'), { message: 'not_enough_mp' });
assert.ok(mpEmpty.boss.quicksand);
const skilled = resolve(quicksand, 'skill');
const skillWithoutPenalty = resolve({ ...quicksand, boss: { ...quicksand.boss, quicksand: null } }, 'skill');
const fullDamage = quicksand.enemy.hp - skillWithoutPenalty.enemy.hp;
assert.equal(quicksand.enemy.hp - skilled.enemy.hp, Math.max(1, Math.floor(fullDamage * 0.75)));
assert.equal(eventsSince(quicksand, skilled)[0].damagePrevented, fullDamage - (quicksand.enemy.hp - skilled.enemy.hp));
assert.equal(skilled.boss.quicksand, null);
assert.deepEqual(eventsSince(quicksand, skilled).map(({ type }) => type),
  ['quicksand-consumed', 'player-hit', 'enemy-hit']);
assert.equal(resolve(skilled).boss.quicksand.skillPenaltyPercent, 25);
const refreshedQuicksand = resolve(unaffected);
assert.equal(refreshedQuicksand.events.filter(({ type }) => type === 'quicksand-applied').length, 2);
assert.equal(refreshedQuicksand.events.at(-1).vfx, 'quicksand_pool');
assert.deepEqual(refreshedQuicksand.boss.quicksand, quicksand.boss.quicksand);

const defeatedGuardian = await reset(8, 2);
makeFragile(defeatedGuardian);
const guardianLoss = await submitCampaignAction({ type: 'attack' });
assert.equal(guardianLoss.summary.outcome, 'defeat');
assert.deepEqual(guardianLoss.summary.earnedStoryItemIds, []);
assert.equal(state.progress.stagesCleared, 8);
assert.deepEqual(templePrep(8).missingRequiredItemIds, [key]);
assert.equal((await startCampaignBattle()).stageId, defeatedGuardian.stageId);
Math.random = () => 0;
const guardianEscape = await submitCampaignAction({ type: 'run' });
assert.equal(guardianEscape.summary.settlement, 'not-required');
assert.deepEqual(guardianEscape.summary.earnedStoryItemIds, []);
assert.equal(state.progress.stagesCleared, 8);
assert.deepEqual(state.calls, ['player']);
Math.random = () => 0.5;

const unconfirmedPouch = await reset(4, 2);
makeKillable(unconfirmedPouch);
state.beforeProgressSave = async () => { throw new Error('Simulated campaign save failure'); };
const failedPouch = await submitCampaignAction({ type: 'attack' });
delete state.beforeProgressSave;
assert.equal(failedPouch.summary.settlement, 'unconfirmed');
assert.deepEqual(failedPouch.summary.earnedStoryItemIds, []);
assert.equal(state.progress.stagesCleared, 4);
store.setBattle(null);
await assert.rejects(startCampaignBattle(), { message: 'campaign_settlement_unconfirmed' });
console.log('Chapter 2 mechanics passed: entry, cadence, expiry, cleanse, phase threshold, Skill penalty and unconfirmed rewards.');

const starterSkills = {
  warrior: 'power_strike', mage: 'arcane_bolt', assassin: 'quick_cut', ranger: 'precise_shot',
};
const starterGear = {
  ...state.inventory,
  equipment: { ...state.inventory.equipment, weaponItemId: 'worn-blade', armorItemId: 'travel-cloak' },
};
for (const [classId, skill] of Object.entries(starterSkills)) {
  for (const roll of [0, 0.5, 0.999]) {
    const hero = { ...state.character, classId, level: 1, stats: createBaseStats() };
    for (let stagesCleared = 0; stagesCleared < 10; stagesCleared += 1) {
      const progress = { ...initialProgress, chapterIndex: 2, stagesCleared };
      let battle = createBattle(progress, hero, starterGear, []);
      let turns = 0;
      while (battle.outcome === 'ongoing' && turns < 10) {
        const item = availableCampaignStoryItems(battle)[0];
        const action = item ? { type: 'use-item', itemId: item.id } : battle.player.mp >= 8 ? 'skill' : 'attack';
        battle = resolveCampaignAction(battle, action, action === 'skill' ? skill : null, 1, roll);
        turns += 1;
      }
      assert.equal(battle.outcome, 'victory', `${classId}, stage ${stagesCleared + 1}, roll ${roll}`);
    }
  }
}
console.log('Chapter 2 tuning passed for all four classes with a Worn Blade and Travel Cloak at three fixed rolls.');

const missingCursor = Promise.withResolvers();
const releaseInitialization = Promise.withResolvers();
await reset(0);
store.setProgress(null);
state.progress = null;
state.beforeProgressSave = () => {
  delete state.beforeProgressSave;
  missingCursor.resolve();
  return releaseInitialization.promise;
};
const delayedInitialization = loadCampaignProgress();
await missingCursor.promise;
makeKillable(await startCampaignBattle());
assert.equal((await submitCampaignAction({ type: 'attack' })).summary.settlement, 'confirmed');
releaseInitialization.resolve();
assert.equal((await delayedInitialization).stagesCleared, 1, 'A delayed initializer must keep the confirmed stage.');
assert.equal(state.progress.stagesCleared, 1);
assert.equal(useCampaignStore.getState().progress.stagesCleared, 1);

for (const [chapterIndex, stagesCleared] of [[1, 5], [2, 10], [3, 15], [4, 15]]) {
  state.progress = { ...initialProgress, chapterIndex, stagesCleared };
  const legacy = await loadCampaignProgress();
  assert.deepEqual([legacy.chapterIndex, legacy.stagesCleared], [chapterIndex + 1, 0]);
  const battle = await startCampaignBattle();
  assert.equal(battle.stageId, `campaign-ch${chapterIndex + 1}-st1`);
  makeKillable(battle);
  assert.equal((await submitCampaignAction({ type: 'attack' })).summary.settlement, 'confirmed');
}
state.progress = { ...initialProgress, chapterIndex: 5, stagesCleared: 15 };
assert.equal((await loadCampaignProgress()).stagesCleared, 15);
await assert.rejects(startCampaignBattle(), { message: 'campaign_complete' });
for (const [chapterIndex, stagesCleared] of [[1, 6], [3, -1], [3, Infinity], [3, NaN], [6, 0], [1.5, 0]]) {
  state.progress = { ...initialProgress, chapterIndex, stagesCleared };
  state.calls = [];
  await assert.rejects(loadCampaignProgress(), { message: 'campaign_progress_invalid' });
  await assert.rejects(startCampaignBattle(), { message: 'campaign_progress_invalid' });
  assert.deepEqual(state.calls, []);
  assert.deepEqual(getCampaignStoryProgress(state.progress).fragments, []);
}
const invalidLoadoutBattle = await reset(0);
for (const invalidSkill of ['removed_skill', 'warrior_core']) {
  useSkillStore.getState().setEquippedActiveIds([invalidSkill]);
  assert.deepEqual(await submitCampaignAction({ type: 'skill', skillId: invalidSkill }),
    { accepted: false, reason: 'skill_equip_invalid' });
  assert.strictEqual(useCampaignStore.getState().battle, invalidLoadoutBattle);
  assert.throws(() => resolveCampaignAction(invalidLoadoutBattle, 'skill', invalidSkill, 1, 0.5),
    { message: 'skill_equip_invalid' });
}
assert.deepEqual(state.calls, []);
for (const rank of [0, -1, 6, 1.5, Infinity, NaN]) {
  assert.throws(() => resolveCampaignAction(invalidLoadoutBattle, 'skill', 'power_strike', rank, 0.5),
    { message: 'skill_equip_invalid' });
}
console.log('Campaign cursor and action boundaries passed: non-overwriting initialization, legacy and invalid saves, invalid equipped skills.');

const swampBossStage = findCampaignBossStage(3);
const charm = SWAMP_CHARM_ID;
const useCharm = { type: 'use-item', itemId: charm };
const swampPrep = (stagesCleared, chapterIndex = 3) =>
  getCampaignBossPreparation({ ...initialProgress, chapterIndex, stagesCleared }, swampBossStage);
assert.deepEqual(swampPrep(9).missingItemIds, [charm]);
assert.deepEqual(swampPrep(10).missingItemIds, []);
assert.deepEqual(swampPrep(0, 4).missingItemIds, []);
assert.deepEqual(swampPrep(14).requiredItemIds, []);
assert.equal(swampPrep(14).isNext, true);
assert.equal(storyItemMeta(charm, 'cleanse-poison').name, 'Swamp Charm');
assert.equal(getStageStoryItemDrop(9, undefined, 3).itemId, charm);
assert.equal(getStageStoryItemDrop(9, undefined, 4), null);
assert.deepEqual(ownedIdsFromUnlockedStages(9, 3), []);
assert.deepEqual(ownedIdsFromUnlockedStages(10, 3), [charm]);

function assertStory(progress, chapterIndexes, artwork) {
  const story = getCampaignStoryProgress(progress);
  assert.deepEqual(story.fragments.map(({ chapterIndex }) => chapterIndex), chapterIndexes);
  assert.equal(story.artwork, artwork);
}

assertStory(null, [], 'unfinished.png');
assertStory({ ...initialProgress, chapterIndex: 1, stagesCleared: 5 }, [1], 'after_boss_1.png');
assertStory({ ...initialProgress, chapterIndex: 2, stagesCleared: 0 }, [1], 'after_boss_1.png');
assertStory({ ...initialProgress, chapterIndex: 2, stagesCleared: 9 }, [1], 'after_boss_1.png');
assertStory({ ...initialProgress, chapterIndex: 3, stagesCleared: 0 }, [1, 2], 'after_boss_1_2.png');
assertStory({ ...initialProgress, chapterIndex: 3, stagesCleared: 15 }, [1, 2, 3], 'after_boss_1_2_3.png');
assert.deepEqual(getCampaignStoryProgress({ ...initialProgress, chapterIndex: 5 }).fragments.map(
  ({ id, bossName, artwork }) => [id, bossName, artwork]), [
  ['the-keeper-of-the-keys', 'Garron', 'boss_1.png'],
  ['the-one-who-traded-a-name', 'Zahir', 'boss_2.png'],
  ['the-borrowed-crown', 'Pip', 'boss_3.png'],
]);

const chapterThreeAction = (battle) =>
  battle.player.mp >= CAMPAIGN_SKILL_MP_COST &&
  (battle.boss?.slime || battle.boss?.phase !== 1 || battle.enemy.hp <= 40) ? 'skill' : 'attack';
const chapterThreeStats = { ...createBaseStats(), vitality: 8 };
await reset(0, 3);
state.inventory = starterGear;
state.character = { ...state.character, level: 2, stats: chapterThreeStats };
let swampFight = await startCampaignBattle();
const swampActions = [];
for (let index = 0; index < 15; index += 1) {
  const stage = findCampaignStage(3, index);
  const encounterKey = index === 14 ? 'frog_emperor' : [4, 9].includes(index) ? 'tree_mini_boss'
    : index >= 10 ? 'strong_frogfolk' : 'frogfolk';
  assert.equal(swampFight.stageId, `campaign-ch3-st${index + 1}`);
  assert.equal(stage.encounterKey, encounterKey);
  assert.equal(stage.mapKey, index === 14 ? 'swamp_boss_arena' : 'swamp');
  assert.equal(Boolean(swampFight.boss), index === 14);
  if (index === 14) {
    assert.deepEqual([swampFight.enemy.maxHp, swampFight.enemy.attack, swampFight.enemy.defense], [220, 20, 12]);
    assert.deepEqual(swampFight.boss.items.map(({ id, owned, used }) => [id, owned, used]), [[charm, true, false]]);
    assert.deepEqual(await submitCampaignAction(useCharm), { accepted: false, reason: 'poison_inactive' });
  }
  let actions = 0;
  while (swampFight.outcome === 'ongoing' && actions < 30) {
    const action = availableCampaignStoryItems(swampFight).length ? useCharm : { type: chapterThreeAction(swampFight) };
    const result = await submitCampaignAction(action);
    assert.equal(result.accepted, true);
    swampFight = result.battle;
    actions += 1;
  }
  assert.equal(swampFight.outcome, 'victory', `Chapter 3 stage ${index + 1}`);
  assert.equal(status().settlement, 'confirmed');
  assert.deepEqual(status().earnedStoryItemIds, index === 9 ? [charm] : []);
  if (index === 14) assert.ok(swampFight.boss.items[0].used);
  swampActions.push(actions);
  store.setProgress(null);
  const saved = await loadCampaignProgress();
  assertStory(saved, index === 14 ? [1, 2, 3] : [1, 2], index === 14 ? 'after_boss_1_2_3.png' : 'after_boss_1_2.png');
  if (index === 9) assert.ok(getCampaignBossPreparation(saved, swampBossStage).items[0].owned);
  swampFight = await startCampaignBattle();
}
assert.equal(swampFight.stageId, 'campaign-ch4-st1');
console.log(`Full Chapter 3 command playthrough passed: stage actions [${swampActions}], Chapter 4 opened.`);

const frogStart = await reset(14, 3);
const gentleFight = { ...frogStart, player: { ...frogStart.player, attack: 5, defense: 100 } };
const swampCounterOne = resolve(gentleFight);
assert.equal(swampCounterOne.boss.slime, null);
const slimed = resolve(swampCounterOne);
assert.deepEqual(eventsSince(swampCounterOne, slimed), [
  { type: 'player-hit', skillId: null, damage: 1, shieldAbsorbed: 0, turn: 2 },
  { type: 'enemy-hit', damage: 1, turn: 2 },
  { type: 'slime-applied', slime: { attackPenaltyPercent: 25 }, vfx: 'slime_ball', lingeringVfx: 'slime_puddle', turn: 2 },
]);
const swampSkill = resolve(slimed, 'skill');
const noSlimeSkill = resolve({ ...slimed, boss: { ...slimed.boss, slime: null } }, 'skill');
assert.equal(swampSkill.enemy.hp, noSlimeSkill.enemy.hp);
assert.deepEqual(swampSkill.boss.slime, slimed.boss.slime);
const slimeRefreshed = resolve(swampSkill, 'run', 0.99);
assert.deepEqual(slimeRefreshed.boss.slime, slimed.boss.slime);
assert.equal(eventsSince(swampSkill, slimeRefreshed).at(-1).type, 'slime-applied');
const slimeHitBase = { ...slimeRefreshed, player: { ...slimeRefreshed.player, attack: 16 } };
const slimeHit = resolve(slimeHitBase);
assert.deepEqual(eventsSince(slimeHitBase, slimeHit).slice(0, 2), [
  { type: 'slime-consumed', damagePrevented: 3, turn: slimeHitBase.turn },
  { type: 'player-hit', skillId: null, damage: 8, shieldAbsorbed: 0, turn: slimeHitBase.turn },
]);
assert.equal(slimeHit.boss.slime, null);
assert.equal(eventsSince(slimed, resolve(slimed)).find(({ type }) => type === 'player-hit').damage, 1);
assert.throws(() => resolve({ ...slimed, player: { ...slimed.player, mp: 0 } }, 'skill'), { message: 'not_enough_mp' });
store.setBattle(slimed);
assert.deepEqual(await submitCampaignAction(useCharm), { accepted: false, reason: 'poison_inactive' });
assert.strictEqual(useCampaignStore.getState().battle, slimed);
const counterDefeat = resolve({ ...swampCounterOne, player: { ...swampCounterOne.player, hp: 1 } });
assert.deepEqual(eventsSince(swampCounterOne, counterDefeat).map(({ type }) => type), ['player-hit', 'enemy-hit', 'battle-ended']);

assert.equal(resolve({ ...slimed, enemy: { ...slimed.enemy, hp: 115 } }, 'skill').boss.phase, 1);
const swampCrossing = { ...slimed, enemy: { ...slimed.enemy, hp: 114 } };
const swampPhaseTwo = resolve(swampCrossing, 'skill');
assert.equal(swampPhaseTwo.enemy.hp, 110);
assert.equal(swampPhaseTwo.boss.phase, 2);
assert.equal(swampPhaseTwo.boss.phaseCounterattacks, 1);
assert.equal(swampPhaseTwo.boss.slime, null);
assert.deepEqual(eventsSince(swampCrossing, swampPhaseTwo).map(({ type }) => type),
  ['player-hit', 'phase-changed', 'slime-cleared', 'enemy-hit']);
const swampPoisonTwo = resolve(swampPhaseTwo);
assert.equal(swampPoisonTwo.boss.poison, null);
const swampPoisoned = resolve(swampPoisonTwo);
assert.deepEqual(swampPoisoned.events.at(-1), {
  type: 'poison-applied', poison: { damagePerTurn: 4, turnsRemaining: 2 }, vfx: 'poison_gem', turn: swampPoisonTwo.turn,
});
const swampPoisonTick = resolve(swampPoisoned, 'run', 0.99);
assert.deepEqual(eventsSince(swampPoisoned, swampPoisonTick).map(({ type }) => type),
  ['run-failed', 'poison-tick', 'enemy-hit']);
const swampPoisonExpired = resolve(swampPoisonTick);
assert.equal(swampPoisonExpired.boss.poison, null);
assert.deepEqual(eventsSince(swampPoisoned, swampPoisonExpired).filter(({ type }) => type === 'poison-tick')
  .map(({ damage, turnsRemaining }) => [damage, turnsRemaining]), [[4, 1], [4, 0]]);
const swampCleansed = resolve(swampPoisoned, useCharm);
assert.equal(swampCleansed.turn, swampPoisoned.turn + 1);
assert.equal(swampCleansed.boss.poison, null);
assert.deepEqual(eventsSince(swampPoisoned, swampCleansed).map(({ type }) => type),
  ['story-item-used', 'poison-cleansed', 'enemy-hit']);
const swampPoisonAgain = resolve(resolve(swampCleansed));
assert.ok(swampPoisonAgain.boss.poison);
assert.throws(() => resolve(swampPoisonAgain, useCharm), { message: 'story_item_already_used' });
const swampPoisonDefeat = resolve({ ...swampPoisoned, player: { ...swampPoisoned.player, hp: 3 } });
assert.equal(swampPoisonDefeat.outcome, 'defeat');
assert.deepEqual(eventsSince(swampPoisoned, swampPoisonDefeat).map(({ type }) => type),
  ['player-hit', 'poison-tick', 'battle-ended']);
assert.equal(swampPoisonDefeat.events.at(-2).damage, 3);
const poisonedVictory = resolve({ ...swampPoisoned, enemy: { ...swampPoisoned.enemy, hp: 1 } });
assert.equal(poisonedVictory.outcome, 'victory');
assert.deepEqual(eventsSince(swampPoisoned, poisonedVictory).map(({ type }) => type), ['player-hit', 'battle-ended']);
const swampEscape = resolve(swampPoisoned, 'run', 0);
assert.equal(swampEscape.outcome, 'fled');
assert.deepEqual(eventsSince(swampPoisoned, swampEscape).map(({ type }) => type), ['battle-ended']);

store.setBattle({ ...swampPoisonAgain, player: { ...swampPoisonAgain.player, hp: 1 } });
assert.equal((await submitCampaignAction({ type: 'attack' })).summary.outcome, 'defeat');
const frogRetry = await startCampaignBattle();
assert.deepEqual(frogRetry.boss, frogStart.boss);
store.setBattle(swampPoisoned);
Math.random = () => 0;
assert.equal((await submitCampaignAction({ type: 'run' })).summary.settlement, 'not-required');
assert.deepEqual((await startCampaignBattle()).boss, frogStart.boss);
Math.random = () => 0.5;

const practice = createDemoBattleState({
  chapterIndex: 3, stageIndex: 14, ownedItemIds: [], character: state.character,
  inventory: state.inventory, items: [], skills: [],
});
assert.equal(practice.boss.items[0].owned, false);
assert.throws(() => resolve({ ...swampPoisoned, boss: { ...swampPoisoned.boss, items: practice.boss.items } }, useCharm),
  { message: 'story_item_not_owned' });
assert.equal(resolve({ ...practice, enemy: { ...practice.enemy, hp: 1 } }).outcome, 'victory');
assert.equal(createDemoBattleState({
  chapterIndex: 3, stageIndex: 14, ownedItemIds: ownedIdsFromUnlockedStages(10, 3), character: state.character,
  inventory: state.inventory, items: [], skills: [],
}).boss.items[0].owned, true);
assertStory(useCampaignStore.getState().progress, [1, 2], 'after_boss_1_2.png');
console.log('Chapter 3 combat passed: Slime, transition, Poison, Charm, all outcomes, and clean retries.');

for (const stageIndex of [9, 14]) {
  makeKillable(await reset(stageIndex, 3));
  state.beforeProgressSave = () => { throw new Error('Simulated campaign save failure'); };
  const failure = await submitCampaignAction({ type: 'attack' });
  delete state.beforeProgressSave;
  assert.equal(failure.summary.settlement, 'unconfirmed');
  assert.deepEqual(failure.summary.earnedStoryItemIds, []);
  const saved = await loadCampaignProgress();
  assert.equal(saved.stagesCleared, stageIndex);
  assertStory(saved, [1, 2], 'after_boss_1_2.png');
  if (stageIndex === 9) assert.equal(getCampaignBossPreparation(saved, swampBossStage).items[0].owned, false);
  await assert.rejects(startCampaignBattle(), { message: 'campaign_settlement_unconfirmed' });
}

makeKillable(await reset(14, 3));
const reachedRefresh = Promise.withResolvers();
const releaseRefresh = Promise.withResolvers();
state.beforeInventoryRefresh = () => {
  reachedRefresh.resolve();
  return releaseRefresh.promise;
};
const settlingFrog = submitCampaignAction({ type: 'attack' });
await reachedRefresh.promise;
assert.equal(status().settlement, 'pending');
assert.equal(state.progress.chapterIndex, 4);
assertStory(await loadCampaignProgress(), [1, 2], 'after_boss_1_2.png');
assertStory(useCampaignStore.getState().progress, [1, 2], 'after_boss_1_2.png');
assert.deepEqual(await submitCampaignAction({ type: 'attack' }), { accepted: false, reason: 'battle_busy' });
await assert.rejects(startCampaignBattle(), { message: 'battle_busy' });
releaseRefresh.resolve();
assert.equal((await settlingFrog).summary.settlement, 'confirmed');
delete state.beforeInventoryRefresh;
assert.deepEqual(state.calls.slice(0, 3), ['player', 'character', 'progress']);
assert.equal(state.calls.filter((call) => call === 'progress').length, 1);
assertStory(useCampaignStore.getState().progress, [1, 2, 3], 'after_boss_1_2_3.png');

for (const firstToFinish of [0, 1]) {
  await reset(13, 3);
  const reads = Array.from({ length: 2 }, () => ({
    reached: Promise.withResolvers(),
    release: Promise.withResolvers(),
  }));
  let readIndex = 0;
  state.beforeProgressRead = () => {
    const { reached, release } = reads[readIndex++];
    reached.resolve();
    return release.promise;
  };
  state.progress = { ...state.progress };
  const olderRead = loadCampaignProgress();
  await reads[0].reached.promise;
  state.progress = { ...state.progress, stagesCleared: 14 };
  const newerRead = loadCampaignProgress();
  await reads[1].reached.promise;
  const loads = [olderRead, newerRead];
  reads[firstToFinish].release.resolve();
  await loads[firstToFinish];
  const lastToFinish = 1 - firstToFinish;
  reads[lastToFinish].release.resolve();
  assert.equal((await loads[lastToFinish]).stagesCleared, 14);
  assert.equal(useCampaignStore.getState().progress.stagesCleared, 14);
  delete state.beforeProgressRead;
}

makeKillable(await reset(14, 3));
const reachedWrite = Promise.withResolvers();
const releaseWrite = Promise.withResolvers();
state.beforeProgressSave = () => {
  reachedWrite.resolve();
  return releaseWrite.promise;
};
const oldFrogWin = submitCampaignAction({ type: 'attack' });
await reachedWrite.promise;
switchUser();
store.setProgress(otherAccountProgress);
releaseWrite.resolve();
assert.deepEqual(await oldFrogWin, { accepted: false, reason: 'battle_stale' });
delete state.beforeProgressSave;
assert.equal(status(), null);
assertStory(useCampaignStore.getState().progress, [], 'unfinished.png');
console.log('Chapter 3 saves passed: pending/unconfirmed settlement, reload, inherited unlocks, practice, account switching and action locks.');

makeKillable(await reset(14, 3));
const reachedCharacterWrite = Promise.withResolvers();
const releaseCharacterWrite = Promise.withResolvers();
state.beforeCharacterSave = () => {
  reachedCharacterWrite.resolve();
  return releaseCharacterWrite.promise;
};
const logoutSettlement = submitCampaignAction({ type: 'attack' });
await reachedCharacterWrite.promise;
state.activeUserId = undefined;
releaseCharacterWrite.resolve();
assert.deepEqual(await logoutSettlement, { accepted: false, reason: 'battle_stale' });
delete state.beforeCharacterSave;
assert.deepEqual(state.calls, ['player', 'character'], 'Logout must stop further writes in the old settlement.');
assert.equal(state.progress.chapterIndex, 3);
assert.equal(useCampaignStore.getState().actionInFlight, false);

const { bootstrapGame, resetBootstrap } = await fromApp('src/game/bootstrap.ts');
await reset(14, 3);
const oldBootRead = Promise.withResolvers();
const releaseOldBoot = Promise.withResolvers();
state.beforeCharacterRead = () => {
  delete state.beforeCharacterRead;
  oldBootRead.resolve();
  return releaseOldBoot.promise;
};
const oldBoot = bootstrapGame();
await oldBootRead.promise;
switchUser();
state.progress = otherAccountProgress;
resetBootstrap();
await bootstrapGame();
assert.equal(usePlayerStore.getState().player.id, newerPlayer.id);
releaseOldBoot.resolve();
await oldBoot;
assert.equal(usePlayerStore.getState().player.id, newerPlayer.id, 'An older bootstrap must not replace the active profile.');
assert.equal(useCampaignStore.getState().progress.playerId, newerPlayer.id);
resetBootstrap();

const { assignSystemQuests } = await fromApp('src/game/commands/assignSystemQuests.ts');
await reset(0);
const oldQuestRead = Promise.withResolvers();
const releaseQuestRead = Promise.withResolvers();
state.beforeQuestRead = () => {
  delete state.beforeQuestRead;
  oldQuestRead.resolve();
  return releaseQuestRead.promise;
};
const oldAssignment = assignSystemQuests();
await oldQuestRead.promise;
switchUser();
const newAssignment = assignSystemQuests();
releaseQuestRead.resolve();
const [oldAssignmentResult, newAssignmentResult] = await Promise.allSettled([oldAssignment, newAssignment]);
assert.equal(oldAssignmentResult.status, 'rejected', 'An assignment that lost its account must stop.');
assert.equal(newAssignmentResult.status, 'fulfilled');
console.log('Auth boundaries passed: logout stopped further settlement writes, and a superseded bootstrap or quest load did not publish.');

const swampBalance = [];
for (const [classId, skill] of Object.entries(starterSkills)) {
  for (const level of [1, 2]) {
    for (const roll of [0, 0.5, 0.999]) {
      const hero = { ...state.character, playerId: initialProgress.playerId, classId, level,
        stats: level === 2 ? chapterThreeStats : createBaseStats() };
      const results = Array.from({ length: 15 }, (_, stagesCleared) => {
        let battle = createBattle({ ...initialProgress, chapterIndex: 3, stagesCleared }, hero, starterGear, []);
        let actions = 0;
        while (battle.outcome === 'ongoing' && actions < 30) {
          const action = chapterThreeAction(battle);
          battle = resolveCampaignAction(battle, action, action === 'skill' ? skill : null, 1, roll);
          actions += 1;
        }
        assert.notEqual(battle.outcome, 'ongoing', `${classId}, level ${level}, stage ${stagesCleared + 1}`);
        if (level === 2) assert.equal(battle.outcome, 'victory', `${classId}, level 2, stage ${stagesCleared + 1}, roll ${roll}`);
        return { actions, hp: battle.player.hp, outcome: battle.outcome };
      });
      const range = (values) => `${Math.min(...values)}–${Math.max(...values)}`;
      const ordinary = results.filter((_, index) => ![4, 9, 14].includes(index));
      const encounter = ({ actions, hp, outcome }) => `${actions} / ${hp} / ${outcome}`;
      if (level === 2) assert.ok(results[14].actions > Math.max(...results.slice(0, 14).map(({ actions }) => actions)));
      swampBalance.push({
        classId, level, roll,
        ordinary: `${range(ordinary.map(({ actions }) => actions))} / ${range(ordinary.map(({ hp }) => hp))} / ${ordinary.filter(({ outcome }) => outcome === 'victory').length}W`,
        stage5: encounter(results[4]),
        stage10: encounter(results[9]),
        boss: encounter(results[14]),
      });
    }
  }
}
console.log('Chapter 3 balance with Worn Blade, Travel Cloak and rank-1 class skill. Actions / HP left / outcome.');
console.table(swampBalance);

for (const { index } of CAMPAIGN_CHAPTERS) {
  const battle = await reset(0, index);
  store.setBattle({
    ...battle,
    player: { ...battle.player, defense: 100, mp: CAMPAIGN_SKILL_MP_COST },
    enemy: { ...battle.enemy, hp: 1000, maxHp: 1000 },
  });
  const damageByAttack = [];
  for (let attack = 0; attack < 3; attack += 1) {
    const result = await submitCampaignAction({ type: 'attack' });
    assert.equal(result.accepted, true);
    const hit = result.battle.events.findLast(({ type }) => type === 'player-hit');
    assert.equal(hit?.skillId, null);
    assert.equal(result.battle.player.mp, CAMPAIGN_SKILL_MP_COST);
    damageByAttack.push(hit.damage);
  }
  assert.deepEqual(damageByAttack, Array(3).fill(damageByAttack[0]));
  const skill = await submitCampaignAction({ type: 'skill', skillId: 'power_strike' });
  assert.equal(skill.accepted, true);
  assert.equal(skill.battle.events.findLast(({ type }) => type === 'player-hit')?.skillId, 'power_strike');
  assert.equal(skill.battle.player.mp, 0);
  assert.deepEqual(state.calls, []);
}
console.log('Three consecutive attacks stayed normal in each chapter. An explicit skill spent MP.');

for (const stageIndex of [0, 4]) {
  const battle = await reset(stageIndex, 1);
  useSkillStore.getState().setSkills([]);
  useSkillStore.getState().setEquippedActiveIds([]);
  const result = await submitCampaignAction({ type: 'skill', skillId: 'power_strike' });
  assert.equal(result.accepted, true);
  assert.equal(result.battle.events.findLast(({ type }) => type === 'player-hit')?.skillId, 'power_strike');
  assert.equal(result.battle.player.mp, battle.player.mp - CAMPAIGN_SKILL_MP_COST);
  assert.deepEqual(useSkillStore.getState().equippedActiveIds, []);

  const lowMpBattle = {
    ...result.battle,
    player: { ...result.battle.player, mp: CAMPAIGN_SKILL_MP_COST - 1 },
  };
  store.setBattle(lowMpBattle);
  assert.deepEqual(await submitCampaignAction({ type: 'skill', skillId: 'power_strike' }),
    { accepted: false, reason: 'not_enough_mp' });
  assert.strictEqual(useCampaignStore.getState().battle, lowMpBattle);

  useSkillStore.getState().setEquippedActiveIds(['shield_bash']);
  assert.deepEqual(await submitCampaignAction({ type: 'skill', skillId: 'power_strike' }),
    { accepted: false, reason: 'skill_equip_invalid' });
  assert.deepEqual(state.calls, []);
}

await reset(0, 3);
useSkillStore.getState().setEquippedActiveIds([]);
assert.deepEqual(await submitCampaignAction({ type: 'skill' }),
  { accepted: false, reason: 'skill_equip_invalid' });
console.log('Power Strike is available on an empty Chapter 1 loadout and still requires 8 MP.');
