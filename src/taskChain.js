// Task lifecycle as the on-chain contract will see it (docs/task-contract.md).
// Today every call runs against the local projects store; later each function becomes one contract write
// (wagmi writeContract) and `stateOf` reads the task state from the chain. The UI only talks to this file.
import { acceptTask, canTake, isUnlocked, submitTask, takeTask, taskPay, TASK_STAKE } from './projects.js';

// Same order as the Solidity enum TaskState.
export const TaskState = { Locked: 0, Open: 1, Assigned: 2, Submitted: 3, Accepted: 4 };

export function stateOf(p, t) {
  if (t.status === 'accepted') return TaskState.Accepted;
  if (!isUnlocked(p, t)) return TaskState.Locked;
  if (t.takers.some((s) => s.status === 'submitted')) return TaskState.Submitted;
  if (t.status === 'taken') return TaskState.Assigned;
  return TaskState.Open;
}

// Stake the worker locks when assigning: 10% of the seat pay.
export function stakeOf(p, t) {
  return Math.round(((taskPay(p, t) / t.seats) * TASK_STAKE) * 100) / 100;
}

// What this person can do with the task right now: assign (locks the stake), submit, accept, or nothing.
export function actionFor(p, t, address) {
  const me = address ? address.toLowerCase() : '';
  const state = stateOf(p, t);
  if (state === TaskState.Open) return { kind: 'assign', blocked: me ? canTake(p, t, address) : 'Sign in' };
  if (state === TaskState.Assigned && t.takers.some((s) => s.address === me && s.status === 'taken')) return { kind: 'submit', blocked: null };
  if (state === TaskState.Submitted && p.author === me) return { kind: 'accept', blocked: null };
  return { kind: null, blocked: null };
}

// contract: assign(taskId) payable (stake)
export const assign = (p, t, address) => takeTask(p.id, t.id, address);
// contract: submit(taskId, proofUri)
export const submit = (p, t, address, proofUri) => submitTask(p.id, t.id, address, proofUri);
// contract: accept(taskId, worker) releases pay and stake, only the project author
export function accept(p, t, address) {
  const s = t.takers.find((x) => x.status === 'submitted');
  return s ? acceptTask(p.id, t.id, address, s.address) : { error: 'Nothing to accept' };
}
