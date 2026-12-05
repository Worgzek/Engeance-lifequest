import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const src = new URL('../src/', import.meta.url);
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/data/')) throw new Error('Balance checks must be offline.');
    return nextResolve(specifier.startsWith('@/') ? new URL(specifier.slice(2) + '.ts', src).href : specifier, context);
  },
});
const app = (name) => import(new URL(name + '.ts', src));
const { findCampaignChapter, getCampaignStageStoryItems } = await app('domain/catalog/campaign');
const { findSkill } = await app('domain/catalog/skills');
const { availableCampaignStoryItems } = await app('domain/services/bossCombatService');
const { startCampaignBattle, resolveCampaignAction, skillDamage } = await app('domain/services/combatService');
const { createBaseStats } = await app('domain/services/statsService');
const { CAMPAIGN_SKILL_MP_COST, STAT_POINTS_PER_LEVEL } = await app('domain/rules');

const classes = [
  { id: 'warrior', stat: 'strength', skills: ['power_strike', 'shield_bash'] },
  { id: 'mage', stat: 'intelligence', skills: ['arcane_bolt', 'frost_ward'] },
  { id: 'assassin', stat: 'agility', skills: ['quick_cut', 'shadow_step'] },
  { id: 'ranger', stat: 'agility', skills: ['precise_shot', 'twin_shot'] },
];
const policies = ['attack-only', 'skills-first', 'counter', 'counter-no-cleanse'];
const seedArg = process.argv.find((arg) => arg.startsWith('--seed='));
const seeds = seedArg ? [Number(seedArg.slice(7))] : Array.from({ length: 16 }, (_, index) => index + 1);
assert.ok(seeds.every((seed) => Number.isSafeInteger(seed) && seed > 0 && seed <= 0xffffffff));
const chapterTwoEncounters = [
  'mummy', 'mummy', 'scorpion', 'mummy', 'elite_scorpion',
  'mummy', 'scorpion', 'scorpion', 'temple_guardian_mummy', 'temple_boss',
];
const playerId = 'balance-player';
const updatedAt = '2026-12-05T00:00:00Z';
const stages = [1, 2, 3].flatMap((chapter, index) => {
  const { stages: entries, stageCount } = findCampaignChapter(chapter);
  assert.equal(stageCount, [5, 10, 15][index]);
  assert.equal(entries.length, stageCount);
  for (const [stageIndex, stage] of entries.entries()) {
    assert.equal(stage.id, `campaign-ch${chapter}-st${stageIndex + 1}`);
    assert.equal(stage.stageIndex, stageIndex);
    assert.equal(stage.chapterIndex, chapter);
    assert.equal(Boolean(stage.boss), stageIndex === stageCount - 1);
    if (chapter === 1) assert.equal(stage.mapKey, undefined);
    if (chapter === 2) {
      assert.equal(stage.encounterKey, chapterTwoEncounters[stageIndex]);
      assert.equal(stage.mapKey, stage.boss ? 'ancient_temple' : 'desert');
    }
    if (chapter === 3) {
      const tree = stageIndex === 4 || stageIndex === 9;
      assert.equal(stage.encounterKey, stage.boss ? 'frog_emperor' : tree ? 'tree_mini_boss'
        : stageIndex >= 10 ? 'strong_frogfolk' : 'frogfolk');
      assert.equal(stage.mapKey, stage.boss ? 'swamp_boss_arena' : 'swamp');
    }
  }
  assert.deepEqual(entries.flatMap((stage) => getCampaignStageStoryItems(stage).map(() => stage.stageIndex + 1)),
    [[2, 4], [5, 9], [10]][index]);
  return entries;
});

