-- LifeQuest account-backed schema (fresh start, no local migrate)

CREATE TABLE public.players (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  gold INTEGER NOT NULL DEFAULT 0 CHECK (gold >= 0),
  lifetime_gold_earned INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_gold_earned >= 0),
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.characters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL UNIQUE REFERENCES public.players (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  class_id TEXT CHECK (
    class_id IS NULL OR class_id IN ('warrior', 'mage', 'assassin', 'ranger', 'rogue', 'cleric')
  ),
  avatar_id TEXT CHECK (
    avatar_id IS NULL OR avatar_id IN ('crest', 'wolf', 'raven', 'flame', 'moon', 'stag')
  ),
  level INTEGER NOT NULL CHECK (level >= 1),
  experience INTEGER NOT NULL CHECK (experience >= 0),
  unspent_stat_points INTEGER NOT NULL CHECK (unspent_stat_points >= 0),
  unspent_skill_points INTEGER NOT NULL DEFAULT 0 CHECK (unspent_skill_points >= 0),
  strength INTEGER NOT NULL CHECK (strength >= 0),
  vitality INTEGER NOT NULL CHECK (vitality >= 0),
  intelligence INTEGER NOT NULL CHECK (intelligence >= 0),
  agility INTEGER NOT NULL CHECK (agility >= 0),
  wisdom INTEGER NOT NULL CHECK (wisdom >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.quests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN (
      'health', 'fitness', 'learning', 'work',
      'mindfulness', 'social', 'creative', 'exploration', 'home'
    )
  ),
  difficulty TEXT NOT NULL CHECK (
    difficulty IN ('trivial', 'easy', 'normal', 'hard', 'epic', 'legendary')
  ),
  status TEXT NOT NULL CHECK (status IN ('active', 'completed')),
  experience_reward INTEGER NOT NULL CHECK (experience_reward >= 0),
  gold_reward INTEGER NOT NULL CHECK (gold_reward >= 0),
  quest_type TEXT NOT NULL CHECK (quest_type IN ('main', 'side', 'daily', 'weekly')),
  parent_quest_id UUID REFERENCES public.quests (id) ON DELETE SET NULL,
  due_on DATE,
  recurrence TEXT NOT NULL CHECK (recurrence IN ('none', 'daily', 'weekly')),
  is_required BOOLEAN NOT NULL DEFAULT FALSE,
  archived_at TIMESTAMPTZ,
  source TEXT NOT NULL CHECK (source IN ('system', 'custom')),
  template_id TEXT,
  assigned_period TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_quests_player_status ON public.quests (player_id, status);
CREATE UNIQUE INDEX idx_quests_system_template
  ON public.quests (player_id, template_id)
  WHERE source = 'system' AND template_id IS NOT NULL;

CREATE TABLE public.quest_occurrences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  quest_id UUID NOT NULL REFERENCES public.quests (id) ON DELETE CASCADE,
  period_key TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'completed')),
  experience_reward INTEGER NOT NULL CHECK (experience_reward >= 0),
  gold_reward INTEGER NOT NULL CHECK (gold_reward >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  UNIQUE (quest_id, period_key)
);

CREATE INDEX idx_quest_occurrences_player ON public.quest_occurrences (player_id);

CREATE TABLE public.quest_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  quest_id UUID NOT NULL REFERENCES public.quests (id) ON DELETE CASCADE,
  occurrence_id UUID REFERENCES public.quest_occurrences (id) ON DELETE SET NULL,
  experience_awarded INTEGER NOT NULL CHECK (experience_awarded >= 0),
  gold_awarded INTEGER NOT NULL CHECK (gold_awarded >= 0),
  base_experience INTEGER NOT NULL DEFAULT 0,
  bonus_experience INTEGER NOT NULL DEFAULT 0,
  bonus_lines JSONB NOT NULL DEFAULT '[]'::jsonb,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  quest_type TEXT,
  category TEXT,
  period_key TEXT
);

CREATE UNIQUE INDEX idx_quest_completions_once
  ON public.quest_completions (quest_id)
  WHERE occurrence_id IS NULL;
CREATE UNIQUE INDEX idx_quest_completions_occurrence
  ON public.quest_completions (occurrence_id)
  WHERE occurrence_id IS NOT NULL;
CREATE INDEX idx_quest_completions_player ON public.quest_completions (player_id);

CREATE TABLE public.items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  rarity TEXT NOT NULL CHECK (
    rarity IN ('common', 'uncommon', 'rare', 'epic', 'legendary')
  ),
  slot TEXT CHECK (slot IS NULL OR slot IN ('weapon', 'armor', 'accessory')),
  strength_bonus INTEGER NOT NULL DEFAULT 0 CHECK (strength_bonus >= 0),
  vitality_bonus INTEGER NOT NULL DEFAULT 0 CHECK (vitality_bonus >= 0),
  intelligence_bonus INTEGER NOT NULL DEFAULT 0 CHECK (intelligence_bonus >= 0),
  agility_bonus INTEGER NOT NULL DEFAULT 0 CHECK (agility_bonus >= 0),
  wisdom_bonus INTEGER NOT NULL DEFAULT 0 CHECK (wisdom_bonus >= 0),
  gold_value INTEGER NOT NULL DEFAULT 0 CHECK (gold_value >= 0)
);

CREATE TABLE public.inventory_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES public.items (id),
  quantity INTEGER NOT NULL CHECK (quantity >= 1),
  acquired_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (player_id, item_id)
);

