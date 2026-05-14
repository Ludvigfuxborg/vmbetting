import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTeamsMatches } from "@/hooks/useTeamsMatches";
import { clearDraft, emptyDraft, groupsComplete, loadDraft, saveDraft, type Draft } from "@/tippa/draft";
import { buildSubmitPayload } from "@/tippa/submitPayload";
import { invokeFunction } from "@/lib/edge";
import { GroupStep } from "@/components/tippa/GroupStep";
import { MatchRoundStep, matchesRoundComplete } from "@/components/tippa/MatchRoundStep";
import { KnockoutStep, knockoutValid } from "@/components/tippa/KnockoutStep";
import { BonusStep } from "@/components/tippa/BonusStep";
import { ReviewStep } from "@/components/tippa/ReviewStep";

export function TippaPage() {
  const nav = useNavigate();
  const { teams, matches, teamById, error, loading } = useTeamsMatches();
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

  useEffect(() => {
    if (!matches) return;
    setDraft((d) => {
      const nextMatches = { ...d.matches };
      let changed = false;
      for (const m of matches) {
        if (nextMatches[m.id] === undefined) {
          nextMatches[m.id] = "";
          changed = true;
        }
      }
      return changed ? { ...d, matches: nextMatches } : d;
    });
  }, [matches]);

  const matchIds = useMemo(() => (matches ?? []).map((m) => m.id), [matches]);

  const canNext = useMemo(() => {
    if (!teams || !matches) return false;
    switch (step) {
      case 1:
        return draft.fullName.trim().length >= 2;
      case 2:
        return groupsComplete(draft.groupSlots);
      case 3:
        return matchesRoundComplete(1, matches, draft.matches);
      case 4:
        return matchesRoundComplete(2, matches, draft.matches);
      case 5:
        return matchesRoundComplete(3, matches, draft.matches);
      case 6:
        return knockoutValid(draft.knockout, draft.medals);
      case 7:
        return true;
      case 8: {
        if (!teams || !matches) return false;
        if (!acceptLock) return false;
        return (
          groupsComplete(draft.groupSlots) &&
          matchesRoundComplete(1, matches, draft.matches) &&
          matchesRoundComplete(2, matches, draft.matches) &&
          matchesRoundComplete(3, matches, draft.matches) &&
          knockoutValid(draft.knockout, draft.medals)
        );
      }
      default:
        return false;
    }
  }, [acceptLock, draft, matches, step, teams]);

  const titleForStep = (s: number) => {
    switch (s) {
      case 1:
        return "Fullständigt namn";
      case 2:
        return "Gruppositioner";
      case 3:
        return "Gruppspel - Omgång 1";
      case 4:
        return "Gruppspel - Omgång 2";
      case 5:
        return "Gruppspel - Omgång 3";
      case 6:
        return "Slutspel & medaljer";
      case 7:
        return "Bonusfrågor";
      case 8:
        return "Granska & skicka in";
      default:
        return "";
    }
  };

  const submit = async () => {
    setFormErr(null);
    if (!teams || !matches) return;
    if (!knockoutValid(draft.knockout, draft.medals) || !groupsComplete(draft.groupSlots)) {
      setFormErr("Tipset är inte komplett.");
      return;
    }
    if (!acceptLock) {
      setFormErr("Du måste bekräfta att tipset låses.");
      return;
    }
    setBusy(true);
    try {
      const body = buildSubmitPayload(draft, matchIds);
      const res = await invokeFunction<{ ok: boolean; participantId: string; email_sent?: boolean; email_error?: string | null }>(
        "submit-prediction",
        body
      );
      clearDraft();
      nav(`/tack?id=${encodeURIComponent(res.participantId)}`);
    } catch (e) {
      setFormErr(e instanceof Error ? e.message : "Något gick fel");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ padding: "18px 0 110px" }}>
      <div className="container">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <Link className="btn btn-ghost" to="/" style={{ padding: "10px 10px" }}>
            Till startsidan
          </Link>
          <div className="pill">
            Steg {step} av 8
          </div>
        </div>

        <h1 className="h1" style={{ marginTop: 12 }}>
          {titleForStep(step)}
        </h1>
        <p className="muted" style={{ marginTop: 0 }}>
          Allt sparas automatiskt lokalt i webbläsaren tills du skickar in.
        </p>

        {loading && <p className="muted">Laddar lag och matcher…</p>}
        {error && <p style={{ color: "var(--danger)" }}>{error}</p>}
        {formErr && <p style={{ color: "var(--danger)" }}>{formErr}</p>}

        {teams && matches && (
          <>
            {step === 1 && (
              <div className="card" style={{ padding: 12 }}>
                <div className="field">
                  <label style={{ fontWeight: 900 }}>Fullständigt namn</label>
                  <input
                    className="input"
                    value={draft.fullName}
                    onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                    autoComplete="name"
                  />
                </div>
              </div>
            )}

            {step === 2 && <GroupStep teams={teams} slots={draft.groupSlots} setSlots={(gs) => setDraft({ ...draft, groupSlots: gs })} />}

            {step === 3 && (
              <MatchRoundStep
                title="Gruppspel - Omgång 1"
                round={1}
                matches={matches}
                teamById={teamById}
                picks={draft.matches}
                setPick={(id, v) => setDraft({ ...draft, matches: { ...draft.matches, [id]: v } })}
              />
            )}
            {step === 4 && (
              <MatchRoundStep
                title="Gruppspel - Omgång 2"
                round={2}
                matches={matches}
                teamById={teamById}
                picks={draft.matches}
                setPick={(id, v) => setDraft({ ...draft, matches: { ...draft.matches, [id]: v } })}
              />
            )}
            {step === 5 && (
              <MatchRoundStep
                title="Gruppspel - Omgång 3"
                round={3}
                matches={matches}
                teamById={teamById}
                picks={draft.matches}
                setPick={(id, v) => setDraft({ ...draft, matches: { ...draft.matches, [id]: v } })}
              />
            )}

            {step === 6 && (
              <KnockoutStep
                teams={teams}
                knockout={draft.knockout}
                setKnockout={(k) => setDraft({ ...draft, knockout: k })}
                medals={draft.medals}
                setMedals={(m) => setDraft({ ...draft, medals: m })}
              />
            )}

            {step === 7 && <BonusStep draft={draft} setDraft={setDraft} />}

            {step === 8 && (
              <>
                <ReviewStep draft={draft} matches={matches} teamById={teamById} />
                <label style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 12 }}>
                  <input type="checkbox" checked={acceptLock} onChange={(e) => setAcceptLock(e.target.checked)} />
                  <span style={{ fontWeight: 700 }}>Jag förstår att mitt tips låses när jag skickar in.</span>
                </label>
              </>
            )}
          </>
        )}
      </div>

      <div className="sticky-bottom">
        <div className="container" style={{ display: "grid", gap: 10 }}>
          <div className="grid-2">
            <button type="button" className="btn btn-secondary" disabled={step <= 1 || busy} onClick={() => setStep((s) => Math.max(1, s - 1))}>
              Tillbaka
            </button>
            {step < 8 ? (
              <button type="button" className="btn btn-primary" disabled={!canNext || busy} onClick={() => setStep((s) => Math.min(8, s + 1))}>
                Gå vidare
              </button>
            ) : (
              <button type="button" className="btn btn-primary" disabled={!canNext || busy} onClick={() => void submit()}>
                {busy ? "Skickar…" : "Skicka in"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
