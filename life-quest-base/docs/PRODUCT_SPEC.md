# LifeQuest product scope

LifeQuest is a single-player companion for personal effort. A person turns real activities into quests. Completing a quest grants experience and gold, and the character advances through levels, attributes, class, skills, and equipment. The tone is a dark-fantasy record book, not a productivity dashboard.

This version has no accounts, no server, and no shared world. The save stays on the device.

## Destinations

The app has five tabs.

| Tab | Role |
| --- | --- |
| Home | The current character, experience, gold, and active quests |
| Quests | The quest log and the quest board: the main story, today's dailies, this week's quests, accepted side quests, and quests the player wrote |
| Story | Turn-based campaign stages (Attack / Skill / Run). Separate from the IRL Main Story quest board |
| Character | Identity, attribute allocation, profile editing, equipment, inventory, and skills |
| Rewards | Gold on hand, gold earned, and the equipment shop |
| Progress | Level progress, milestone achievements, and reward history |

## What the player keeps

- A player record: name, gold on hand, and gold earned over the life of the save
- One character: name, class, level, experience, unspent attribute points, and five attributes
- Quests, with a type, a source (system or custom), an optional template, a category, a difficulty, an optional parent, an optional due date, and a stored reward
- One completion record for each one-time quest, and one for each daily or weekly occurrence
- Items, inventory quantities, and three equipment slots: weapon, armor, accessory
- Skills tied to a class
- Achievements and the moment each one opened

Categories are Health, Fitness, Learning, Work, Mindfulness, Social, Creative, Exploration, and Home. Difficulties are Trivial, Easy, Normal, Hard, Epic, and Legendary. Classes offered in onboarding are Warrior, Mage, Assassin, and Ranger. Attributes are Strength, Vitality, Intelligence, Agility, and Wisdom. A class does not restrict quests.

The numbers and the effects of those choices are defined in [GAME_RULES.md](./GAME_RULES.md).

The app supports English and Vietnamese. The device language selects Vietnamese when that is the device language, and English otherwise. Settings stores the choice and updates the open screens.

## What is in place

The app opens on the five destinations. A device with an existing save goes to Home and keeps that save. A device with no save goes through onboarding, then Home. Mobile uses the bottom tab bar. Tablet and desktop use a left sidebar. Quest completion can still be committed through `completeQuest`.

The screens show the save. The quest log can create, edit, complete, archive, and delete eligible custom quests. The game also posts a short main story, three daily quests, three weekly quests, and a board of side quests the player can accept. The character screen spends unspent attribute points, renames the character, and changes the avatar. The class stays as chosen. Each class has three passive skills, opened at levels 1, 5, and 10. A matching skill adds a small amount of experience when a quest is completed. A future level grants 3 attribute points. A save keeps the unspent points it already has. A completed quest shows the stored base experience, each passive bonus, the total, and the gold. When that completion also gains levels, the same notice shows the new level and the attribute points already granted. Dismissing it leaves the save unchanged. The rewards screen sells a fixed catalog of equipment for gold. The character screen equips and unequips owned pieces. Effective attributes include those bonuses. The stored attributes stay as allocated. The progress screen tracks milestone achievements. A milestone opens from gameplay and grants its stored gold and experience once. The reward notice shows quest rewards and any milestones that opened with them. Dismissing the notice leaves the save unchanged.
