export function Cabinet({ slot }: { slot: string }) {
  return (
    <article className="arr-cade-cabinet" aria-label={`Cabinet ${slot}, empty`}>
      <header className="arr-cade-marquee">
        <span>CAB {slot}</span>
        <span>EMPTY</span>
      </header>

      <div className="arr-cade-bezel">
        <div className="arr-cade-screen">
          <div className="arr-cade-screen-copy">
            <span>NO CART</span>
            <span className="arr-cade-blink" aria-hidden="true">
              _
            </span>
          </div>
        </div>
      </div>

      <div className="arr-cade-deck" aria-hidden="true">
        <div className="arr-cade-stick">
          <span className="arr-cade-stick-base" />
        </div>
        <span className="arr-cade-slot" />
        <div className="arr-cade-buttons">
          <span className="arr-cade-button" />
          <span className="arr-cade-button" />
        </div>
      </div>

      <footer className="arr-cade-footer">
        <span>INSERT COIN</span>
        <span className="arr-cade-coin" aria-hidden="true" />
      </footer>
    </article>
  );
}
