import { Cabinet } from "./Cabinet";

const CABINETS = ["01", "02", "03", "04"] as const;

export default function ArrCadePage() {
  return (
    <main className="arr-cade arr-cade-shell">
      <div className="arr-cade-inner">
        <p className="arr-cade-kicker">mini arcade</p>
        <h1 className="arr-cade-title">arr_cade</h1>
        <p className="arr-cade-lede">
          A floor of cabinets for short games. The carts are not in yet, so every
          screen is still waiting.
        </p>
        <div className="arr-cade-rule" aria-hidden="true" />
        <section className="arr-cade-grid" aria-label="Empty arcade cabinets">
          {CABINETS.map((slot) => (
            <Cabinet key={slot} slot={slot} />
          ))}
        </section>
      </div>
    </main>
  );
}
