import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type Team = { id: string; name: string; flag: string; group_letter: string; sort_order: number };

export function useTeams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data, error: e } = await supabase
        .from("teams")
        .select("id,name,flag,group_letter,sort_order")
        .order("group_letter", { ascending: true })
        .order("sort_order", { ascending: true });
      if (!alive) return;
      if (e) setError(e.message);
      setTeams((data ?? []) as Team[]);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const teamById = new Map((teams ?? []).map((x) => [x.id, x]));

  return { teams, teamById, error, loading: !teams };
}