CREATE TABLE public.equipment (
  player_id UUID PRIMARY KEY REFERENCES public.players (id) ON DELETE CASCADE,
  weapon_item_id TEXT REFERENCES public.items (id),
  armor_item_id TEXT REFERENCES public.items (id),
  accessory_item_id TEXT REFERENCES public.items (id),
  CONSTRAINT equipment_distinct_slots CHECK (
    (weapon_item_id IS NULL OR weapon_item_id IS DISTINCT FROM armor_item_id)
    AND (weapon_item_id IS NULL OR weapon_item_id IS DISTINCT FROM accessory_item_id)
    AND (armor_item_id IS NULL OR armor_item_id IS DISTINCT FROM accessory_item_id)
  )
);

CREATE TABLE public.character_skills (
  character_id UUID NOT NULL REFERENCES public.characters (id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL,
  skill_level INTEGER NOT NULL DEFAULT 1 CHECK (skill_level >= 1),
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (character_id, skill_id)
);

CREATE TABLE public.character_equipped_skills (
  character_id UUID NOT NULL REFERENCES public.characters (id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL,
  slot INTEGER NOT NULL CHECK (slot >= 0 AND slot < 5),
  PRIMARY KEY (character_id, slot),
  UNIQUE (character_id, skill_id)
);

CREATE TABLE public.achievement_unlocks (
  player_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL,
  milestone_id TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  gold_awarded INTEGER NOT NULL DEFAULT 0,
  experience_awarded INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (player_id, milestone_id)
);

CREATE TABLE public.achievement_streaks (
  player_id UUID PRIMARY KEY REFERENCES public.players (id) ON DELETE CASCADE,
  daily_streak INTEGER NOT NULL DEFAULT 0,
  daily_last_period TEXT,
  weekly_streak INTEGER NOT NULL DEFAULT 0,
  weekly_last_period TEXT
);

CREATE TABLE public.campaign_progress (
  player_id UUID PRIMARY KEY REFERENCES public.players (id) ON DELETE CASCADE,
  chapter_index INTEGER NOT NULL DEFAULT 1 CHECK (chapter_index >= 1),
  stages_cleared INTEGER NOT NULL DEFAULT 0 CHECK (stages_cleared >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.settings (
  player_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (player_id, key)
);

-- Seed equipment catalog (ids must match src/domain/catalog/items.ts)
INSERT INTO public.items (id, name, description, rarity, slot, strength_bonus, vitality_bonus, intelligence_bonus, agility_bonus, wisdom_bonus, gold_value) VALUES
  ('worn-blade', 'Worn Blade', '', 'common', 'weapon', 1, 0, 0, 0, 0, 45),
  ('hunting-bow', 'Hunting Bow', '', 'uncommon', 'weapon', 0, 0, 0, 2, 0, 110),
  ('oak-staff', 'Oak Staff', '', 'uncommon', 'weapon', 0, 0, 1, 0, 1, 110),
  ('wayfarer-spear', 'Wayfarer Spear', '', 'rare', 'weapon', 1, 1, 0, 2, 0, 200),
  ('travel-cloak', 'Travel Cloak', '', 'common', 'armor', 0, 1, 0, 0, 0, 45),
  ('leather-jerkin', 'Leather Jerkin', '', 'uncommon', 'armor', 0, 1, 0, 1, 0, 110),
  ('scholar-robe', 'Scholar Robe', '', 'rare', 'armor', 0, 0, 2, 0, 1, 200),
  ('pathfinder-coat', 'Pathfinder Coat', '', 'rare', 'armor', 0, 2, 0, 1, 0, 200),
  ('copper-band', 'Copper Band', '', 'common', 'accessory', 0, 0, 0, 0, 1, 45),
  ('focus-charm', 'Focus Charm', '', 'uncommon', 'accessory', 0, 0, 2, 0, 0, 110),
  ('swift-band', 'Swift Band', '', 'uncommon', 'accessory', 0, 0, 0, 1, 1, 110),
  ('heartwood-locket', 'Heartwood Locket', '', 'rare', 'accessory', 1, 1, 0, 0, 2, 200);

-- RLS
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quest_occurrences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quest_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_equipped_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievement_unlocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievement_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY players_select ON public.players FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id);
CREATE POLICY players_insert ON public.players FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = id);
CREATE POLICY players_update ON public.players FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id) WITH CHECK ((SELECT auth.uid()) = id);

CREATE POLICY characters_select ON public.characters FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = player_id);
CREATE POLICY characters_insert ON public.characters FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = player_id);
CREATE POLICY characters_update ON public.characters FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);

CREATE POLICY quests_all ON public.quests FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);
CREATE POLICY quest_occurrences_all ON public.quest_occurrences FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);
CREATE POLICY quest_completions_all ON public.quest_completions FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);

CREATE POLICY items_select ON public.items FOR SELECT TO authenticated USING (true);

CREATE POLICY inventory_all ON public.inventory_entries FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);
CREATE POLICY equipment_all ON public.equipment FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);

CREATE POLICY character_skills_all ON public.character_skills FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.characters c
      WHERE c.id = character_id AND c.player_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.characters c
      WHERE c.id = character_id AND c.player_id = (SELECT auth.uid())
    )
  );

CREATE POLICY character_equipped_skills_all ON public.character_equipped_skills FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.characters c
      WHERE c.id = character_id AND c.player_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.characters c
      WHERE c.id = character_id AND c.player_id = (SELECT auth.uid())
    )
  );

CREATE POLICY achievement_unlocks_all ON public.achievement_unlocks FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);
CREATE POLICY achievement_streaks_all ON public.achievement_streaks FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);
CREATE POLICY campaign_progress_all ON public.campaign_progress FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);
CREATE POLICY settings_all ON public.settings FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
