import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatEther, isAddress, parseEther } from 'viem';
import { useBalance, useSendTransaction, useSwitchChain, useAccount } from 'wagmi';
import PixelQR from '../PixelQR.jsx';
import {
  useFunding,
  useSwap,
  useWeb3AuthConnect,
} from '@web3auth/modal/react';
import Nav from '../Nav.jsx';
import LoginModal from '../LoginModal.jsx';
import { DEMO, useSession } from '../demo.js';
import { listRuns } from '../runs.js';
import { listTasks } from '../tasks.js';

// Wallet: balance on Base, the wallet's own screens (top up, receive, swap,
// send) from MetaMask Embedded Wallets, and money tied up in the project.
const BASE_ID = 8453;

const FUNDER_STATUS = {
  locked: 'Locked',
  released: 'Paid out',
  refunded: 'Refunded',
  dispute: 'In dispute',
};

function SendForm({ onDone }) {
  const { chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { sendTransactionAsync } = useSendTransaction();
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  return (
    <form
      className="wallet-panel"
      onSubmit={async (event) => {
        event.preventDefault();
        setNote('');
        const target = to.trim();
        if (!isAddress(target)) return setNote('Check the address');
        let value;
        try {
          value = parseEther(amount.trim());
        } catch {
          return setNote('Check the amount');
        }
        if (value <= 0n) return setNote('Check the amount');
        setBusy(true);
        try {
          if (Number(chainId) !== BASE_ID) await switchChainAsync({ chainId: BASE_ID });
          const hash = await sendTransactionAsync({ to: target, value, chainId: BASE_ID });
          setNote(`Sent. ${hash.slice(0, 10)}…`);
          setTo('');
          setAmount('');
          onDone?.();
        } catch (e) {
          setNote(/rejected|denied/i.test(e?.message || '') ? 'Cancelled' : e?.shortMessage || e?.message || String(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="wallet-field">
        <span className="settings-label">To</span>
        <input
          className="settings-input"
          name="to"
          placeholder="0x…"
          autoComplete="off"
          spellCheck={false}
          value={to}
          disabled={busy}
          onChange={(e) => setTo(e.target.value)}
        />
      </label>
      <label className="wallet-field">
        <span className="settings-label">Amount, ETH</span>
        <input
          className="settings-input"
          name="amount"
          inputMode="decimal"
          placeholder="0.001"
          value={amount}
          disabled={busy}
          onChange={(e) => setAmount(e.target.value.replace(',', '.'))}
        />
      </label>
      <button className="px-btn" type="submit" disabled={busy || !to.trim() || !amount.trim()}>
        {busy ? 'Confirm in wallet…' : 'Send on Base'}
      </button>
      {note ? <p className="settings-note">{note}</p> : null}
    </form>
  );
}

export default function Wallet() {
  const { isConnected, address } = useSession();
  const { connectorName } = useWeb3AuthConnect();
  const embedded = connectorName === 'auth';
  const { data: balance, isLoading, refetch } = useBalance({
    address,
    chainId: BASE_ID,
    query: { enabled: Boolean(address) && !DEMO },
  });
  const { showFunding, loading: funding } = useFunding();
  const { showSwap, loading: swapping } = useSwap();
  const [copied, setCopied] = useState(false);
  const [panel, setPanel] = useState('');
  const [error, setError] = useState('');

  if (!isConnected || !address) {
    return (
      <main className="cabinet">
        <Nav />
        <div className="account-empty">
          <LoginModal inline />
        </div>
      </main>
    );
  }

  const me = address.toLowerCase();
  const stakes = listRuns()
    .map((run) => ({ run, row: (run.funders || []).find((f) => f.address === me) }))
    .filter((x) => x.row);
  const earned = listTasks().filter((t) => t.assignee === me && t.status === 'executed');

  const tryIt = async (fn) => {
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e?.message || String(e));
    }
  };

  const eth = balance ? Number(formatEther(balance.value)) : null;
  const shown =
    DEMO ? '—' : isLoading ? '…' : eth === null ? '—' : eth.toLocaleString(undefined, { maximumFractionDigits: 6 });

  return (
    <main className="cabinet profile">
      <Nav />
      <div className="settings">
        <section className="wallet-balance">
          <span className="settings-title">Balance on Base</span>
          <p className="wallet-amount">
            {shown} <span>ETH</span>
          </p>
          <button
            className="settings-link settings-address"
            type="button"
            onClick={() =>
              navigator.clipboard?.writeText(address).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              })
            }
          >
            {copied ? 'Copied' : address}
          </button>
        </section>

        {DEMO ? (
          <p className="settings-note">Wallet actions need a real login.</p>
        ) : (
          <>
            <div className="wallet-actions">
              {embedded ? (
                <button className="px-btn" type="button" disabled={funding} onClick={() => tryIt(() => showFunding())}>
                  Top up
                </button>
              ) : (
                <a className="px-btn" href="https://portfolio.metamask.io/buy" target="_blank" rel="noreferrer">
                  Top up ↗
                </a>
              )}
              <button
                className={`px-btn${panel === 'receive' ? ' is-on' : ''}`}
                type="button"
                onClick={() => setPanel((p) => (p === 'receive' ? '' : 'receive'))}
              >
                Receive
              </button>
              <button
                className={`px-btn${panel === 'send' ? ' is-on' : ''}`}
                type="button"
                onClick={() => setPanel((p) => (p === 'send' ? '' : 'send'))}
              >
                Send
              </button>
              {embedded ? (
                <button className="px-btn" type="button" disabled={swapping} onClick={() => tryIt(() => showSwap())}>
                  Swap
                </button>
              ) : (
                <a className="px-btn" href="https://portfolio.metamask.io/swap" target="_blank" rel="noreferrer">
                  Swap ↗
                </a>
              )}
            </div>
            {panel === 'receive' ? (
              <div className="wallet-panel wallet-receive">
                <PixelQR value={address} />
                <p className="settings-note">Send only on the Base network to this address.</p>
              </div>
            ) : null}
            {panel === 'send' ? <SendForm onDone={() => refetch()} /> : null}
          </>
        )}
        {error ? <p className="px-login-error">{error}</p> : null}

        <section className="settings-group">
          <h2 className="settings-title">In projects</h2>
          {stakes.length ? (
            <ul className="notif-list">
              {stakes.map(({ run, row }) => (
                <li key={run.id}>
                  <Link to={`/projects/${run.id}`}>
                    <span className="notif-text">{run.model}</span>
                    <span className="notif-action">
                      {row.units} × {run.unitPrice}
                    </span>
                    <span className="notif-time">{FUNDER_STATUS[row.status] || row.status}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="profile-empty">Nothing funded yet.</p>
          )}
        </section>

        {earned.length ? (
          <section className="settings-group">
            <h2 className="settings-title">Earned for tasks</h2>
            <ul className="notif-list">
              {earned.map((task) => (
                <li key={task.id}>
                  <Link to={`/tasks/${task.id}`}>
                    <span className="notif-text">{task.title}</span>
                    <span className="notif-time">{task.amount || '—'}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <a
          className="settings-link"
          href={`https://basescan.org/address/${address}`}
          target="_blank"
          rel="noreferrer"
        >
          All transactions on Basescan ↗
        </a>
      </div>
    </main>
  );
}
