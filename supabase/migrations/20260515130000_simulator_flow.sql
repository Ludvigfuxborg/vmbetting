-- Simulator flow: third-place picks, bracket match winners, per-stage leaderboard columns

CREATE TABLE public.third_place_predictions (
  participant_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE RESTRICT,
  PRIMARY KEY (participant_id, team_id)
);

CREATE TABLE public.actual_third_place (
  team_id uuid PRIMARY KEY REFERENCES public.teams(id) ON DELETE CASCADE
);

CREATE TABLE public.bracket_match_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
  stage text NOT NULL CHECK (stage IN ('r32', 'r16', 'qf', 'sf', 'final')),
  match_index integer NOT NULL CHECK (match_index >= 0),
  home_team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE RESTRICT,
  away_team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE RESTRICT,
  winner_team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE RESTRICT,
  UNIQUE (participant_id, stage, match_index)
);

ALTER TABLE public.leaderboard
  ADD COLUMN IF NOT EXISTS round_32_points integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS round_16_points integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS quarter_points integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS semi_points integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS final_points integer NOT NULL DEFAULT 0;

ALTER TABLE public.third_place_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.actual_third_place ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bracket_match_predictions ENABLE ROW LEVEL SECURITY;
