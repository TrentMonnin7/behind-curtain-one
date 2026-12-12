import { useState } from 'react';

/** The show's host artwork. Drop the image at public/images/host.png. */
export const HOST_IMAGE_URL = `${import.meta.env.BASE_URL}images/host.png`;

/**
 * The host, framed in a brass arch, with a speech bubble for his line.
 * If the artwork is missing, the speech bubble is shown on its own.
 */
export function HostSays({ line }: { line: string }) {
  const [imageOk, setImageOk] = useState(true);
  return (
    <div className={`bco-host ${imageOk ? '' : 'bco-host--no-image'}`} role="status">
      <p className="bco-host__bubble">{line}</p>
      {imageOk && (
        <div className="bco-host__frame">
          <img
            className="bco-host__img"
            src={HOST_IMAGE_URL}
            alt="The host, holding a microphone"
            draggable={false}
            onError={() => setImageOk(false)}
          />
        </div>
      )}
    </div>
  );
}
