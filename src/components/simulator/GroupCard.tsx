import { useMemo, useState } from "react";
import type { GroupLetter } from "@/lib/scoring";
import type { Team } from "@/hooks/useTeams";
import type { GroupSlots } from "@/tippa/draft";
import { RankingSlot } from "./RankingSlot";
import { TeamPill } from "./TeamPill";

export function GroupCard({
  group,
  teams,
  slots,
  setSlots,
}: {
  group: GroupLetter;
  teams: Team[];
  slots: GroupSlots;
  setSlots: (s: GroupSlots) => void;
}) {
  const [tapPick, setTapPick] = useState<string | null>(null);
  const order = slots[group] ?? [null, null, null, null];

  const pool = useMemo(() => {
    const used = new Set(order.filter(Boolean) as string[]);
    return teams.filter((t) => !used.has(t.id));
  }, [order, teams]);

  const setGroup = (next: (string | null)[]) => setSlots({ ...slots, [group]: next });

  const onDropSlot = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    const tid = e.dataTransfer.getData("text/team-id");
    if (!tid) return;
    const cur = [...order];
    const prevIdx = cur.findIndex((x) => x === tid);
    if (prevIdx >= 0) cur[prevIdx] = null;
    cur[idx] = tid;
    setGroup(cur);
    setTapPick(null);
  };

  const placeTap = (idx: number) => {
    if (!tapPick) return;
    const cur = [...order];
    const prevIdx = cur.findIndex((x) => x === tapPick);
    if (prevIdx >= 0) cur[prevIdx] = null;
    cur[idx] = tapPick;
    setGroup(cur);
    setTapPick(null);
  };

  const teamById = new Map(teams.map((t) => [t.id, t]));

  return (
    <article className="group-card">
      <div className="group-card-head">
        <h3 className="group-card-title">Grupp {group}</h3>
        <button type="button" className="btn-text" onClick={() => setGroup([null, null, null, null])}>
          Rensa
        </button>
      </div>
      <div className="group-card-pool">
        {pool.map((t) => (
          <TeamPill
            key={t.id}
            team={t}
            selected={tapPick === t.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("text/team-id", t.id);
              e.dataTransfer.effectAllowed = "move";
            }}
            onClick={() => setTapPick((c) => (c === t.id ? null : t.id))}
          />
        ))}
      </div>
      <div className="group-card-slots">
        {order.map((tid, idx) => (
          <RankingSlot
            key={idx}
            position={idx + 1}
            team={tid ? teamById.get(tid) ?? null : null}
            active={Boolean(tapPick) && !tid}
            onClick={() => placeTap(idx)}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
            }}
            onDrop={(e) => onDropSlot(e, idx)}
          />
        ))}
      </div>
    </article>
  );
}
