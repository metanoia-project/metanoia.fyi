import { useState } from 'react';
import { WALLET_CONNECTORS } from '@web3auth/modal';
import { useWeb3Auth } from '@web3auth/modal/react';
import { useAccount } from 'wagmi';
import { switchToBase, walletProvider } from './wallet.js';

export default function WalletBar() {
  const { address, chainId } = useAccount();
  const { web3Auth } = useWeb3Auth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const onBase = Number(chainId) === 8453;

  if (!address) return null;
  if (web3Auth?.primaryConnectorName === WALLET_CONNECTORS.AUTH) return null;
  if (onBase) return null;

  return (
    <div className="wallet-bar">
      <button
        className="join"
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            await switchToBase(walletProvider(web3Auth));
          } catch (e) {
            setError(e.message || String(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? '…' : 'Base'}
      </button>
      {error ? <p className="auth-error">{error}</p> : null}
    </div>
  );
}
