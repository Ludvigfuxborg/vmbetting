import { getAllThirdPlaceTeams } from "@/lib/bracket";
import type { Team } from "@/hooks/useTeams";
import type { GroupSlots } from "@/tippa/draft";
import { SectionHeading } from "./SectionHeading";
import { TeamPill } from "./TeamPill";

export function ThirdPlaceSelector({
  slots,
  selected,
  setSelected,
  teamById,
}: {
  slots: GroupSlots;
  selected: string[];
  setSelected: (ids: string[]) => void;
  teamById: Map<string, Team>;
}) {
  const thirds = getAllThirdPlaceTeams(slots);
  const count = selected.length;

  const toggle = (id: string) => {
    if (selected.includes(id)) {
      setSelected(selected.filter((x) => x !== id));
      return;
    }
    if (selected.length >= 8) return;
    setSelected([...selected, id]);
  };

  return (
    <section>
      <SectionHeading title="BÄSTA GRUPPTREOR" subtitle="Välj de 8 grupptreor du tror går vidare." />
      <p className="sim-counter" data-complete={count === 8 ? "true" : "false"}>
        {count}/8 valda
      </p>
      <div className="third-grid">
        {thirds.map(({ group, teamId }) => {
          const team = teamById.get(teamId);
          if (!team) return null;
          const on = selected.includes(teamId);
          return (
            <button
              key={teamId}
              type="button"
              className="third-card"
              data-selected={on ? "true" : "false"}
              onClick={() => toggle(teamId)}
            >
              <span className="third-card-group">Grupp {group}</span>
              <TeamPill team={team} selected={on} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
