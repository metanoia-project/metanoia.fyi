import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { SignInLink, useMember } from '../MemberGate.jsx';
import Nav from '../Nav.jsx';
import {
  deleteProposal,
  executeProposal,
  getProposal,
  isFounder,
  majorityMet,
  quorumMet,
  statusOf,
  tally,
  voteOn,
  withdrawProposal,
} from '../dao.js';

function Card() {
  const { id } = useParams();
  const { address, members, canAct } = useMember();
  const [nonce, setNonce] = useState(0);
  const [deleted, setDeleted] = useState(false);
  const proposal = useMemo(() => getProposal(id), [id, nonce]);

  if (deleted || !proposal) return <Navigate to="/vote" replace />;

  const counts = tally(proposal);
  const status = statusOf(proposal, members ?? 0);
  const memberCount = members ?? 0;
  const hasQuorum = quorumMet(counts, memberCount);
  const hasMajority = majorityMet(counts);
  const mine = address ? proposal.votes[address.toLowerCase()] : null;
  const open = status === 'active' || status === 'passed';
  const canExecute = isFounder(address) && status === 'passed';
  const canWithdraw = address && address.toLowerCase() === proposal.author && open;
  const canDelete =
    address && (address.toLowerCase() === proposal.author || isFounder(address));

  const fields = [
    ['Model', proposal.model],
    ['Run', proposal.run],
    ['Budget', proposal.budget],
    ['Form', proposal.form],
    ['Recipient', proposal.recipient],
    ['Amount', proposal.amount ? `${proposal.amount} USDC` : ''],
  ];

  return (
    <main className="cabinet">
      <Nav />
      <p className="soon">{status}</p>
      <h1 className="proposal-title">{proposal.title}</h1>
      {proposal.body ? <p className="note">{proposal.body}</p> : null}
      <dl className="proposal-meta">
        {fields.map(([label, value]) =>
          value ? (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ) : null,
        )}
      </dl>
      <p className="soon">
        Quorum {counts.voters}/{memberCount}
        {hasQuorum ? ' met' : ''}
      </p>
      <p className="soon">
        Majority For {counts.for} Against {counts.against} Abstain {counts.abstain}
        {hasMajority ? ' met' : ''}
      </p>
      {open && !canAct ? <SignInLink>Sign in to vote</SignInLink> : null}
      {open && canAct ? (
        <div className="vote-row">
          {['for', 'against', 'abstain'].map((choice) => (
            <button
              key={choice}
              className={mine === choice ? 'auth-primary' : 'auth-secondary'}
              type="button"
              onClick={() => {
                voteOn(id, address, choice);
                setNonce((n) => n + 1);
              }}
            >
              {choice === 'for' ? 'For' : choice === 'against' ? 'Against' : 'Abstain'}
            </button>
          ))}
        </div>
      ) : null}
      {canExecute ? (
        <button
          className="join"
          type="button"
          onClick={() => {
            executeProposal(id, address);
            setNonce((n) => n + 1);
          }}
        >
          Execution
        </button>
      ) : null}
      {canWithdraw ? (
        <button
          className="join"
          type="button"
          onClick={() => {
            withdrawProposal(id, address);
            setNonce((n) => n + 1);
          }}
        >
          Withdraw
        </button>
      ) : null}
      {canDelete ? (
        <button
          className="join"
          type="button"
          onClick={() => {
            const result = deleteProposal(id, address);
            if (!result.error) setDeleted(true);
          }}
        >
          Delete
        </button>
      ) : null}
      <Link className="join" to="/vote">
        Proposals
      </Link>
    </main>
  );
}

// Public: guests can read it, actions ask to sign in.
export default function Proposal() {
  return <Card />;
}
