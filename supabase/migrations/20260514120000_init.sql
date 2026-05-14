-- VM 2026 family tips — schema + RLS
-- Public reads: teams, matches, leaderboard, submitted participants (name only for listing)
-- Writes for predictions/results: service role (Edge Functions) only

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE public.teams (
  id uuid PRIMARY KEY,
  name text NOT NULL UNIQUE,
  group_letter text NOT NULL,
  flag text NOT NULL,
  sort_order integer NOT NULL,
  CONSTRAINT teams_group_sort UNIQUE (group_letter, sort_order)
);

CREATE TABLE public.participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  submitted_at timestamptz,
  is_submitted boolean NOT NULL DEFAULT false,
  total_points integer NOT NULL DEFAULT 0,
  email_sent boolean NOT NULL DEFAULT false,
  email_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT participants_submitted_consistency CHECK (
    (is_submitted = false AND submitted_at IS NULL)
    OR (is_submitted = true AND submitted_at IS NOT NULL)
  )
);

CREATE TABLE public.group_standing_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  group_letter text NOT NULL,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE RESTRICT,
  predicted_position integer NOT NULL CHECK (predicted_position BETWEEN 1 AND 4),
  UNIQUE (participant_id, group_letter, team_id),
  UNIQUE (participant_id, group_letter, predicted_position)
);

CREATE TABLE public.actual_group_standings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_letter text NOT NULL,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  actual_position integer NOT NULL CHECK (actual_position BETWEEN 1 AND 4),
  UNIQUE (group_letter, team_id),
  UNIQUE (group_letter, actual_position)
);

CREATE TABLE public.matches (
  id uuid PRIMARY KEY,
  round integer NOT NULL CHECK (round IN (1, 2, 3)),
  match_order integer NOT NULL,
  home_team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE RESTRICT,
  away_team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE RESTRICT,
  UNIQUE (round, match_order)
);

CREATE TABLE public.match_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  match_id uuid NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  prediction text NOT NULL CHECK (prediction IN ('1', 'X', '2')),
  UNIQUE (participant_id, match_id)
);

CREATE TABLE public.actual_match_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL UNIQUE REFERENCES public.matches(id) ON DELETE CASCADE,
  actual_result text NOT NULL CHECK (actual_result IN ('1', 'X', '2'))
);

CREATE TABLE public.knockout_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  stage text NOT NULL,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE RESTRICT,
  UNIQUE (participant_id, stage, team_id)
);

CREATE TABLE public.actual_knockout_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stage text NOT NULL,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  UNIQUE (stage, team_id)
);

CREATE TABLE public.medal_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  medal text NOT NULL CHECK (medal IN ('gold', 'silver', 'bronze')),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE RESTRICT,
  UNIQUE (participant_id, medal)
);

CREATE TABLE public.actual_medals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medal text NOT NULL UNIQUE CHECK (medal IN ('gold', 'silver', 'bronze')),
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE RESTRICT
);

CREATE TABLE public.bonus_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL UNIQUE REFERENCES public.participants(id) ON DELETE CASCADE,
  sweden_first_scorer text NOT NULL DEFAULT '',
  top_scorer text NOT NULL DEFAULT '',
  top_scorer_goals integer
);

CREATE TABLE public.actual_bonus_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sweden_first_scorer text,
  top_scorer text,
  top_scorer_goals integer
);

CREATE TABLE public.leaderboard (
  participant_id uuid PRIMARY KEY REFERENCES public.participants(id) ON DELETE CASCADE,
  total_points integer NOT NULL DEFAULT 0,
  group_position_points integer NOT NULL DEFAULT 0,
  group_match_points integer NOT NULL DEFAULT 0,
  knockout_points integer NOT NULL DEFAULT 0,
  medal_points integer NOT NULL DEFAULT 0,
  bonus_points integer NOT NULL DEFAULT 0,
  tie_breaker_difference integer,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.scoring_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  category text NOT NULL,
  description text NOT NULL,
  points integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_participants_submitted ON public.participants (is_submitted, submitted_at);
CREATE INDEX idx_leaderboard_points ON public.leaderboard (total_points DESC, tie_breaker_difference ASC NULLS LAST);
CREATE INDEX idx_scoring_logs_participant ON public.scoring_logs (participant_id);

ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_standing_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.actual_group_standings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.actual_match_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knockout_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.actual_knockout_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medal_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.actual_medals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bonus_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.actual_bonus_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scoring_logs ENABLE ROW LEVEL SECURITY;

-- Public read fixtures
CREATE POLICY teams_select_public ON public.teams FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY matches_select_public ON public.matches FOR SELECT TO anon, authenticated USING (true);

-- Leaderboard + submitted participants visible to everyone
CREATE POLICY leaderboard_select_public ON public.leaderboard FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY participants_select_submitted ON public.participants
  FOR SELECT TO anon, authenticated USING (is_submitted = true);

-- No other policies on sensitive tables: anon/authenticated have no access by default.

-- Service role (Edge Functions) bypasses RLS in Supabase.
