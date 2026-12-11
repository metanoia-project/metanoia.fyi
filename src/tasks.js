import { isFounder } from './dao.js';
import { hasVerifiedRole } from './roles.js';

const KEY = 'metanoia.tasks';

function readAll() {
  try {
    const rows = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

function writeAll(rows) {
  localStorage.setItem(KEY, JSON.stringify(rows));
  return rows;
}

function keyOf(address) {
  return String(address).toLowerCase();
}

export function listTasks() {
  return readAll();
}

export function getTask(id) {
  return readAll().find((row) => row.id === String(id)) || null;
}

export function createTask(address, fields) {
  if (!isFounder(address)) return { error: 'execution' };
  const title = String(fields.title || '').trim();
  const role = String(fields.role || '').trim();
  if (!title) return { error: 'title' };
  if (!role) return { error: 'role' };
  const task = {
    id: String(Date.now()),
    title,
    body: String(fields.body || '').trim(),
    role,
    amount: String(fields.amount || '').trim(),
    author: keyOf(address),
    assignee: null,
    status: 'open',
    createdAt: Date.now(),
  };
  writeAll([task, ...readAll()]);
  return { task };
}

export function assignTask(id, address) {
  const rows = readAll();
  const task = rows.find((row) => row.id === String(id));
  if (!task || task.status !== 'open') return { error: 'closed' };
  if (!hasVerifiedRole(address, task.role)) return { error: 'role' };
  task.assignee = keyOf(address);
  task.status = 'assigned';
  writeAll(rows);
  return { task };
}

export function completeTask(id, address) {
  const rows = readAll();
  const task = rows.find((row) => row.id === String(id));
  if (!task || task.status !== 'assigned') return { error: 'closed' };
  if (keyOf(address) !== task.assignee) return { error: 'author' };
  task.status = 'done';
  writeAll(rows);
  return { task };
}

export function executeTask(id, address) {
  if (!isFounder(address)) return { error: 'execution' };
  const rows = readAll();
  const task = rows.find((row) => row.id === String(id));
  if (!task || task.status !== 'done') return { error: 'closed' };
  task.status = 'executed';
  task.executedAt = Date.now();
  writeAll(rows);
  return { task };
}
