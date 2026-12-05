# Campaign QA audit

The audit compared Chapter 3 at `bc2c416` with the integration baseline `751f8b1`. It covered combat and progression, account bootstrap, Supabase reads and writes, replay, and the English and Vietnamese battle screens. Repository and screen tests used local fixtures.

## Findings

| Severity | Reproduction and root cause | Fix and regression |
| --- | --- | --- |
| P0 | Pause the first progress save for a new account, then win stage 1. The delayed initialization write reset the saved clear. | Insert only when the save is missing, then reread it. The regression test checks that the database fixture and store both retain the clear. |
| P0 | Load a legacy save with all five Chapter 1 stages cleared. The app showed the whole campaign as complete. Out-of-range values could also reveal fragments. | Resume at the next chapter, or show completion after Chapter 5. Tests settle a win after each of the first four chapter boundaries and reject malformed saves before any writes. |
| P0 | Delay account A’s character read, finish booting B, then release A. The older bootstrap published A’s profile into B’s session. | Bind root readiness and bootstrap publication to the active account and bootstrap attempt. The delayed-read fixture preserves B’s profile and progress. |
| P0 | Switch accounts while the boot-time quest assignment is reading. The new account joined the old account’s global in-flight promise. | Reuse the assignment only within the same account. Check identity before writes and store publication, including occurrence sync. The overlapping-read fixture verifies that the old assignment stops and the new one completes. |
| P0 | Open Chapter 2 stage 10 practice without the Golden Key. The reducer’s required-entry error escaped the screen callback. | Show the missing-key message and retain the entry rule. A mocked route render reproduced the throw at `bc2c416` and verified the handled result. |
| P1 | An equipped obsolete or passive skill could use the default Power Strike calculation. Invalid numeric ranks also reached damage calculation. | The reducer accepts catalog active skills and integer ranks 1–5. Rejection tests check unchanged battle state and cover negative, fractional, and non-finite ranks. |
| P1 | Logout while the character write is pending during victory settlement. The old command proceeded to later writes. | Check the account between requests. The logout fixture verifies no progress write or unlock and confirms lock release. Already-sent requests can still complete. |
| P1, inherited | Two isolated client stores confirmed the same 5-gold stage and paid 10 gold for one cursor advance. | Open. Settlement uses sequential writes and lacks a durable receipt. The single-store lock only handles submissions in that store. |
| P2 | A Poison tick appeared only as a change to final HP. Lethal ticks skipped the cue, and Pip’s HUD showed phase 2 before the transition. | Present the Poison tick before retaliation or defeat and keep phase 1 visible until the transform begins. A mocked screen verified both lethal and nonlethal ticks and a threshold crossing with Slime. |
| P2 | Chapter 2’s result highlighted a completed road tile after an unconfirmed write. | Show the road advance on a matching confirmed win or in practice. Mocked results cover pending, unconfirmed, and confirmed states. |
| P3 | Chapter 2’s pickup text and owned-item badge pointed players to stage 5. | Both labels use the chapter’s Boss stage from the catalog. Mocked screens verified stages 5, 10, and 15 in English and Vietnamese. |

## Verification

- All 30 encounters across Chapters 1–3 cleared through the campaign commands with isolated repositories. Fixtures covered phase thresholds, lethal damage, Poison turn order, invalid and repeated actions, escape, failed saves, and account switches. Chapter 4 opened after the confirmed Chapter 3 win.
- A differential run matched **1,080 Chapter 1–2 combat traces and 180 reward plans** on valid inputs against `751f8b1`. The Chapter 1 rules fixture now uses catalog active skills for its existing victory assertions and explicitly checks that the former passive inputs are rejected.
- Mocked screens verified the Chapter 3 map and encounter IDs, optional Charm pickup, practice isolation, and the confirmed fragment unlock. Live account switching and RLS still need testing with isolated cloud accounts. Final art, effects, and battle timing need frontend verification.
- Typecheck, campaign command tests, game-rule tests, the balance script, and the offline Expo Web export passed. Run `npm run typecheck`, `node scripts/check-campaign-commands.mjs`, `npx tsx scripts/check-game-rules.ts`, and `node scripts/check-campaign-balance.mjs` from the app root.

## Seeded balance

`node scripts/check-campaign-balance.mjs --json` emits per-build totals. Use `--seed=N` to replay a seed. The run covered seeds 1–16, four classes, levels 1–3, bare and Worn Blade/Travel Cloak equipment, vitality and offense allocations where points exist, primary and secondary active skills, and four action policies. The 256-action bound never fired. Extreme valid stats, MP boundaries, and both escape outcomes were checked separately. These runs use fixed builds per encounter and do not model a player’s progression choices.

| Chapter and encounter | Battles | Win rate | Avg. actions | Avg. HP left | Avg. MP used | Avg. damage taken |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 ordinary | 18,432 | 100.0% | 2.57 | 103.32 | 13.24 | 16.35 |
| 1 Boss | 4,608 | 94.1% | 7.54 | 70.06 | 25.12 | 49.60 |
| 2 ordinary | 41,472 | 99.6% | 3.49 | 94.16 | 17.60 | 25.51 |
| 2 Boss | 4,608 | 87.2% | 6.34 | 50.91 | 26.51 | 68.76 |
| 3 ordinary | 55,296 | 96.9% | 4.62 | 77.83 | 22.35 | 41.84 |
| 3 trees | 9,216 | 92.8% | 5.29 | 63.03 | 24.74 | 56.64 |
| 3 Boss | 4,608 | 54.1% | 7.85 | 20.75 | 26.98 | 98.91 |

There were 132,717 wins and 5,523 defeats. Chapter 2 emitted 1,647 Poison and 5,574 Quicksand applications. Pip emitted 7,893 Slime and 3,105 Poison applications. In the two matching counterplay policies, always cleansing reduced Pip’s Poison damage from 2,168 to 55 HP across 1,152 fights per policy, but win rate fell from 67.5% to 58.2% because using the Charm lets Pip retaliate and delays lethal player damage. Chapter 2 win rate was 98.0% with either cleanse policy.

With starter equipment, +3 VIT, a rank-1 primary active skill, and careful timing against Slime, all four level-2 classes beat Pip in all 16 seeds when they skipped the optional Charm. Always cleansing dropped Assassin to 7/16 and Ranger to 14/16. Level-3 starter builds cleared Pip across all sampled counterplay configurations. The evidence supports retaining the current tuning and treating the Charm as situational. No live duration was measured.
