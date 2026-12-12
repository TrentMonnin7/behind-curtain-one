import { useState, type ReactNode } from 'react';

/** The show's host artwork: a transparent cutout that stands on the curtains. */
export const HOST_IMAGE_URL = `${import.meta.env.BASE_URL}images/host.webp`;

interface HostSaysProps {
  line: ReactNode;
  /** Change this to pop a fresh speech bubble while the host stays on stage. */
  lineKey?: string;
  /** A shorter host, leaving room for buttons beneath him. */
  compact?: boolean;
}

/**
 * The host, standing in front of the curtains, with a speech bubble for his line.
 * If the artwork is missing, the speech bubble is shown on its own.
 */
export function HostSays({ line, lineKey, compact = false }: HostSaysProps) {
  const [imageOk, setImageOk] = useState(true);
  return (
    <div className={`bco-host ${compact ? 'bco-host--compact' : ''} ${imageOk ? '' : 'bco-host--no-image'}`} role="status">
      <div key={lineKey} className="bco-host__bubble">
        {line}
      </div>
      {imageOk && (
        <img
          className="bco-host__img"
          src={HOST_IMAGE_URL}
          alt="The host, holding a microphone"
          draggable={false}
          onError={() => setImageOk(false)}
        />
      )}
    </div>
  );
}

/** The host's call to the clue givers, optionally announcing the round. */
export function CallCluegivers({ round }: { round?: number }) {
  return (
    <>
      {round !== undefined && <span className="bco-host__round">ROUND {round}!</span>}
      <span className="bco-host__shout">CLUE GIVERS ONLY!</span>
    </>
  );
}
