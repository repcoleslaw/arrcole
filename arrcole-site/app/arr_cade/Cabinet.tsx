export function Cabinet({
  slot,
  title,
  status,
  playable,
  onPlay,
}: {
  slot: string;
  title: string;
  status: string;
  playable: boolean;
  onPlay?: () => void;
}) {
  const body = (
    <>
      <header className="arr-cade-marquee">
        <span>CAB {slot}</span>
        <span>{status}</span>
      </header>

      <div className="arr-cade-bezel">
        <div className="arr-cade-screen">
          <div className="arr-cade-screen-copy">
            <span>{playable ? title : "NO CART"}</span>
            {playable ? (
              <span>CLICK TO PLAY</span>
            ) : (
              <span className="arr-cade-blink" aria-hidden="true">
                _
              </span>
            )}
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
    </>
  );

  if (playable) {
    return (
      <button
        type="button"
        className="arr-cade-cabinet arr-cade-cabinet-play"
        aria-label={`Cabinet ${slot}, ${title}. Click to play.`}
        onClick={onPlay}
      >
        {body}
      </button>
    );
  }

  return (
    <article className="arr-cade-cabinet" aria-label={`Cabinet ${slot}, empty`}>
      {body}
    </article>
  );
}
