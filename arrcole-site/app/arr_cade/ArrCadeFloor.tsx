"use client";

import { useEffect, useRef, useState } from "react";
import { Cabinet } from "./Cabinet";

const GAMES = {
  "sky-pilot": {
    slot: "01",
    title: "SKY PILOT",
    src: "/sky-pilot/embed.html",
  },
  "alien-outpost": {
    slot: "02",
    title: "ALIEN OUTPOST",
    src: "/alien-outpost/embed.html",
  },
} as const;

type GameId = keyof typeof GAMES;

const CABINETS = [
  { slot: "01", title: "SKY PILOT", status: "PLAY", playable: true, game: "sky-pilot" },
  { slot: "02", title: "ALIEN OUTPOST", status: "PLAY", playable: true, game: "alien-outpost" },
  { slot: "03", title: "EMPTY", status: "EMPTY", playable: false },
  { slot: "04", title: "EMPTY", status: "EMPTY", playable: false },
] as const;

export function ArrCadeFloor() {
  const [playing, setPlaying] = useState<GameId | null>(null);
  const frameRef = useRef<HTMLElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const active = playing ? GAMES[playing] : null;

  useEffect(() => {
    if (!playing) return;
    frameRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    iframeRef.current?.focus();
  }, [playing]);

  return (
    <main className="arr-cade arr-cade-shell">
      <div className="arr-cade-inner">
        {active ? (
          <section
            ref={frameRef}
            className="arr-cade-play"
            aria-label={`${active.title} play frame`}
          >
            <header className="arr-cade-play-bar">
              <span>
                CAB {active.slot} · {active.title}
              </span>
              <button
                type="button"
                className="arr-cade-play-close"
                onClick={() => setPlaying(null)}
              >
                Close
              </button>
            </header>
            <iframe
              key={active.src}
              ref={iframeRef}
              className="arr-cade-play-frame"
              title={active.title}
              src={active.src}
            />
          </section>
        ) : null}

        <p className="arr-cade-kicker">mini arcade</p>
        <h1 className="arr-cade-title">arr_cade</h1>
        <p className="arr-cade-lede">
          A floor of cabinets for short games. Cabinet 01 holds Sky Pilot.
          Cabinet 02 holds Alien Outpost. Click a live cabinet to open the play
          frame.
        </p>
        <div className="arr-cade-rule" aria-hidden="true" />
        <section className="arr-cade-grid" aria-label="Arcade cabinets">
          {CABINETS.map((cabinet) => (
            <Cabinet
              key={cabinet.slot}
              slot={cabinet.slot}
              title={cabinet.title}
              status={cabinet.status}
              playable={cabinet.playable}
              onPlay={
                cabinet.playable && "game" in cabinet
                  ? () => {
                      setPlaying(cabinet.game);
                    }
                  : undefined
              }
            />
          ))}
        </section>
      </div>
    </main>
  );
}
