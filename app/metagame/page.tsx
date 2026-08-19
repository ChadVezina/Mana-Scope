"use client";

import { useState } from "react";
import { StudioShell } from "@/src/components/studio-shell";

const archetypes = [
  {
    name: "Dimir Midrange",
    share: 18.7,
    win: 53.4,
    games: 240,
    trend: 2.1,
    color: "#728fdb",
    good: ["Boros Convoke", "Azorius Control"],
    bad: ["Gruul Aggro"],
  },
  {
    name: "Boros Convoke",
    share: 15.2,
    win: 51.8,
    games: 195,
    trend: -0.8,
    color: "#e37b5e",
    good: ["Gruul Aggro"],
    bad: ["Dimir Midrange", "Domain Control"],
  },
  {
    name: "Domain Control",
    share: 13.9,
    win: 52.6,
    games: 178,
    trend: 1.4,
    color: "#d7b866",
    good: ["Boros Convoke", "Gruul Aggro"],
    bad: ["Azorius Control"],
  },
  {
    name: "Gruul Aggro",
    share: 12.4,
    win: 50.9,
    games: 159,
    trend: 3.2,
    color: "#72b97c",
    good: ["Dimir Midrange"],
    bad: ["Boros Convoke", "Domain Control"],
  },
  {
    name: "Azorius Control",
    share: 10.1,
    win: 49.7,
    games: 130,
    trend: -1.3,
    color: "#8ec1df",
    good: ["Domain Control"],
    bad: ["Dimir Midrange"],
  },
];

const matrix = [
  [50, 56, 52, 44, 55],
  [44, 50, 46, 58, 49],
  [48, 54, 50, 57, 43],
  [56, 42, 43, 50, 52],
  [45, 51, 57, 48, 50],
];

export default function MetagamePage() {
  const [selected, setSelected] = useState(0);
  const [range, setRange] = useState("30 jours");
  const active = archetypes[selected];
  return (
    <StudioShell
      title="Radar métagame"
      eyebrow="STANDARD"
      meta="Données illustratives"
    >
      <div className="meta-page">
        <section className="meta-hero">
          <div>
            <p className="page-kicker">LECTURE DU TERRAIN</p>
            <h1>
              Voyez ce que le format <span>essaie de vous dire.</span>
            </h1>
            <p>
              Une vue structurée des présences, tendances et affrontements. Les
              données de cette préversion sont illustratives jusqu’au
              branchement d’une source partenaire.
            </p>
          </div>
          <div className="meta-controls">
            <label>
              Fenêtre
              <select
                value={range}
                onChange={(event) => setRange(event.target.value)}
              >
                <option>7 jours</option>
                <option>30 jours</option>
                <option>90 jours</option>
              </select>
            </label>
            <label>
              Région
              <select>
                <option>Monde</option>
                <option>Amérique du Nord</option>
                <option>Europe</option>
              </select>
            </label>
          </div>
        </section>

        <div className="data-notice">
          <span>i</span>
          <p>
            <strong>Snapshot de démonstration</strong> · 1 284 parties
            représentées · construit le 18 août 2026. Ne pas utiliser comme
            vérité compétitive avant connexion d’une source autorisée.
          </p>
        </div>

        <section className="meta-dashboard">
          <div className="meta-ranking">
            <div className="dashboard-title">
              <div>
                <small>PART DU MÉTA</small>
                <h2>Archétypes dominants</h2>
              </div>
              <button type="button">Exporter CSV</button>
            </div>
            <div className="meta-bars">
              {archetypes.map((deck, index) => (
                <button
                  className={selected === index ? "active" : ""}
                  onClick={() => setSelected(index)}
                  key={deck.name}
                  type="button"
                >
                  <span className="rank">0{index + 1}</span>
                  <div>
                    <strong>{deck.name}</strong>
                    <small>{deck.games} parties</small>
                  </div>
                  <div className="share-track">
                    <i
                      style={{
                        width: `${deck.share * 4.2}%`,
                        background: deck.color,
                      }}
                    />
                  </div>
                  <b>{deck.share}%</b>
                  <em className={deck.trend >= 0 ? "up" : "down"}>
                    {deck.trend >= 0 ? "↗" : "↘"} {Math.abs(deck.trend)}%
                  </em>
                </button>
              ))}
            </div>
          </div>

          <aside
            className="meta-focus"
            style={{ "--focus-color": active.color } as React.CSSProperties}
          >
            <div className="focus-orb">
              <i />
              <b>
                {active.name
                  .split(" ")
                  .map((word) => word[0])
                  .join("")}
              </b>
            </div>
            <p className="page-kicker">ARCHÉTYPE SÉLECTIONNÉ</p>
            <h2>{active.name}</h2>
            <div className="focus-stats">
              <div>
                <strong>{active.win}%</strong>
                <small>Taux de victoire</small>
              </div>
              <div>
                <strong>{active.share}%</strong>
                <small>Part du méta</small>
              </div>
              <div>
                <strong>{active.games}</strong>
                <small>Échantillon</small>
              </div>
            </div>
            <div className="matchup-notes">
              <div className="favored">
                <span>↗</span>
                <div>
                  <small>FAVORABLE CONTRE</small>
                  <strong>{active.good.join(" · ")}</strong>
                </div>
              </div>
              <div className="unfavored">
                <span>↘</span>
                <div>
                  <small>DIFFICILE CONTRE</small>
                  <strong>{active.bad.join(" · ")}</strong>
                </div>
              </div>
            </div>
            <button className="focus-action" type="button">
              Comparer à mon deck <span>→</span>
            </button>
          </aside>
        </section>

        <section className="matchup-section">
          <div className="dashboard-title">
            <div>
              <small>MATRICE DES AFFRONTEMENTS</small>
              <h2>Qui bat qui ?</h2>
            </div>
            <div className="matrix-legend">
              <span>
                <i className="bad" />
                Défavorable
              </span>
              <span>
                <i />
                Équilibré
              </span>
              <span>
                <i className="good" />
                Favorable
              </span>
            </div>
          </div>
          <div className="matrix-wrap">
            <table>
              <thead>
                <tr>
                  <th>Deck en ligne</th>
                  {archetypes.map((deck) => (
                    <th key={deck.name}>{deck.name.split(" ")[0]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {archetypes.map((deck, row) => (
                  <tr key={deck.name}>
                    <th>{deck.name}</th>
                    {matrix[row].map((value, column) => (
                      <td key={column}>
                        <button
                          className={
                            value > 53 ? "good" : value < 47 ? "bad" : "neutral"
                          }
                          onClick={() => setSelected(row)}
                          type="button"
                        >
                          {value}%
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </StudioShell>
  );
}
