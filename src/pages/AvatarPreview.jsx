import { useState } from 'react';
import AvatarStudio from '../AvatarStudio.jsx';
import { normalize } from '../avatar.js';

// Dev-only preview of the avatar builder: no sign-in, no mint.
export default function AvatarPreview() {
  const [traits, setTraits] = useState(() => normalize({}));
  return (
    <main className="studio">
      <p className="soon">Preview of the avatar builder (local only, no mint).</p>
      <AvatarStudio traits={traits} setTraits={setTraits} />
    </main>
  );
}
