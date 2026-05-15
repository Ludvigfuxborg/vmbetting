import type { Team } from "@/hooks/useTeams";
import { TeamPill } from "./TeamPill";

export function RankingSlot({
  position,
  team,
  active,
  onClick,
  onDrop,
  onDragOver,
}: {
  position: number;
  team: Team | null;
  active?: boolean;
  onClick?: () => void;
  onDrop?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
}) {
  return (
    <div
      className="rank-slot"
      data-active={active ? "true" : "false"}
      onClick={onClick}
      onDrop={onDrop}
      onDragOver={onDragOver}
      role="button"
      tabIndex={0}
    >
      <span className="rank-slot-num">{position}</span>
      <div className="rank-slot-body">
        {team ? (
          <TeamPill
            team={team}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("text/team-id", team.id);
              e.dataTransfer.effectAllowed = "move";
            }}
          />
        ) : (
          <span className="rank-slot-empty">Välj lag</span>
        )}
      </div>
    </div>
  );
}
