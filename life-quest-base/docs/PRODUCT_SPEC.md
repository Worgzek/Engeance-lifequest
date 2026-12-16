# LifeQuest product scope

LifeQuest is a dark-fantasy, single-player companion for personal effort. Players turn real activities into quests. Completing a quest grants experience and gold, and the character advances through levels, attributes, class, skills, and equipment.

Players sign in or create an account through Supabase Auth. Supabase Postgres stores one character save per account. Row-level security scopes player data to the signed-in account. Saves from the former local SQLite version are not migrated.

## Destinations

The app has six main destinations. Settings opens separately.

| Tab | Role |
| --- | --- |
| Home | The current character, experience, gold, and active quests |
| Quests | The quest log and the quest board: the main story, today's dailies, this week's quests, accepted side quests, and quests the player wrote |
| Story | Turn-based campaign stages with Attack, Skill, Run, and story items, separate from the Main Story quest board. Chapter 1 uses Shield and Enrage. Chapter 2 crosses the Desert to a key-gated Ancient Temple finale with Poison and Quicksand. Chapter 3 crosses the Swamp to the Frog Emperor, who uses Slime and Toxic Spores. The Chapter 3 arena art and effects need frontend integration. |
| Character | Identity, attribute allocation, profile editing, equipment, inventory, and skills |
| Rewards | Gold on hand, gold earned, and the equipment shop |
| Progress | Level progress, milestone achievements, and reward history |

## What the player keeps

- A player record: name, gold on hand, and gold earned over the life of the save
- One character: name, class, level, experience, unspent attribute and skill points, and five attributes
- Quests, with a type, a source (system or custom), an optional template, a category, a difficulty, an optional parent, an optional due date, and a stored reward
- One completion record for each one-time quest, and one for each daily or weekly occurrence
- Items, inventory quantities, and three equipment slots: weapon, armor, accessory
- Skills tied to a class
- Achievements and the moment each one opened
- Confirmed campaign progress, which determines story-item ownership and the unlocked painting fragments for Chapters 1–3

In Chapter 1, both Fight Next Stage and Continue Chapter 1 open the next saved encounter. After a confirmed boss victory, the results screen offers Continue to Chapter 2. Replay Chapter 1 opens a practice run after the chapter is cleared.

In Chapters 1 and 2, a character with an empty active-skill loadout can use Power Strike directly from the battle controls.

Categories are Health, Fitness, Learning, Work, Mindfulness, Social, Creative, Exploration, and Home. Difficulties are Trivial, Easy, Normal, Hard, Epic, and Legendary. Classes offered in onboarding are Warrior, Mage, Assassin, and Ranger. Attributes are Strength, Vitality, Intelligence, Agility, and Wisdom. A class does not restrict quests.

The numbers and the effects of those choices are defined in [GAME_RULES.md](./GAME_RULES.md).

The app supports English and Vietnamese. The device language selects Vietnamese when that is the device language, and English otherwise. Settings stores the choice and updates the open screens.

## What is in place

After sign-in, an account with an existing save opens Home. A new account completes onboarding first. Mobile uses the bottom tab bar. Tablet and desktop use a left sidebar.

The screens show the save. The quest log can create, edit, complete, archive, and delete eligible custom quests. The game also posts a short main story, three daily quests, three weekly quests, and a board of side quests the player can accept. The character screen spends unspent attribute points, renames the character, and changes the avatar. The class stays as chosen. Each class has a branching skill tree. Matching passive skills can add experience when a quest is completed. Each level grants 3 attribute points and 2 skill points. A save keeps the unspent points it already has. A completed quest shows the stored base experience, each passive bonus, the total, and the gold. When that completion also gains levels, the same notice shows the new level and the attribute points already granted. Dismissing it leaves the save unchanged. The rewards screen sells a fixed catalog of equipment for gold. The character screen equips and unequips owned pieces. Effective attributes include those bonuses. The stored attributes stay as allocated. The progress screen tracks milestone achievements. A milestone opens from gameplay and grants its stored gold and experience once. The reward notice shows quest rewards and any milestones that opened with them. Dismissing the notice leaves the save unchanged.
