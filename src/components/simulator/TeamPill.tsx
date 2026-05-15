import type { Team } from "@/hooks/useTeams";

export function TeamPill({
  team,
  selected,
  onClick,
  draggable,
  onDragStart,
}: {
  team: Team;
  selected?: boolean;
  onClick?: () => void;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
}) {
  return (
    <button
      type="button"
      className="team-pill"
      data-selected={selected ? "true" : "false"}
      onClick={onClick}
      draggable={draggable}
      onDragStart={onDragStart}
    >
      <span className="team-pill-flag">{team.flag}</span>
      <span className="team-pill-name">{team.name}</span>
    </button>
  );
}
