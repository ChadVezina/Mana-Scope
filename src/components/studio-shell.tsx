"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const navItems = [
  { href: "/", icon: "✦", label: "Copilote", short: "IA" },
  { href: "/decks", icon: "▤", label: "Mes decks", short: "Decks" },
  { href: "/metagame", icon: "◉", label: "Métagame", short: "Méta" },
  { href: "/cards", icon: "⌕", label: "Cartes", short: "Cartes" },
  { href: "/workshop", icon: "◇", label: "Atelier", short: "Atelier" },
];

type StudioShellProps = {
  children: React.ReactNode;
  title: string;
  eyebrow?: string;
  meta?: string;
  action?: React.ReactNode;
};

export function StudioShell({
  children,
  title,
  eyebrow,
  meta,
  action,
}: StudioShellProps) {
  const pathname = usePathname();
  const [profileOpen, setProfileOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  async function share() {
    await navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="studio-shell">
      <aside className="studio-sidebar">
        <Link
          className="studio-brand"
          href="/"
          aria-label="ManaScope — Accueil"
        >
          <span className="brand-sigil">
            <i />
            <b>M</b>
          </span>
          <span>
            <strong>ManaScope</strong>
            <small>MTG Intelligence</small>
          </span>
        </Link>

        <Link className="studio-create" href="/workshop">
          <span>＋</span> Nouvelle analyse <kbd>N</kbd>
        </Link>

        <nav className="studio-nav" aria-label="Navigation principale">
          <p>ESPACE DE TRAVAIL</p>
          {navItems.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                className={active ? "active" : ""}
                href={item.href}
                key={item.href}
              >
                <span>{item.icon}</span>
                <b>{item.label}</b>
                {item.href === "/decks" && <em>3</em>}
              </Link>
            );
          })}
        </nav>

        <section className="active-decks">
          <p>RÉCENTS</p>
          <Link href="/workshop">
            <i className="deck-beacon gold" />
            <span>
              Atraxa · Prolifération<small>Commander · révision 8</small>
            </span>
          </Link>
          <Link href="/workshop">
            <i className="deck-beacon blue" />
            <span>
              Dimir Midrange<small>Standard · révision 3</small>
            </span>
          </Link>
          <Link href="/workshop">
            <i className="deck-beacon red" />
            <span>
              Boros Convoke<small>Standard · révision 5</small>
            </span>
          </Link>
        </section>

        <div className="studio-sidebar-foot">
          <div className="daily-meter">
            <span>
              <i />
              Crédits d’analyse
            </span>
            <b>18 / 25</b>
            <div>
              <i />
            </div>
          </div>
          <button
            className="studio-profile"
            onClick={() => setProfileOpen(!profileOpen)}
            type="button"
          >
            <span>CV</span>
            <span>
              <b>Chad Vezina</b>
              <small>Compte GitHub connecté</small>
            </span>
            <i>⌄</i>
          </button>
          {profileOpen && (
            <div className="profile-popover">
              <button type="button">Préférences</button>
              <button type="button">Exporter mes données</button>
              <button type="button">Mode invité</button>
            </div>
          )}
        </div>
      </aside>

      <section className="studio-main">
        <header className="studio-topbar">
          <div className="studio-title">
            <span className="signal-dot" />
            <div>
              {eyebrow && <small>{eyebrow}</small>}
              <strong>{title}</strong>
            </div>
            {meta && <em>{meta}</em>}
          </div>
          <div className="studio-actions">
            {action}
            <button onClick={share} type="button" title="Copier le lien">
              {copied ? "✓ Copié" : "↗ Partager"}
            </button>
            <Link href="/workshop" className="top-cta">
              Analyser un deck
            </Link>
          </div>
        </header>
        <div className="studio-content">{children}</div>
      </section>

      <nav className="mobile-dock" aria-label="Navigation mobile">
        {navItems.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              className={active ? "active" : ""}
              href={item.href}
              key={item.href}
            >
              <span>{item.icon}</span>
              <b>{item.short}</b>
            </Link>
          );
        })}
      </nav>
    </main>
  );
}
