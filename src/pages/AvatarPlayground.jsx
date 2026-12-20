import { useState } from 'react';
import AvatarStudio from '../AvatarStudio.jsx';
import Nav from '../Nav.jsx';
import { normalize, pngDataUrl } from '../avatar.js';

// Avatar Playground (Protocol): the avatar builder open to everyone, no
// sign-in. Randomise, tweak and download the result as a PNG. Nothing is
// minted or saved here; keeping a face as FACE NFT stays in sign-up (/avatar).
export default function AvatarPlayground() {
  const [traits, setTraits] = useState(() => normalize({}));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const download = async () => {
    setBusy(true);
    setError('');
    try {
      const url = await pngDataUrl(traits);
      const link = document.createElement('a');
      link.href = url;
      link.download = `metanoia-avatar-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="studio playground">
      <Nav />
      <AvatarStudio traits={traits} setTraits={setTraits} error={error} />
      <button className="px-btn playground-download" type="button" disabled={busy} onClick={download}>
        {busy ? '…' : 'Download PNG'}
      </button>
    </main>
  );
}
