"use client";

import { FormEvent, useMemo, useState } from "react";
import { StudioShell } from "@/src/components/studio-shell";
import type {
  AnalysisReport,
  DeckSnapshot,
  MtgFormat,
} from "@/src/domain/types";

const starter = `Commander:
1 Atraxa, Praetors' Voice

Deck:
1 Sol Ring
1 Arcane Signet
1 Cultivate
1 Swords to Plowshares
1 Counterspell
1 Rhystic Study
1 Demonic Tutor
1 Heroic Intervention
1 Command Tower
9 Forest
9 Island
9 Plains
9 Swamp`;

type Tab = "liste" | "structure" | "risques" | "changements";

export default function WorkshopPage() {
  const [name, setName] = useState("Atraxa · Prolifération");
  const [format, setFormat] = useState<MtgFormat>("commander");
  const [text, setText] = useState(starter);
  const [analysis, setAnalysis] = useState<AnalysisReport | null>(null);
  const [deck, setDeck] = useState<DeckSnapshot | null>(null);
  const [tab, setTab] = useState<Tab>("liste");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [applied, setApplied] = useState<string[]>([]);

  const lineCount = useMemo(
    () =>
      text
        .split("\n")
        .filter((line) => /^\s*\d+\s+/.test(line))
        .reduce((sum, line) => sum + Number(line.trim().split(/\s+/)[0]), 0),
    [text],
  );

  async function analyze(event?: FormEvent) {
    event?.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/decks/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, name, format, locale: "fr" }),
      });
      const payload = (await response.json()) as {
        deck?: DeckSnapshot;
        analysis?: AnalysisReport;
        error?: string;
      };
      if (!response.ok || !payload.deck || !payload.analysis)
        throw new Error(payload.error ?? "Analyse impossible");
      setDeck(payload.deck);
      setAnalysis(payload.analysis);
      setTab("structure");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Analyse impossible");
    } finally {
      setLoading(false);
    }
  }

  const roles = analysis
    ? Object.entries(analysis.roles).filter(([, value]) => value > 0)
    : [];
  const maxRole = Math.max(1, ...roles.map(([, value]) => value));

  return (
    <StudioShell
      title={name}
      eyebrow="ATELIER"
      meta={
        analysis
          ? `Révision ${deck?.revision ?? 1} · analysée`
          : "Brouillon local"
      }
      action={
        <button className="ghost-action" type="button">
          Historique · 8
        </button>
      }
    >
      <form className="workshop-page" onSubmit={analyze}>
        <section className="workshop-toolbar">
          <div className="deck-identity-fields">
            <label>
              <small>NOM DU DECK</small>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label>
              <small>FORMAT</small>
              <select
                value={format}
                onChange={(event) => setFormat(event.target.value as MtgFormat)}
              >
                <option value="commander">Commander</option>
                <option value="standard">Standard</option>
              </select>
            </label>
          </div>
          <div className="workshop-actions">
            <button className="secondary-action" type="button">
              Comparer
            </button>
            <button className="analyze-button" disabled={loading} type="submit">
              <span>{loading ? "◌" : "✦"}</span>
              {loading ? "Résolution Oracle…" : "Analyser maintenant"}
            </button>
          </div>
        </section>

        <div className="workshop-grid">
          <section className="deck-editor">
            <div className="editor-head">
              <div>
                <span className="traffic red" />
                <span className="traffic amber" />
                <span className="traffic green" />
              </div>
              <strong>decklist.txt</strong>
              <span>{lineCount} cartes détectées</span>
            </div>
            <div className="editor-body">
              <div className="line-numbers">
                {Array.from({
                  length: Math.max(22, text.split("\n").length),
                }).map((_, index) => (
                  <span key={index}>{index + 1}</span>
                ))}
              </div>
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                spellCheck={false}
                aria-label="Decklist"
              />
            </div>
            <div className="editor-foot">
              <span>
                <i />
                Oracle resolver prêt
              </span>
              <button type="button" onClick={() => setText(starter)}>
                Restaurer l’exemple
              </button>
            </div>
          </section>

          <section className="analysis-canvas">
            <nav className="analysis-tabs">
              {(["liste", "structure", "risques", "changements"] as Tab[]).map(
                (item) => (
                  <button
                    className={tab === item ? "active" : ""}
                    onClick={() => setTab(item)}
                    key={item}
                    type="button"
                  >
                    {item === "liste"
                      ? "Vue d’ensemble"
                      : item === "structure"
                        ? "Structure"
                        : item === "risques"
                          ? `Risques ${analysis?.issues.length ?? 0}`
                          : `Changements ${analysis?.recommendations.length ?? 0}`}
                  </button>
                ),
              )}
            </nav>

            {!analysis && (
              <div className="analysis-empty">
                <div className="analysis-glyph">
                  <i />
                  <i />
                  <i />
                  <b>✦</b>
                </div>
                <p className="page-kicker">MOTEUR DÉTERMINISTE</p>
                <h2>Votre deck n’a pas encore été mesuré.</h2>
                <p>
                  ManaScope résoudra chaque nom avec Oracle, validera le format,
                  puis calculera la courbe, les rôles et les probabilités.
                </p>
                <div className="analysis-steps">
                  <span>
                    <b>01</b>Résolution des cartes
                  </span>
                  <span>
                    <b>02</b>Validation légale
                  </span>
                  <span>
                    <b>03</b>Calcul des métriques
                  </span>
                </div>
                <button onClick={() => void analyze()} type="button">
                  Lancer l’analyse <span>→</span>
                </button>
              </div>
            )}
            {error && (
              <div className="analysis-error">
                <span>!</span>
                <div>
                  <strong>Analyse interrompue</strong>
                  <p>{error}</p>
                </div>
              </div>
            )}

            {analysis && tab === "liste" && (
              <div className="overview-tab">
                <div className="analysis-score">
                  <div
                    className="score-dial"
                    style={
                      {
                        "--score": `${Math.round(analysis.confidence * 100)}%`,
                      } as React.CSSProperties
                    }
                  >
                    <strong>{Math.round(analysis.confidence * 100)}</strong>
                    <span>confiance</span>
                  </div>
                  <div>
                    <p className="page-kicker">RAPPORT REPRODUCTIBLE</p>
                    <h2>
                      {analysis.legal
                        ? "La structure est cohérente."
                        : "Des corrections sont requises."}
                    </h2>
                    <p>
                      {analysis.totalCards} cartes résolues · moteur{" "}
                      {analysis.engineVersion}
                    </p>
                  </div>
                </div>
                <div className="metric-ribbon">
                  <div>
                    <small>CARTES</small>
                    <strong>{analysis.totalCards}</strong>
                    <span>
                      {analysis.legal ? "✓ format valide" : "à corriger"}
                    </span>
                  </div>
                  <div>
                    <small>TERRAINS</small>
                    <strong>{analysis.landCount}</strong>
                    <span>
                      {Math.round(
                        (analysis.landCount /
                          Math.max(1, analysis.totalCards)) *
                          100,
                      )}
                      % du deck
                    </span>
                  </div>
                  <div>
                    <small>VALEUR MANA</small>
                    <strong>{analysis.averageManaValue}</strong>
                    <span>hors terrains</span>
                  </div>
                  <div>
                    <small>POINTS À VOIR</small>
                    <strong>{analysis.issues.length}</strong>
                    <span>classés par impact</span>
                  </div>
                </div>
              </div>
            )}

            {analysis && tab === "structure" && (
              <div className="structure-tab">
                <div className="tab-heading">
                  <div>
                    <p className="page-kicker">DISTRIBUTION FONCTIONNELLE</p>
                    <h2>Équilibre des rôles</h2>
                  </div>
                  <span>Comparé à votre format</span>
                </div>
                <div className="role-chart">
                  {roles.map(([role, value], index) => (
                    <div key={role}>
                      <span className={`role-icon role-${index}`}>
                        {role.slice(0, 1).toLocaleUpperCase()}
                      </span>
                      <div>
                        <strong>{role.replace("_", " ")}</strong>
                        <div>
                          <i
                            style={{
                              width: `${Math.max(5, (value / maxRole) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                      <b>{value}</b>
                    </div>
                  ))}
                </div>
                <div className="probability-cards">
                  {analysis.probabilities.slice(0, 3).map((item) => (
                    <article key={item.id}>
                      <small>PROBABILITÉ</small>
                      <strong>{Math.round(item.value * 100)}%</strong>
                      <p>{item.label}</p>
                      <span>{item.explanation}</span>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {analysis && tab === "risques" && (
              <div className="risk-tab">
                <div className="tab-heading">
                  <div>
                    <p className="page-kicker">AUDIT STRUCTUREL</p>
                    <h2>Points qui méritent votre attention</h2>
                  </div>
                  <span>{analysis.issues.length} observations</span>
                </div>
                {analysis.issues.length ? (
                  <div className="risk-list">
                    {analysis.issues.map((issue, index) => (
                      <article key={`${issue.title}-${index}`}>
                        <span className={index === 0 ? "high" : "medium"}>
                          {index === 0 ? "!" : "◇"}
                        </span>
                        <div>
                          <small>
                            {index === 0 ? "IMPACT ÉLEVÉ" : "À SURVEILLER"}
                          </small>
                          <h3>{issue.title}</h3>
                          <p>{issue.detail}</p>
                        </div>
                        <button type="button">Demander à l’IA →</button>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <strong>Aucun risque majeur détecté</strong>
                    <p>Le moteur n’a relevé aucune incohérence structurante.</p>
                  </div>
                )}
              </div>
            )}

            {analysis && tab === "changements" && (
              <div className="change-tab">
                <div className="tab-heading">
                  <div>
                    <p className="page-kicker">PLAN D’AMÉLIORATION</p>
                    <h2>Changements mesurables</h2>
                  </div>
                  <span>{applied.length} appliqué(s)</span>
                </div>
                {analysis.recommendations.length ? (
                  <div className="change-list">
                    {analysis.recommendations.map((recommendation, index) => {
                      const key = `${index}-${recommendation.add}`;
                      const isApplied = applied.includes(key);
                      return (
                        <article
                          className={isApplied ? "applied" : ""}
                          key={key}
                        >
                          <span className="swap-mark">↕</span>
                          <div>
                            <small>RETIRER</small>
                            <strong>{recommendation.remove}</strong>
                            <small>AJOUTER</small>
                            <strong>{recommendation.add}</strong>
                            <p>{recommendation.reason}</p>
                          </div>
                          <div>
                            <b>
                              {Math.round(recommendation.confidence * 100)}%
                            </b>
                            <small>confiance</small>
                            <button
                              onClick={() =>
                                setApplied((current) =>
                                  isApplied
                                    ? current.filter((item) => item !== key)
                                    : [...current, key],
                                )
                              }
                              type="button"
                            >
                              {isApplied ? "✓ Appliqué" : "Appliquer"}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="empty-state">
                    <strong>Aucun changement automatique</strong>
                    <p>
                      Posez une contrainte de budget ou de puissance au copilote
                      pour générer un plan.
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </form>
    </StudioShell>
  );
}
