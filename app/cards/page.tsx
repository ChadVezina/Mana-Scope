"use client";

import { FormEvent, useEffect, useState } from "react";
import { StudioShell } from "@/src/components/studio-shell";

type CardResult = {
  id: string;
  name: string;
  manaCost: string;
  typeLine: string;
  oracleText: string;
  image: string | null;
  priceUsd: string | null;
  setName: string;
  scryfallUri: string;
  legalities: Record<string, string>;
};

export default function CardsPage() {
  const [query, setQuery] = useState("commander:legal usd<15 o:draw");
  const [cards, setCards] = useState<CardResult[]>([]);
  const [selected, setSelected] = useState<CardResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(0);

  async function search(value: string) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `/api/cards/search?q=${encodeURIComponent(value)}`,
      );
      const payload = (await response.json()) as {
        cards?: CardResult[];
        total?: number;
        error?: string;
      };
      if (!response.ok || !payload.cards)
        throw new Error(payload.error ?? "Recherche impossible");
      setCards(payload.cards);
      setTotal(payload.total ?? payload.cards.length);
      setSelected(payload.cards[0] ?? null);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Recherche impossible",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void search(query);
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (query.trim().length > 1) void search(query);
  }

  return (
    <StudioShell
      title="Explorateur Oracle"
      eyebrow="CARTES"
      meta="Données Scryfall"
    >
      <div className="cards-page">
        <section className="cards-hero">
          <div>
            <p className="page-kicker">RECHERCHE CANONIQUE</p>
            <h1>
              Chaque impression. Une seule <span>vérité Oracle.</span>
            </h1>
            <p>
              Recherchez par nom ou utilisez la syntaxe Scryfall pour croiser
              format, couleur, prix, rôle et texte de règles.
            </p>
          </div>
          <div className="oracle-orbit" aria-hidden="true">
            <i />
            <i />
            <i />
            <b>⌕</b>
          </div>
        </section>

        <form className="card-search" onSubmit={submit}>
          <span>⌕</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Rechercher des cartes"
            placeholder="ex. c:simic commander:legal o:draw usd<10"
          />
          <kbd>⌘ K</kbd>
          <button type="submit">Rechercher</button>
        </form>
        <div className="query-chips">
          {[
            "commander:legal ramp usd<5",
            "standard:legal t:creature",
            "o:proliferate c:ug",
            "is:commander id:esper",
          ].map((item) => (
            <button
              key={item}
              onClick={() => {
                setQuery(item);
                void search(item);
              }}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>

        <div className="card-explorer-grid">
          <section className="result-stack">
            <div className="result-heading">
              <div>
                <strong>
                  {loading
                    ? "Recherche…"
                    : `${total.toLocaleString("fr-CA")} résultats`}
                </strong>
                <small>Triés par pertinence Commander</small>
              </div>
              <button type="button">Filtres · 2</button>
            </div>
            {error && (
              <div className="empty-state">
                <strong>{error}</strong>
                <p>
                  Essayez un nom de carte exact ou une requête Scryfall plus
                  large.
                </p>
              </div>
            )}
            <div className="card-result-grid">
              {loading
                ? Array.from({ length: 8 }).map((_, index) => (
                    <div className="card-skeleton" key={index} />
                  ))
                : cards.map((card) => (
                    <button
                      className={selected?.id === card.id ? "selected" : ""}
                      onClick={() => setSelected(card)}
                      key={card.id}
                      type="button"
                    >
                      {card.image ? (
                        <img src={card.image} alt={card.name} loading="lazy" />
                      ) : (
                        <div className="missing-card-art">
                          {card.name.slice(0, 1)}
                        </div>
                      )}
                      <span>
                        <strong>{card.name}</strong>
                        <small>{card.setName}</small>
                      </span>
                    </button>
                  ))}
            </div>
          </section>

          <aside className="oracle-inspector">
            {selected ? (
              <>
                <div className="inspector-art">
                  {selected.image ? (
                    <img src={selected.image} alt={selected.name} />
                  ) : (
                    <div className="missing-card-art">
                      {selected.name.slice(0, 1)}
                    </div>
                  )}
                  <span>ORACLE</span>
                </div>
                <div className="inspector-copy">
                  <p className="page-kicker">FICHE CANONIQUE</p>
                  <h2>{selected.name}</h2>
                  <div className="mana-cost">{selected.manaCost || "—"}</div>
                  <strong className="type-line">{selected.typeLine}</strong>
                  <p>
                    {selected.oracleText ||
                      "Cette carte ne possède pas de texte Oracle."}
                  </p>
                  <div className="legality-row">
                    <span
                      className={
                        selected.legalities.commander === "legal" ? "legal" : ""
                      }
                    >
                      Commander
                    </span>
                    <span
                      className={
                        selected.legalities.standard === "legal" ? "legal" : ""
                      }
                    >
                      Standard
                    </span>
                    <span>USD {selected.priceUsd ?? "—"}</span>
                  </div>
                  <div className="inspector-actions">
                    <a
                      href={selected.scryfallUri}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Voir sur Scryfall ↗
                    </a>
                    <button type="button">＋ Ajouter au deck</button>
                  </div>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <strong>Sélectionnez une carte</strong>
                <p>Sa version Oracle et ses légalités apparaîtront ici.</p>
              </div>
            )}
            <footer>
              Données de cartes fournies par Scryfall. ManaScope est un projet
              de fan non officiel.
            </footer>
          </aside>
        </div>
      </div>
    </StudioShell>
  );
}
