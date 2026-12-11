import { useState } from 'react';
import { executeMintFor } from './mintFace.js';
import { listMintQueue } from './mintQueue.js';
import { patchProfile } from './username.js';

function shortAddr(address) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export default function FaceQueue({ founder, web3Auth, walletClient }) {
  const [rows, setRows] = useState(() => listMintQueue());
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  if (!rows.length) return null;

  return (
    <section className="mint-queue">
      {error ? <p className="auth-error">{error}</p> : null}
      {rows.map((row) => (
        <div key={row.address} className="mint-queue-row">
          {row.image ? <img className="mint-queue-face" src={row.image} alt="" /> : null}
          <span className="mint-queue-who">{shortAddr(row.address)}</span>
          <button
            className="join"
            type="button"
            disabled={Boolean(busy)}
            onClick={async () => {
              setBusy(row.address);
              setError('');
              try {
                const minted = await executeMintFor({
                  web3Auth,
                  walletClient,
                  founder,
                  request: row,
                });
                patchProfile(row.address, {
                  avatar: row.traits,
                  tokenId: minted.tokenId || null,
                  tx: minted.tx || null,
                  contract: minted.contract || null,
                });
                setRows(listMintQueue());
              } catch (e) {
                setError(e.message || String(e));
              } finally {
                setBusy('');
              }
            }}
          >
            {busy === row.address ? '…' : 'Confirm'}
          </button>
        </div>
      ))}
    </section>
  );
}
