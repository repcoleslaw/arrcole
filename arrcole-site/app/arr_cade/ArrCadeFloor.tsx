"use client";

import { useEffect, useRef, useState } from "react";
import { Cabinet } from "./Cabinet";

const CABINETS = [
  { slot: "01", title: "SKY PILOT", status: "PLAY", playable: true },
  { slot: "02", title: "EMPTY", status: "EMPTY", playable: false },
  { slot: "03", title: "EMPTY", status: "EMPTY", playable: false },
  { slot: "04", title: "EMPTY", status: "EMPTY", playable: false },
] as const;

export function ArrCadeFloor() {
  const [playing, setPlaying] = useState(false);
  const frameRef = useRef<HTMLElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!playing) return;
    frameRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    iframeRef.current?.focus();
  }, [playing]);

  return (
    <main className="arr-cade arr-cade-shell">
      <div className="arr-cade-inner">
        {playing ? (
          <section
            ref={frameRef}
            className="arr-cade-play"
            aria-label="Sky Pilot play frame"
          >
            <header className="arr-cade-play-bar">
              <span>CAB 01 · SKY PILOT</span>
              <button
                type="button"
                className="arr-cade-play-close"
                onClick={() => setPlaying(false)}
              >
                Close
              </button>
            </header>
            <iframe
              ref={iframeRef}
              className="arr-cade-play-frame"
              title="Sky Pilot"
              src="/sky-pilot/embed.html"
            />
          </section>
        ) : null}

        <p className="arr-cade-kicker">mini arcade</p>
        <h1 className="arr-cade-title">arr_cade</h1>
        <p className="arr-cade-lede">
          A floor of cabinets for short games. Cabinet 01 holds Sky Pilot. Click
          it to open the play frame.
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
                cabinet.playable
                  ? () => {
                      setPlaying(true);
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
