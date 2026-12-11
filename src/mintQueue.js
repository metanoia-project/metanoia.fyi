const KEY = 'metanoia.mintQueue';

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
  return String(address || '').toLowerCase();
}

export function listMintQueue() {
  return readAll();
}

export function getMintRequest(address) {
  const key = keyOf(address);
  return readAll().find((row) => row.address === key) || null;
}

export function queueMint(request) {
  const address = keyOf(request.address);
  if (!address) return { error: 'address' };
  const rows = readAll().filter((row) => row.address !== address);
  rows.push({
    address,
    on: request.on,
    color: request.color,
    image: request.image,
    look: request.look,
    signature: request.signature,
    traits: request.traits || null,
    at: Date.now(),
  });
  writeAll(rows);
  return { ok: true };
}

export function dropMintRequest(address) {
  writeAll(readAll().filter((row) => row.address !== keyOf(address)));
}
