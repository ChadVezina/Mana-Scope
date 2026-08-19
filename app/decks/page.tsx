"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { StudioShell } from "@/src/components/studio-shell";

const decks = [
  {
    name: "Atraxa · Prolifération",
    format: "Commander",
    colors: ["W", "U", "B", "G"],
    cards: 100,
    score: 7.8,
    revision: 8,
    updated: "Il y a 12 min",
    status: "Légal",
    accent: "aurora",
    curve: [5, 14, 27, 23, 17, 9, 5],
    roles: { ramp: 11, draw: 13, interaction: 9 },
    issue: "Protection faible",
  },
  {
    name: "Dimir Midrange",
    format: "Standard",
    colors: ["U", "B"],
    cards: 60,
    score: 8.3,
    revision: 3,
    updated: "Hier",
    status: "Légal",
    accent: "tide",
    curve: [2, 11, 23, 17, 6, 1, 0],
    roles: { ramp: 0, draw: 9, interaction: 14 },
    issue: "2 slots flexibles",
  },
  {
    name: "Boros Convoke",
    format: "Standard",
    colors: ["R", "W"],
    cards: 60,
    score: 7.5,
    revision: 5,
    updated: "Il y a 4 j",
    status: "Rotation à vérifier",
    accent: "ember",
    curve: [8, 20, 21, 8, 3, 0, 0],
    roles: { ramp: 4, draw: 5, interaction: 7 },
    issue: "Faible au wipe",
  },
  {
    name: "Muldrotha Graveyard",
    format: "Commander",
    colors: ["B", "G", "U"],
    cards: 98,
    score: 6.9,
    revision: 1,
    updated: "Il y a 9 j",
    status: "Incomplet",
    accent: "moss",
    curve: [3, 12, 22, 24, 17, 11, 9],
    roles: { ramp: 12, draw: 10, interaction: 8 },
    issue: "2 cartes manquantes",
  },
];

export default function DecksPage() {
  const [filter, setFilter] = useState("Tous");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const visible = useMemo(
    () =>
      decks.filter(
        (deck) =>
          (filter === "Tous" || deck.format === filter) &&
          deck.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
      ),
    [filter, query],
  );

  return (
    <StudioShell
      title="Bibliothèque de decks"
      eyebrow="COLLECTION"
      meta={`${decks.length} decks`}
      action={
        <button
          className="ghost-action"
          onClick={() => setView(view === "grid" ? "list" : "grid")}
          type="button"
        >
          {view === "grid" ? "☷ Liste" : "▦ Grille"}
        </button>
      }
    >
      <div className="library-page">
        <section className="library-intro">
          <div>
            <p className="page-kicker">VOTRE LABORATOIRE</p>
            <h1>
              Des decks vivants,
              <br />
              <span>versionnés et mesurables.</span>
            </h1>
            <p>
              Chaque modification crée une révision. Comparez les courbes, les
              rôles et les vulnérabilités sans perdre votre liste précédente.
            </p>
          </div>
          <Link className="hero-button" href="/workshop">
            ＋ Importer une decklist
          </Link>
        </section>

        <div className="library-toolbar">
          <div className="segmented-control">
            {["Tous", "Commander", "Standard"].map((item) => (
              <button
                className={filter === item ? "active" : ""}
                onClick={() => setFilter(item)}
                key={item}
                type="button"
              >
                {item}
                <span>
                  {item === "Tous"
                    ? decks.length
                    : decks.filter((deck) => deck.format === item).length}
                </span>
              </button>
            ))}
          </div>
          <label className="inline-search">
            <span>⌕</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un deck…"
            />
          </label>
        </div>

        <section className={`deck-library ${view}`}>
          {visible.map((deck) => (
            <article className={`deck-tile ${deck.accent}`} key={deck.name}>
              <div className="deck-visual">
                <div className="constellation">
                  <i />
                  <i />
                  <i />
                  <i />
                  <span />
                </div>
                <div className="color-identity">
                  {deck.colors.map((color) => (
                    <b key={color}>{color}</b>
                  ))}
                </div>
                <span className="format-ribbon">{deck.format}</span>
              </div>
              <div className="deck-tile-body">
                <div className="tile-title">
                  <div>
                    <h2>{deck.name}</h2>
                    <p>
                      Révision {deck.revision} · {deck.updated}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Options pour ${deck.name}`}
                  >
                    •••
                  </button>
                </div>
                <div className="deck-health">
                  <span>
                    <i className={deck.status === "Légal" ? "ok" : "warn"} />
                    {deck.status}
                  </span>
                  <strong>
                    {deck.score}
                    <small>/10</small>
                  </strong>
                </div>
                <div className="mini-curve" aria-label="Courbe de mana">
                  {deck.curve.map((value, index) => (
                    <i
                      key={index}
                      style={{ height: `${Math.max(8, value * 3)}%` }}
                    >
                      <span>{index === 6 ? "6+" : index}</span>
                    </i>
                  ))}
                </div>
                <div className="deck-role-pills">
                  <span>
                    Ramp <b>{deck.roles.ramp}</b>
                  </span>
                  <span>
                    Pioche <b>{deck.roles.draw}</b>
                  </span>
                  <span>
                    Interaction <b>{deck.roles.interaction}</b>
                  </span>
                </div>
                <div className="deck-warning">
                  <span>◇</span>
                  <div>
                    <small>PROCHAIN POINT À TRAITER</small>
                    <strong>{deck.issue}</strong>
                  </div>
                </div>
                <div className="tile-actions">
                  <Link href="/workshop">Ouvrir l’atelier</Link>
                  <Link href={`/?deck=${encodeURIComponent(deck.name)}`}>
                    Demander à l’IA <span>→</span>
                  </Link>
                </div>
              </div>
            </article>
          ))}
          <Link className="new-deck-tile" href="/workshop">
            <span>＋</span>
            <strong>Nouveau deck</strong>
            <p>Importez une liste ou commencez à partir d’un format.</p>
          </Link>
        </section>
      </div>
    </StudioShell>
  );
}
