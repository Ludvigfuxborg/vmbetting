import { GROUP_LETTERS } from "@/lib/scoring";
import type { Team } from "@/hooks/useTeams";
import type { GroupSlots } from "@/tippa/draft";
import { SectionHeading } from "./SectionHeading";
import { GroupCard } from "./GroupCard";

export function GroupStageSimulator({
  teams,
  slots,
  setSlots,
}: {
  teams: Team[];
  slots: GroupSlots;
  setSlots: (s: GroupSlots) => void;
}) {
  const byGroup = new Map<string, Team[]>();
  for (const t of teams) {
    if (!byGroup.has(t.group_letter)) byGroup.set(t.group_letter, []);
    byGroup.get(t.group_letter)!.push(t);
  }
  for (const [, arr] of byGroup) arr.sort((a, b) => a.sort_order - b.sort_order);

  return (
    <section>
      <SectionHeading
        title="GRUPPSPEL"
        subtitle="Gruppvinnare, grupptvåor och de åtta bästa grupptreorna går vidare till 16-delsfinal."
      />
      <div className="group-grid">
        {GROUP_LETTERS.map((g) => (
          <GroupCard key={g} group={g} teams={byGroup.get(g) ?? []} slots={slots} setSlots={setSlots} />
        ))}
      </div>
    </section>
  );
}
