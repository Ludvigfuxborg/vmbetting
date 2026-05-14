import { useMemo, useState } from "react";
import type { GroupLetter } from "@/lib/scoring";
import { GROUP_LETTERS } from "@/lib/scoring";
import type { Team } from "@/hooks/useTeamsMatches";
import type { GroupSlots } from "@/tippa/draft";

export function GroupStep({
  teams,
  slots,
  setSlots,
}: {
  teams: Team[];
  slots: GroupSlots;
  setSlots: (next: GroupSlots) => void;
}) {
  const [tapPick, setTapPick] = useState<{ g: GroupLetter; id: string } | null>(null);

  const byGroup = useMemo(() => {
    const m = new Map<string, Team[]>();
    for (const t of teams) {
      if (!m.has(t.group_letter)) m.set(t.group_letter, []);
      m.get(t.group_letter)!.push(t);
    }
    for (const [, arr] of m) arr.sort((a, b) => a.sort_order - b.sort_order);
    return m;
  }, [teams]);

  const setGroup = (g: GroupLetter, next: (string | null)[]) => {
    setSlots({ ...slots, [g]: next });
  };

  const onDragStart = (e: React.DragEvent, teamId: string) => {
    e.dataTransfer.setData("text/team-id", teamId);
    e.dataTransfer.effectAllowed = "move";
  };

  const onDropSlot = (e: React.DragEvent, g: GroupLetter, idx: number) => {
    e.preventDefault();
    const tid = e.dataTransfer.getData("text/team-id");
    if (!tid) return;
    const cur = [...(slots[g] ?? [null, null, null, null])];
    const prevIdx = cur.findIndex((x) => x === tid);
    if (prevIdx >= 0) cur[prevIdx] = null;
    cur[idx] = tid;
    setGroup(g, cur);
    setTapPick(null);
  };

  const allowDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const poolFor = (g: GroupLetter) => {
    const used = new Set((slots[g] ?? []).filter(Boolean) as string[]);
    return (byGroup.get(g) ?? []).filter((t) => !used.has(t.id));
  };

  const placeTap = (g: GroupLetter, idx: number) => {
    if (!tapPick || tapPick.g !== g) return;
    const tid = tapPick.id;
    const cur = [...(slots[g] ?? [null, null, null, null])];
    const prevIdx = cur.findIndex((x) => x === tid);
    if (prevIdx >= 0) cur[prevIdx] = null;
    cur[idx] = tid;
    setGroup(g, cur);
    setTapPick(null);
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {GROUP_LETTERS.map((g) => (
        <div className="group-box" key={g}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
            <div style={{ fontWeight: 900 }}>Grupp {g}</div>
            <button type="button" className="btn btn-ghost" style={{ padding: "8px 10px" }} onClick={() => setGroup(g, [null, null, null, null])}>
              Rensa
            </button>
          </div>
          <div className="muted" style={{ fontSize: 13, marginBottom: 10 }}>
            Dra lag till placering 1–4, eller välj ett lag nedan och tryck sedan på en plats.
          </div>

          <div className="slots">
            {(slots[g] ?? [null, null, null, null]).map((tid, idx) => {
              const t = tid ? teams.find((x) => x.id === tid) : null;
              const activeTap = tapPick?.g === g && tapPick?.id && !tid;
              return (
                <div
                  key={idx}
                  className="slot"
                  data-active={activeTap ? "true" : "false"}
                  onDragOver={allowDrop}
                  onDrop={(e) => onDropSlot(e, g, idx)}
                  role="button"
                  tabIndex={0}
                  onClick={() => placeTap(g, idx)}
                >
                  <div style={{ fontWeight: 800, color: "var(--muted)", width: 26 }}>{idx + 1}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {t ? (
                      <div
                        className="team-line"
                        draggable
                        onDragStart={(e) => onDragStart(e, t.id)}
                        style={{ cursor: "grab" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setTapPick({ g, id: t.id });
                        }}
                      >
                        <span style={{ fontSize: 18 }}>{t.flag}</span>
                        <span style={{ fontWeight: 750 }}>{t.name}</span>
                      </div>
                    ) : (
                      <span className="muted">Tom plats</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 10, fontWeight: 800, fontSize: 13 }}>Kvar att placera</div>
          <div className="pool">
            {poolFor(g).map((t) => {
              const on = tapPick?.g === g && tapPick.id === t.id;
              return (
                <div
                  key={t.id}
                  className="pool-item"
                  data-selected={on ? "true" : "false"}
                  draggable
                  onDragStart={(e) => onDragStart(e, t.id)}
                  style={{ cursor: "grab" }}
                  onClick={() => setTapPick((cur) => (cur?.g === g && cur.id === t.id ? null : { g, id: t.id }))}
                >
                  <span style={{ fontSize: 18 }}>{t.flag}</span>
                  <span style={{ fontWeight: 700 }}>{t.name}</span>
                </div>
              );
            })}
            {!poolFor(g).length && <div className="muted" style={{ fontSize: 13 }}>Klart för grupp {g}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}
