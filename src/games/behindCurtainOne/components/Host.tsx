import { useState, type ReactNode } from 'react';

/** The host's repertoire of poses: transparent cutouts that stand on the curtains. */
export type HostPose = 'present' | 'gasp' | 'wink' | 'cheer' | 'ponder';

const POSE_ALT: Record<HostPose, string> = {
  present: 'The host, gesturing to the stage',
  gasp: 'The host, gasping with a hand up',
  wink: 'The host, winking and pointing with his thumb',
  cheer: 'The host, pumping his fist',
  ponder: 'The host, thinking with a hand on his chin',
};

export const hostImageUrl = (pose: HostPose) => `${import.meta.env.BASE_URL}images/host-${pose}.webp`;

/** Fetch every pose up front so a change of pose never flashes. */
export function preloadHostPoses() {
  for (const pose of Object.keys(POSE_ALT) as HostPose[]) {
    const img = new Image();
    img.src = hostImageUrl(pose);
  }
}

interface HostSaysProps {
  line: ReactNode;
  pose?: HostPose;
  /** Change this to pop a fresh speech bubble while the host stays on stage. */
  lineKey?: string;
  /**
   * stage: full height, bubble above. compact: shorter, leaving room below.
   * aside: a small host beside his bubble, for busy screens.
   */
  size?: 'stage' | 'compact' | 'aside';
  className?: string;
}

/**
 * The host with a speech bubble for his line.
 * If the artwork is missing, the speech bubble is shown on its own.
 */
export function HostSays({ line, pose = 'present', lineKey, size = 'stage', className = '' }: HostSaysProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const src = hostImageUrl(pose);
  const imageOk = failed !== src;
  return (
    <div className={`bco-host bco-host--${size} ${imageOk ? '' : 'bco-host--no-image'} ${className}`} role="status">
      <div key={lineKey} className="bco-host__bubble">
        {line}
      </div>
      {imageOk && (
        <img
          key={pose}
          className={`bco-host__img bco-host__img--${pose}`}
          src={src}
          alt={POSE_ALT[pose]}
          draggable={false}
          onError={() => setFailed(src)}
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
