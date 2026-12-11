import { useState } from 'react';
import AvatarStudio from '../AvatarStudio.jsx';
import { normalize } from '../avatar.js';

export default function BuilderNFT() {
  const [traits, setTraits] = useState(() => normalize({}));
  return (
    <main className="studio">
      <AvatarStudio traits={traits} setTraits={setTraits} />
    </main>
  );
}
