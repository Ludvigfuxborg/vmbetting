import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type Team = { id: string; name: string; flag: string; group_letter: string; sort_order: number };
export type Match = {
  id: string;
  round: number;
  match_order: number;
  home_team_id: string;
  away_team_id: string;
};

export function useTeamsMatches() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [{ data: t, error: e1 }, { data: m, error: e2 }] = await Promise.all([
        supabase.from("teams").select("id,name,flag,group_letter,sort_order").order("group_letter", { ascending: true }).order("sort_order", { ascending: true }),
        supabase.from("matches").select("id,round,match_order,home_team_id,away_team_id").order("round", { ascending: true }).order("match_order", { ascending: true }),
      ]);
      if (!alive) return;
      if (e1 || e2) setError(e1?.message ?? e2?.message ?? "Fel");
      setTeams((t ?? []) as Team[]);
      setMatches((m ?? []) as Match[]);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const teamById = new Map((teams ?? []).map((x) => [x.id, x]));

  return { teams, matches, teamById, error, loading: !teams || !matches };
}
