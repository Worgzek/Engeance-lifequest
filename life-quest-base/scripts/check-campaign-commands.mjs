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
const { performCampaignAction, submitCampaignAction } = await fromApp('src/game/commands/performCampaignAction.ts');
const { useCampaignStore } = await fromApp('src/stores/campaignStore.ts');
const { usePlayerStore } = await fromApp('src/stores/playerStore.ts');
const { useSkillStore } = await fromApp('src/stores/skillStore.ts');
const { createBaseStats } = await fromApp('src/domain/services/statsService.ts');
const { availableCampaignStoryItems } = await fromApp('src/domain/services/bossCombatService.ts');
const now = '2026-12-04T00:00:00Z';
const store = useCampaignStore.getState();
const initialProgress = { playerId: 'fixture-p', chapterIndex: 1, stagesCleared: 4, updatedAt: now };

async function reset(stagesCleared = 4) {
  store.setProgress(null);
  Object.assign(state, {
    activeUserId: initialProgress.playerId,
    player: { id: 'fixture-p', gold: 100, lifetimeGoldEarned: 100, onboardingCompleted: true },
    character: { id: 'fixture-c', playerId: 'fixture-p', level: 1, experience: 0, stats: createBaseStats(),
      classId: 'warrior', unspentStatPoints: 0, unspentSkillPoints: 0 },
    inventory: { playerId: 'fixture-p', entries: [],
      equipment: { playerId: 'fixture-p', weaponItemId: null, armorItemId: null, accessoryItemId: null } },
    progress: { ...initialProgress, stagesCleared },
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