function randomFor(seed, stage) {
  let value = (seed ^ Math.imul(stage.chapterIndex * 100 + stage.stageIndex, 0x9e3779b1)) >>> 0;
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

function chooseAction(battle, policy, skillId) {
  if (policy === 'attack-only') return 'attack';
  if (policy.startsWith('counter')) {
    const item = availableCampaignStoryItems(battle).find(({ effect }) =>
      policy !== 'counter-no-cleanse' || effect !== 'cleanse-poison');
    if (item) return { type: 'use-item', itemId: item.id };
  }
  if (battle.player.mp < CAMPAIGN_SKILL_MP_COST) return 'attack';
  if (policy.startsWith('counter') && battle.boss?.mechanic === 'slime-poison' &&
    battle.boss.phase === 1 && !battle.boss.slime && battle.enemy.hp > 40) return 'attack';
  if (policy.startsWith('counter') && battle.boss?.quicksand &&
    skillDamage(skillId, battle.player) * 0.75 < battle.player.attack) return 'attack';
  return 'skill';
}

function verifyTurn(before, after, action) {
  const events = after.events.slice(before.events.length);
  const eventTypes = events.map(({ type }) => type);
  assert.ok(events.length);
  assert.ok(events.every(({ turn }) => turn === before.turn));
  assert.ok(after.player.hp >= 0 && after.player.hp <= before.player.hp);
  assert.ok(after.enemy.hp >= 0 && after.enemy.hp <= before.enemy.hp);
  assert.equal(after.player.mp, before.player.mp - (action === 'skill' ? CAMPAIGN_SKILL_MP_COST : 0));
  assert.equal(after.outcome === 'victory', after.enemy.hp === 0);
  assert.equal(after.outcome === 'defeat', after.player.hp === 0);
  const enemyStrike = eventTypes.indexOf('enemy-hit');
  const phaseChange = eventTypes.indexOf('phase-changed');
  const poisonTick = eventTypes.indexOf('poison-tick');
  if (phaseChange !== -1) {
    assert.equal(before.boss.phase, 1);
    assert.equal(after.boss.phase, 2);
    assert.ok(after.enemy.hp > 0);
    if (enemyStrike !== -1) assert.ok(phaseChange < enemyStrike);
    if (after.boss.mechanic === 'slime-poison') assert.equal(after.boss.slime, null);
  }
  if (poisonTick !== -1 && enemyStrike !== -1) assert.ok(poisonTick < enemyStrike);
  for (const type of ['slime-applied', 'poison-applied', 'quicksand-applied']) {
    if (eventTypes.includes(type)) assert.ok(enemyStrike !== -1 && after.player.hp > 0);
  }
  if (after.outcome !== 'ongoing') assert.equal(eventTypes.at(-1), 'battle-ended');
  if (after.outcome === 'victory') assert.ok(enemyStrike === -1 && poisonTick === -1);
}

function simulate(stage, hero, inventory, skillId, policy, seed) {
  const random = randomFor(seed, stage);
  const progress = { playerId, chapterIndex: stage.chapterIndex, stagesCleared: stage.stageIndex, updatedAt };
  let battle = startCampaignBattle(progress, hero, inventory, []);
  const initial = battle.player;
  let actions = 0;
  while (battle.outcome === 'ongoing' && actions < 256) {
    const action = chooseAction(battle, policy, skillId);
    const next = resolveCampaignAction(battle, action, action === 'skill' ? skillId : null, 1, random());
    verifyTurn(battle, next, action);
    battle = next;
    actions += 1;
  }
  assert.notEqual(battle.outcome, 'ongoing', 'The battle exceeded 256 actions.');
  const count = (type) => battle.events.filter((event) => event.type === type).length;
  return {
    battles: 1,
    wins: Number(battle.outcome === 'victory'),
    defeats: Number(battle.outcome === 'defeat'),
    actions,
    remainingHp: battle.player.hp,
    mpUsed: initial.mp - battle.player.mp,
    damageTaken: initial.hp - battle.player.hp,
    slime: count('slime-applied'),
    poison: count('poison-applied'),
    quicksand: count('quicksand-applied'),
    items: count('story-item-used'),
    cleanses: count('poison-cleansed'),
    poisonDamage: battle.events.reduce((sum, event) => event.type === 'poison-tick' ? sum + event.damage : sum, 0),
  };
}

const unarmed = { playerId, entries: [], equipment: {
  playerId, weaponItemId: null, armorItemId: null, accessoryItemId: null,
} };
for (const stage of stages.filter((entry) => entry.boss)) {
  const progress = { playerId, chapterIndex: stage.chapterIndex, stagesCleared: stage.stageIndex, updatedAt };
  const emptyStats = Object.fromEntries(Object.keys(createBaseStats()).map((stat) => [stat, 0]));
  const low = startCampaignBattle(progress, { playerId, classId: null, stats: emptyStats, level: 1 }, unarmed, []);
  const lowHit = resolveCampaignAction(low, 'attack', null, 1, 0);
  verifyTurn(low, lowHit, 'attack');

  // Individual persisted attributes can be as high as the Postgres integer limit.
  const highStats = Object.fromEntries(Object.keys(emptyStats).map((stat) => [stat, 2147483647]));
  const high = startCampaignBattle(progress, { playerId, classId: null, stats: highStats, level: 1 }, unarmed, []);
  const killingHit = resolveCampaignAction(high, 'attack', null, 1, 0.999);
  verifyTurn(high, killingHit, 'attack');
  assert.deepEqual(killingHit.events.slice(1).map(({ type }) => type), ['player-hit', 'battle-ended']);
  assert.throws(() => resolveCampaignAction(killingHit, 'attack', null, 1, 0.5), { message: 'battle_over' });

  const withoutMp = { ...low, player: { ...low.player, mp: CAMPAIGN_SKILL_MP_COST - 1 } };
  assert.throws(() => resolveCampaignAction(withoutMp, 'skill', 'power_strike', 1, 0.5), { message: 'not_enough_mp' });
  const exactMp = { ...low, player: { ...low.player, mp: CAMPAIGN_SKILL_MP_COST } };
  assert.equal(resolveCampaignAction(exactMp, 'skill', 'power_strike', 1, 0.5).player.mp, 0);
  assert.equal(resolveCampaignAction(low, 'run', null, 1, 0).outcome, 'fled');
  assert.equal(resolveCampaignAction(low, 'run', null, 1, 0.999).events[1].type, 'run-failed');
}

const totals = new Map();
for (const { id: classId, stat, skills } of classes) {
  assert.ok(skills.every((id) => findSkill(id)?.category === 'active' && findSkill(id)?.classId === classId));
  for (const level of [1, 2, 3]) {
    const allocations = level === 1 ? [null] : ['vitality', stat];
    for (const allocation of allocations) {
      const stats = createBaseStats();
      if (allocation) stats[allocation] += (level - 1) * STAT_POINTS_PER_LEVEL;
      const hero = { playerId, classId, level, stats };
      for (const gear of ['none', 'starter']) {
        const inventory = { playerId, entries: [], equipment: { playerId, accessoryItemId: null,
          weaponItemId: gear === 'starter' ? 'worn-blade' : null, armorItemId: gear === 'starter' ? 'travel-cloak' : null } };
        for (const skillId of level === 1 ? skills.slice(0, 1) : skills) {
          for (const policy of policies) {
            for (const stage of stages) {
              const encounter = stage.boss ? 'boss' : stage.encounterKey === 'tree_mini_boss' ? 'tree' : 'ordinary';
              const group = { classId, level, allocation: allocation ?? 'base', gear, skillId, policy, chapter: stage.chapterIndex, encounter };
              const key = JSON.stringify(group);
              for (const seed of seeds) {
                try {
                  const result = simulate(stage, hero, inventory, skillId, policy, seed);
                  const previous = totals.get(key);
                  if (!previous) totals.set(key, result);
                  else for (const [metric, value] of Object.entries(result)) previous[metric] += value;
                } catch (cause) {
                  throw new Error(`Balance seed ${seed} failed at ${stage.id}: ${key}`, { cause });
                }
              }
            }
          }
        }
      }
    }
  }
}

const rows = Array.from(totals, ([key, totals]) => ({ ...JSON.parse(key), ...totals }));
if (process.argv.includes('--json')) console.log(JSON.stringify({ seeds, rows }, null, 2));
else {
  const battles = rows.reduce((sum, row) => sum + row.battles, 0);
  console.log(`Verified ${battles} seeded battles across ${stages.length} stages. Use --json for per-build totals and --seed=N to replay a seed.`);
}
