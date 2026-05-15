import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  allWinnersPicked,
  deriveMedals,
  getMatchesForStage,
  type BracketStage,
} from "@/lib/bracket";
import { useTeams } from "@/hooks/useTeams";
import { BonusQuestions } from "@/components/simulator/BonusQuestions";
import { BracketRound } from "@/components/simulator/BracketRound";
import { GroupStageSimulator } from "@/components/simulator/GroupStageSimulator";
import { MedalSelector } from "@/components/simulator/MedalSelector";
import { ReviewPrediction } from "@/components/simulator/ReviewPrediction";
import { ThirdPlaceSelector } from "@/components/simulator/ThirdPlaceSelector";
import { invokeFunction } from "@/lib/edge";
import {
  clearDraft,
  emptyDraft,
  groupsComplete,
  loadDraft,
  saveDraft,
  setBracketWinner,
  thirdPlaceComplete,
  type Draft,
} from "@/tippa/draft";
import { buildSubmitPayload } from "@/tippa/submitPayload";

const TOTAL_STEPS = 10;

export function TippaPage() {
  const nav = useNavigate();
  const { teams, teamById, error, loading } = useTeams();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft());
  const [hydrated, setHydrated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [acceptLock, setAcceptLock] = useState(false);

  useEffect(() => {
    const x = loadDraft();
    if (x) {
      setDraft(x.draft);
      setStep(x.step);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveDraft(draft, step);
  }, [draft, step, hydrated]);

  const canNext = useMemo(() => {
    if (!teams) return false;
    switch (step) {
      case 1:
        return draft.fullName.trim().length >= 2;
      case 2:
        return groupsComplete(draft.groupSlots);
      case 3:
        return thirdPlaceComplete(draft.thirdPlaceSelected);
      case 4:
        return allWinnersPicked("r32", draft.bracketWinners.r32);
      case 5:
        return allWinnersPicked("r16", draft.bracketWinners.r16);
      case 6:
        return allWinnersPicked("qf", draft.bracketWinners.qf);
      case 7:
        return allWinnersPicked("sf", draft.bracketWinners.sf);
      case 8:
        return Boolean(draft.bracketWinners.final) && Boolean(draft.bronzeTeamId) && Boolean(deriveMedals(draft.bracketWinners, draft.bronzeTeamId));
      case 9:
        return true;
      case 10:
        return acceptLock && canCompleteAll(draft);
      default:
        return false;
    }
  }, [acceptLock, draft, step, teams]);

  const pickWinner = (stage: BracketStage, matchIndex: number, teamId: string) => {
    setDraft((d) => ({
      ...d,
      bracketWinners: setBracketWinner(d.bracketWinners, stage, matchIndex, teamId),
      bronzeTeamId: stage === "sf" || stage === "final" ? null : d.bronzeTeamId,
    }));
  };

  const submit = async () => {
    setFormErr(null);
    if (!canCompleteAll(draft)) {
      setFormErr("Tipset är inte komplett.");
      return;
    }
    if (!acceptLock) {
      setFormErr("Du måste bekräfta att tipset låses.");
      return;
    }
    setBusy(true);
    try {
      const body = buildSubmitPayload(draft);
      const res = await invokeFunction<{ ok: boolean; participantId: string }>("submit-prediction", body);
      clearDraft();
      nav(`/tack?id=${encodeURIComponent(res.participantId)}`);
    } catch (e) {
      setFormErr(e instanceof Error ? e.message : "Något gick fel");
    } finally {
      setBusy(false);
    }
  };

  const stepLabel = STEP_LABELS[step] ?? "";

  return (
    <div className="tippa-page">
      <div className="container">
        <div className="tippa-top">
          <Link className="btn btn-ghost" to="/">
            Till startsidan
          </Link>
          <span className="pill">
            Steg {step} av {TOTAL_STEPS}
          </span>
        </div>

        {step > 1 && step < 10 && <h1 className="sim-page-title">{stepLabel}</h1>}
        <p className="muted tippa-hint">Allt sparas automatiskt lokalt tills du skickar in.</p>

        {loading && <p className="muted">Laddar lag…</p>}
        {error && <p className="sim-error">{error}</p>}
        {formErr && <p className="sim-error">{formErr}</p>}

        {teams && (
          <>
            {step === 1 && (
              <div className="card sim-name-card">
                <label className="field">
                  <span className="bonus-label">Fullständigt namn</span>
                  <input
                    className="input"
                    value={draft.fullName}
                    onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                    autoComplete="name"
                  />
                </label>
              </div>
            )}

            {step === 2 && (
              <GroupStageSimulator teams={teams} slots={draft.groupSlots} setSlots={(gs) => setDraft({ ...draft, groupSlots: gs })} />
            )}

            {step === 3 && (
              <ThirdPlaceSelector
                slots={draft.groupSlots}
                selected={draft.thirdPlaceSelected}
                setSelected={(ids) => setDraft({ ...draft, thirdPlaceSelected: ids })}
                teamById={teamById}
              />
            )}

            {step === 4 && (
              <BracketRound
                stage="r32"
                matches={getMatchesForStage("r32", draft.groupSlots, draft.thirdPlaceSelected, draft.bracketWinners)}
                winners={draft.bracketWinners.r32}
                onPick={(idx, tid) => pickWinner("r32", idx, tid)}
                teamById={teamById}
              />
            )}

            {step === 5 && (
              <BracketRound
                stage="r16"
                matches={getMatchesForStage("r16", draft.groupSlots, draft.thirdPlaceSelected, draft.bracketWinners)}
                winners={draft.bracketWinners.r16}
                onPick={(idx, tid) => pickWinner("r16", idx, tid)}
                teamById={teamById}
              />
            )}

            {step === 6 && (
              <BracketRound
                stage="qf"
                matches={getMatchesForStage("qf", draft.groupSlots, draft.thirdPlaceSelected, draft.bracketWinners)}
                winners={draft.bracketWinners.qf}
                onPick={(idx, tid) => pickWinner("qf", idx, tid)}
                teamById={teamById}
              />
            )}

            {step === 7 && (
              <BracketRound
                stage="sf"
                matches={getMatchesForStage("sf", draft.groupSlots, draft.thirdPlaceSelected, draft.bracketWinners)}
                winners={draft.bracketWinners.sf}
                onPick={(idx, tid) => pickWinner("sf", idx, tid)}
                teamById={teamById}
              />
            )}

            {step === 8 && (
              <>
                <BracketRound
                  stage="final"
                  matches={getMatchesForStage("final", draft.groupSlots, draft.thirdPlaceSelected, draft.bracketWinners)}
                  winners={[draft.bracketWinners.final]}
                  onPick={(_, tid) =>
                    setDraft((d) => ({
                      ...d,
                      bracketWinners: { ...d.bracketWinners, final: tid },
                      bronzeTeamId: null,
                    }))
                  }
                  teamById={teamById}
                />
                <MedalSelector
                  bracketWinners={draft.bracketWinners}
                  bronzeTeamId={draft.bronzeTeamId}
                  setBronzeTeamId={(id) => setDraft({ ...draft, bronzeTeamId: id })}
                  teamById={teamById}
                />
              </>
            )}

            {step === 9 && <BonusQuestions draft={draft} setDraft={setDraft} />}

            {step === 10 && (
              <>
                <ReviewPrediction draft={draft} teamById={teamById} />
                <label className="lock-check">
                  <input type="checkbox" checked={acceptLock} onChange={(e) => setAcceptLock(e.target.checked)} />
                  <span>Jag förstår att mitt tips låses när jag skickar in.</span>
                </label>
              </>
            )}
          </>
        )}
      </div>

      <div className="sticky-bottom">
        <div className="container tippa-nav">
          <button type="button" className="btn btn-secondary" disabled={step <= 1 || busy} onClick={() => setStep((s) => s - 1)}>
            Tillbaka
          </button>
          {step < TOTAL_STEPS ? (
            <button type="button" className="btn btn-primary" disabled={!canNext || busy} onClick={() => setStep((s) => s + 1)}>
              Nästa
            </button>
          ) : (
            <button type="button" className="btn btn-primary" disabled={!canNext || busy} onClick={() => void submit()}>
              {busy ? "Skickar…" : "Skicka in"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const STEP_LABELS: Record<number, string> = {
  1: "Fullständigt namn",
  2: "GRUPPSPEL",
  3: "BÄSTA GRUPPTREOR",
  4: "16-DELSFINAL",
  5: "ÅTTONDELSFINAL",
  6: "KVARTSFINAL",
  7: "SEMIFINAL",
  8: "FINAL & MEDALJER",
  9: "BONUSFRÅGOR",
  10: "Granska tips",
};

function canCompleteAll(draft: Draft): boolean {
  if (!groupsComplete(draft.groupSlots) || !thirdPlaceComplete(draft.thirdPlaceSelected)) return false;
  if (!allWinnersPicked("r32", draft.bracketWinners.r32)) return false;
  if (!allWinnersPicked("r16", draft.bracketWinners.r16)) return false;
  if (!allWinnersPicked("qf", draft.bracketWinners.qf)) return false;
  if (!allWinnersPicked("sf", draft.bracketWinners.sf)) return false;
  if (!draft.bracketWinners.final || !draft.bronzeTeamId) return false;
  return Boolean(deriveMedals(draft.bracketWinners, draft.bronzeTeamId));
}
