import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { state } from './fixtures/campaign-repositories.mjs';

const fixture = new URL('./fixtures/campaign-repositories.mjs', import.meta.url);
const src = new URL('../src/', import.meta.url);
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@/stores/authStore' || specifier.startsWith('@/data/repositories/')) {
      return { shortCircuit: true, url: fixture.href };
    }
    if (specifier.startsWith('@/data/supabase/')) {
      throw new Error('The campaign command checks must use stubbed repositories.');
    }
    if (specifier.startsWith('@/')) {
      return nextResolve(new URL(specifier.slice(2) + '.ts', src).href, context);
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
const { findCampaignBossStage, findCampaignStage } = await fromApp('src/domain/catalog/campaign.ts');
const { resolveCampaignAction, startCampaignBattle: createBattle } = await fromApp('src/domain/services/combatService.ts');
const { createDemoBattleState, mapStoryItemsForUi, storyItemMeta } = await fromApp('src/features/campaign/boss/bossStateAdapter.ts');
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
assert.deepEqual(await submitCampaignAction({type:'skill'}), {accepted:false, reason:'skill_equip_invalid'});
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
  if (stage === 5) assert.equal(fight.events.filter(({ type }) => type === 'story-item-used').length, 2);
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
