"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type {
  AnalysisReport,
  DeckRole,
  DeckSnapshot,
  EvidenceRef,
  MtgFormat,
} from "@/src/domain/types";

const sampleDeck = `Commander:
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

const fallbackCards = [
  ["1", "Atraxa, Praetors’ Voice", "Commandant"],
  ["1", "Sol Ring", "Accélération"],
  ["1", "Arcane Signet", "Accélération"],
  ["1", "Swords to Plowshares", "Interaction"],
  ["1", "Rhystic Study", "Pioche"],
];

const fallbackRoles: Array<[string, string, number]> = [
  ["Accélération", "10", 72],
  ["Pioche", "12", 86],
  ["Interaction", "8", 58],
  ["Protection", "4", 34],
];

const roleLabels: Record<DeckRole, string> = {
  lands: "Terrains",
  ramp: "Accélération",
  draw: "Pioche",
  interaction: "Interaction",
  protection: "Protection",
  tutor: "Tuteurs",
  threat: "Menaces",
  win_condition: "Conditions de victoire",
  other: "Autres",
};

export default function Home() {
  const [language, setLanguage] = useState<"FR" | "EN">("FR");
  const [activeDeck, setActiveDeck] = useState("Atraxa — Compteurs");
  const [message, setMessage] = useState("");
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [assistantText, setAssistantText] = useState("");
  const [sources, setSources] = useState<EvidenceRef[]>([]);
  const [confidence, setConfidence] = useState(0.94);
  const [loading, setLoading] = useState(false);
  const [deep, setDeep] = useState(false);
  const [showImporter, setShowImporter] = useState(false);
  const [deckText, setDeckText] = useState(sampleDeck);
  const [deckName, setDeckName] = useState("Atraxa — Compteurs");
  const [deckFormat, setDeckFormat] = useState<MtgFormat>("commander");
  const [currentDeck, setCurrentDeck] = useState<DeckSnapshot | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisReport | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [copied, setCopied] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const roleStats = useMemo(() => {
    if (!analysis) return fallbackRoles;
    const max = Math.max(1, ...Object.values(analysis.roles));
    return (["ramp", "draw", "interaction", "protection"] as DeckRole[]).map(
      (role) =>
        [
          roleLabels[role],
          String(analysis.roles[role]),
          Math.max(8, Math.round((analysis.roles[role] / max) * 100)),
        ] as [string, string, number],
    );
  }, [analysis]);

  const visibleCards = useMemo(() => {
    if (!currentDeck) return fallbackCards;
    return currentDeck.cards
      .slice(0, 5)
      .map((entry) => [
        String(entry.quantity),
        entry.card?.name ?? entry.rawName,
        entry.card
          ? roleLabels[
              inferPrimaryRole(entry.card.typeLine, entry.card.oracleText)
            ]
          : "Non résolue",
      ]);
  }, [currentDeck]);

  async function submitMessage(event: React.FormEvent) {
    event.preventDefault();
    const nextMessage = message.trim();
    if (!nextMessage || loading) return;
    setSentMessage(nextMessage);
    setMessage("");
    setAssistantText("");
    setSources([]);
    setLoading(true);
    try {
      const response = await fetch("/api/chat/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: nextMessage,
          locale: language.toLocaleLowerCase(),
          deep,
          deck: currentDeck,
          analysis,
        }),
      });
      if (!response.ok || !response.body)
        throw new Error("Le copilote n’est pas disponible.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        for (const rawEvent of events) {
          const line = rawEvent
            .split("\n")
            .find((entry) => entry.startsWith("data: "));
          if (!line) continue;
          const payload = JSON.parse(line.slice(6)) as {
            type: string;
            text?: string;
            sources?: EvidenceRef[];
            confidence?: number;
            message?: string;
          };
          if (payload.type === "delta" && payload.text)
            setAssistantText((current) => current + payload.text);
          if (payload.type === "sources" && payload.sources)
            setSources(payload.sources);
          if (payload.type === "done" && payload.confidence)
            setConfidence(payload.confidence);
          if (payload.type === "error" && payload.message)
            setAssistantText((current) => current || payload.message!);
        }
        if (done) break;
      }
    } catch (error) {
      setAssistantText(
        error instanceof Error ? error.message : "Une erreur est survenue.",
      );
      setConfidence(0.4);
    } finally {
      setLoading(false);
    }
  }

  async function importDeck(event: React.FormEvent) {
    event.preventDefault();
    setImporting(true);
    setImportError("");
    try {
      const response = await fetch("/api/decks/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: deckText,
          name: deckName,
          format: deckFormat,
          locale: language.toLocaleLowerCase(),
        }),
      });
      const payload = (await response.json()) as {
        deck?: DeckSnapshot;
        analysis?: AnalysisReport;
        error?: string;
      };
      if (!response.ok || !payload.deck || !payload.analysis)
        throw new Error(payload.error ?? "Import impossible");
      setCurrentDeck(payload.deck);
      setAnalysis(payload.analysis);
      setActiveDeck(payload.deck.name);
      setConfidence(payload.analysis.confidence);
      setShowImporter(false);
      setAssistantText(
        `Analyse terminée : ${payload.analysis.totalCards} cartes, ${payload.analysis.landCount} terrains et ${payload.analysis.issues.length} point(s) à examiner.`,
      );
      setSources([
        {
          id: "scryfall",
          level: "oracle",
          title: "Scryfall Oracle data",
          url: "https://scryfall.com/docs/api",
          retrievedAt: new Date().toISOString(),
        },
      ]);
    } catch (error) {
      setImportError(
        error instanceof Error ? error.message : "Import impossible",
      );
    } finally {
      setImporting(false);
    }
  }

  const firstIssue = analysis?.issues[0];
  const firstRecommendation = analysis?.recommendations[0];
  const deckCount = analysis?.totalCards ?? 100;
  const landCount = analysis?.landCount ?? 36;
  const manaValue = analysis?.averageManaValue ?? 2.84;
  const score = analysis?.commanderProfile
    ? Number(
        (
          Object.values(analysis.commanderProfile).reduce(
            (sum, value) => sum + value,
            0,
          ) / 5
        ).toFixed(1),
      )
    : analysis
      ? Math.min(10, Number((analysis.confidence * 8).toFixed(1)))
      : 7.2;

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-row">
          <span className="brand-mark" aria-hidden="true">
            M
          </span>
          <div>
            <strong>ManaScope</strong>
            <small>
              {language === "FR" ? "Copilote stratégique" : "Strategy copilot"}
            </small>
          </div>
        </div>
        <button
          className="new-analysis"
          onClick={() => setShowImporter(true)}
          type="button"
        >
          <span aria-hidden="true">＋</span>{" "}
          {language === "FR" ? "Nouvelle analyse" : "New analysis"}
        </button>
        <nav aria-label="Navigation principale" className="primary-nav">
          <Link className="nav-item active" href="/">
            <span>◈</span> Copilote
          </Link>
          <Link className="nav-item" href="/decks">
            <span>▱</span> {language === "FR" ? "Mes decks" : "My decks"}{" "}
            <em>3</em>
          </Link>
          <Link className="nav-item" href="/metagame">
            <span>◎</span> Metagame
          </Link>
          <Link className="nav-item" href="/cards">
            <span>⌕</span>{" "}
            {language === "FR" ? "Explorer les cartes" : "Explore cards"}
          </Link>
          <Link className="nav-item" href="/workshop">
            <span>◇</span> {language === "FR" ? "Atelier" : "Workshop"}
          </Link>
        </nav>
        <div className="sidebar-section">
          <p>{language === "FR" ? "DECK ACTIF" : "ACTIVE DECK"}</p>
          {[activeDeck, "Dimir Midrange", "Boros Convoke"]
            .filter((deck, index, list) => list.indexOf(deck) === index)
            .map((deck, index) => (
              <button
                className={`deck-link ${activeDeck === deck ? "selected" : ""}`}
                key={deck}
                onClick={() => setActiveDeck(deck)}
                type="button"
              >
                <span className={`deck-dot deck-${index}`} />
                <span>
                  {deck}
                  <small>
                    {index === 0
                      ? `${deckFormat === "commander" ? "Commander" : "Standard"} · ${deckCount} cartes`
                      : "Standard · 60 cartes"}
                  </small>
                </span>
              </button>
            ))}
        </div>
        <div className="sidebar-footer">
          <div className="usage">
            <span>
              <i /> {language === "FR" ? "Budget du jour" : "Daily budget"}
            </span>
            <strong>18 / 25</strong>
          </div>
          <div className="usage-bar">
            <i />
          </div>
          <button className="profile-button" type="button">
            <span>JL</span>
            <span>
              {language === "FR" ? "Mode invité" : "Guest mode"}
              <small>
                {language === "FR" ? "Connecter un compte" : "Connect account"}
              </small>
            </span>
            <b>›</b>
          </button>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <span className="live-dot" />
            <strong>{activeDeck}</strong>
            <span className="format-pill">
              {deckFormat.toLocaleUpperCase()}
            </span>
          </div>
          <div className="top-actions">
            <button
              className="language-switch"
              onClick={() => setLanguage(language === "FR" ? "EN" : "FR")}
              type="button"
            >
              {language}
            </button>
            <button
              className="icon-button share-button"
              aria-label="Partager"
              onClick={async () => {
                await navigator.clipboard?.writeText(window.location.href);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1600);
              }}
              type="button"
            >
              {copied ? "✓" : "↗"}
            </button>
            <button
              className="icon-button"
              aria-label="Plus d’options"
              onClick={() => setShowOptions(!showOptions)}
              type="button"
            >
              •••
            </button>
            {showOptions && (
              <div className="top-popover">
                <Link href="/workshop">Ouvrir l’atelier</Link>
                <Link href="/decks">Comparer une révision</Link>
                <button onClick={() => setShowImporter(true)} type="button">
                  Importer une liste
                </button>
              </div>
            )}
          </div>
        </header>
        <div className="content-grid">
          <section
            className="conversation"
            aria-label="Conversation avec le copilote"
          >
            <div className="conversation-head">
              <p className="eyebrow">
                {loading ? "VÉRIFICATION EN COURS" : "ANALYSE SOURCÉE"}
              </p>
              <h1>
                {language === "FR" ? (
                  <>
                    Construisons un deck qui
                    <br />
                    <span>fait exactement ce que vous voulez.</span>
                  </>
                ) : (
                  <>
                    Build a deck that
                    <br />
                    <span>does exactly what you want.</span>
                  </>
                )}
              </h1>
              <p>
                {language === "FR"
                  ? "Je vérifie les cartes, les règles et les probabilités avant de vous conseiller."
                  : "I verify cards, rules, and probabilities before advising you."}
              </p>
            </div>
            <div className="message assistant-message">
              <div className={`assistant-avatar ${loading ? "thinking" : ""}`}>
                M
              </div>
              <div className="message-body">
                <div className="message-meta">
                  <strong>ManaScope</strong>
                  <span>{loading ? "Analyse…" : "À l’instant"}</span>
                  <b>{Math.round(confidence * 100)}% confiance</b>
                </div>
                {assistantText ? (
                  <>
                    <p>{assistantText}</p>
                    {firstRecommendation && (
                      <div className="finding-card">
                        <span className="finding-icon">＋</span>
                        <div>
                          <strong>{firstRecommendation.add}</strong>
                          <p>{firstRecommendation.reason}</p>
                        </div>
                        <span className="impact">
                          {Math.round(firstRecommendation.confidence * 100)}%
                        </span>
                      </div>
                    )}
                  </>
                ) : sentMessage ? (
                  <p>
                    {loading
                      ? "Je confronte votre demande à la liste active et aux données disponibles…"
                      : sentMessage}
                  </p>
                ) : (
                  <>
                    <p>
                      {firstIssue?.detail ??
                        "Votre base de pioche est solide, mais le deck manque de protection pour conserver ses marqueurs après une interaction de masse."}
                    </p>
                    <div className="finding-card">
                      <span className="finding-icon">!</span>
                      <div>
                        <strong>
                          {firstIssue?.title ?? "Point de fragilité détecté"}
                        </strong>
                        <p>
                          {firstIssue?.detail ??
                            "Seulement 4 protections pour 11 permanents structurants."}
                        </p>
                      </div>
                      <span className="impact">Impact élevé</span>
                    </div>
                    <p>
                      {firstRecommendation ? (
                        <>{firstRecommendation.reason}</>
                      ) : (
                        <>
                          Je recommande de tester{" "}
                          <strong>Teferi’s Protection</strong> et{" "}
                          <strong>Heroic Intervention</strong>. Les deux
                          changements augmentent la résilience sans ralentir
                          votre plan principal.
                        </>
                      )}
                    </p>
                  </>
                )}
                <div className="source-row">
                  <span>Sources</span>
                  {(sources.length
                    ? sources
                    : [
                        {
                          id: "rules",
                          title: "Règles officielles",
                          url: "https://magic.wizards.com/en/rules",
                        },
                        {
                          id: "oracle",
                          title: "Oracle · Scryfall",
                          url: "https://scryfall.com",
                        },
                      ]
                  )
                    .slice(0, 3)
                    .map((source) => (
                      <a
                        href={source.url}
                        key={source.id}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {source.title}
                      </a>
                    ))}
                </div>
              </div>
            </div>
            <div className="suggestion-row">
              {[
                language === "FR"
                  ? "Optimiser la mana base"
                  : "Optimize the mana base",
                language === "FR" ? "Trouver 3 coupes" : "Find 3 cuts",
                language === "FR"
                  ? "Comparer au niveau 7"
                  : "Compare to power 7",
              ].map((item) => (
                <button
                  key={item}
                  onClick={() => setMessage(item)}
                  type="button"
                >
                  {item}
                  <span>→</span>
                </button>
              ))}
            </div>
            <form className="composer" onSubmit={submitMessage}>
              <button
                className="attach"
                onClick={() => setShowImporter(true)}
                aria-label="Ajouter un deck"
                type="button"
              >
                ＋
              </button>
              <input
                aria-label="Votre question"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder={
                  language === "FR"
                    ? "Demandez une analyse, une interaction ou une amélioration…"
                    : "Ask for an analysis, interaction, or upgrade…"
                }
              />
              <button
                className={`deep-mode ${deep ? "enabled" : ""}`}
                onClick={() => setDeep(!deep)}
                type="button"
              >
                <span>✦</span> {language === "FR" ? "Approfondie" : "Deep"}
              </button>
              <button
                className="send"
                aria-label="Envoyer"
                disabled={loading}
                type="submit"
              >
                ↑
              </button>
            </form>
            <p className="disclaimer">
              ManaScope est un contenu de fan non officiel, non approuvé par
              Wizards of the Coast.
            </p>
          </section>

          <aside className="deck-panel">
            <div className="panel-head">
              <div>
                <p className="eyebrow">ATELIER DE DECK</p>
                <h2>{activeDeck}</h2>
              </div>
              <button onClick={() => setShowImporter(true)} type="button">
                Modifier
              </button>
            </div>
            <div className="score-card">
              <div className="score-ring">
                <strong>{score}</strong>
                <span>/ 10</span>
              </div>
              <div>
                <p>Profil de puissance</p>
                <strong>
                  {analysis
                    ? analysis.legal
                      ? "Structure validée"
                      : "À corriger"
                    : "Optimisé, non-cEDH"}
                </strong>
                <span className="trend">↗ Calcul reproductible</span>
              </div>
            </div>
            <div className="stat-grid">
              <div>
                <span>Cartes</span>
                <strong>{deckCount}</strong>
                <small>
                  {analysis?.legal
                    ? "✓ Légal"
                    : analysis
                      ? "À vérifier"
                      : "✓ Légal"}
                </small>
              </div>
              <div>
                <span>Valeur mana</span>
                <strong>{manaValue}</strong>
                <small>Hors terrains</small>
              </div>
              <div>
                <span>Terrains</span>
                <strong>{landCount}</strong>
                <small>
                  {analysis?.probabilities[0]
                    ? `${Math.round(analysis.probabilities[0].value * 100)}% T3`
                    : "Stable"}
                </small>
              </div>
            </div>
            <div className="role-section">
              <div className="section-title">
                <strong>Équilibre des rôles</strong>
                <button type="button">Voir tout</button>
              </div>
              {roleStats.map(([name, value, width]) => (
                <div className="role-row" key={name}>
                  <div>
                    <span>{name}</span>
                    <strong>{value}</strong>
                  </div>
                  <div className="role-bar">
                    <i style={{ width: `${width}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="cards-section">
              <div className="section-title">
                <strong>Aperçu de la liste</strong>
                <button type="button">{deckCount} cartes</button>
              </div>
              {visibleCards.map(([amount, card, role], index) => (
                <div className="card-row" key={`${card}-${index}`}>
                  <span>{amount}</span>
                  <i className={`mana mana-${index}`}>
                    {["W", "◇", "◇", "W", "U"][index]}
                  </i>
                  <div>
                    <strong>{card}</strong>
                    <small>{role}</small>
                  </div>
                  <button
                    aria-label={`Analyser ${card}`}
                    onClick={() =>
                      setMessage(`Analyse le rôle de ${card} dans ce deck`)
                    }
                    type="button"
                  >
                    •••
                  </button>
                </div>
              ))}
            </div>
            <Link className="open-workshop" href="/workshop">
              Ouvrir l’atelier complet <span>→</span>
            </Link>
          </aside>
        </div>
      </section>

      {showImporter && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowImporter(false);
          }}
        >
          <form className="import-modal" onSubmit={importDeck}>
            <div className="modal-head">
              <div>
                <p className="eyebrow">IMPORTER UNE LISTE</p>
                <h2>Analyse reproductible</h2>
              </div>
              <button
                aria-label="Fermer"
                onClick={() => setShowImporter(false)}
                type="button"
              >
                ×
              </button>
            </div>
            <p>
              Collez une decklist au format « quantité + nom ». Les cartes sont
              résolues avec les données Oracle avant l’analyse.
            </p>
            <div className="import-fields">
              <label>
                Nom du deck
                <input
                  value={deckName}
                  onChange={(event) => setDeckName(event.target.value)}
                />
              </label>
              <label>
                Format
                <select
                  value={deckFormat}
                  onChange={(event) =>
                    setDeckFormat(event.target.value as MtgFormat)
                  }
                >
                  <option value="commander">Commander</option>
                  <option value="standard">Standard</option>
                </select>
              </label>
            </div>
            <label className="decklist-label">
              Decklist
              <textarea
                value={deckText}
                onChange={(event) => setDeckText(event.target.value)}
                spellCheck={false}
              />
            </label>
            {importError && <p className="import-error">{importError}</p>}
            <div className="modal-actions">
              <button onClick={() => setShowImporter(false)} type="button">
                Annuler
              </button>
              <button className="primary" disabled={importing} type="submit">
                {importing ? "Résolution des cartes…" : "Importer et analyser"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

function inferPrimaryRole(typeLine: string, oracleText: string): DeckRole {
  const text = `${typeLine} ${oracleText}`.toLocaleLowerCase();
  if (typeLine.toLocaleLowerCase().includes("land")) return "lands";
  if (/add .*mana|search your library for .*land/.test(text)) return "ramp";
  if (/draw .*card/.test(text)) return "draw";
  if (/destroy target|exile target|counter target|deals? \d+ damage/.test(text))
    return "interaction";
  if (/hexproof|indestructible|protection from|phase out/.test(text))
    return "protection";
  if (/search your library for a card/.test(text)) return "tutor";
  if (/creature|planeswalker/.test(typeLine.toLocaleLowerCase()))
    return "threat";
  return "other";
}
