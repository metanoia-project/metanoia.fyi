function idOf(address) {
  return String(address || '').toLowerCase();
}

function warehouseBase() {
  return (import.meta.env.VITE_WAREHOUSE_URL || '/warehouse').replace(/\/$/, '');
}

function warehouseUrl() {
  return `${warehouseBase()}/posts`;
}

function warehouseError(error) {
  const text = error?.message || String(error);
  if (/failed to fetch|networkerror|load failed/i.test(text)) {
    return new Error('Warehouse is unreachable.');
  }
  return error instanceof Error ? error : new Error(text);
}

async function readError(res) {
  const text = (await res.text()).trim();
  return new Error(text || res.statusText || `HTTP ${res.status}`);
}

export async function listHomePosts(address, { archived = false } = {}) {
  const author = idOf(address);
  if (!author) return [];
  try {
    const res = await fetch(
      `${warehouseUrl()}?wall=home&author=${encodeURIComponent(author)}${archived ? '&archived=1' : ''}`,
    );
    if (!res.ok) throw await readError(res);
    return res.json();
  } catch (error) {
    throw warehouseError(error);
  }
}

export async function listSquarePosts() {
  try {
    const res = await fetch(`${warehouseUrl()}?wall=square`);
    if (!res.ok) throw await readError(res);
    return res.json();
  } catch (error) {
    throw warehouseError(error);
  }
}

export async function removeHomePost(address, id) {
  const author = idOf(address);
  if (!author || !id) return null;
  try {
    const res = await fetch(
      `${warehouseUrl()}?id=${encodeURIComponent(id)}&author=${encodeURIComponent(author)}`,
      { method: 'DELETE' },
    );
    if (!res.ok) throw await readError(res);
    return true;
  } catch (error) {
    throw warehouseError(error);
  }
}

export async function voteSquarePost(address, id, side) {
  const author = idOf(address);
  if (!author || !id) return null;
  try {
    const res = await fetch(`${warehouseBase()}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, author, side }),
    });
    if (!res.ok) throw await readError(res);
    return res.json();
  } catch (error) {
    throw warehouseError(error);
  }
}

export async function addHomePost(address, body, { wall = 'home', nick = '' } = {}) {
  const author = idOf(address);
  const text = String(body || '').trim();
  if (!author || !text) return null;
  try {
    const res = await fetch(warehouseUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author, body: text, wall, nick }),
    });
    if (!res.ok) throw await readError(res);
    return res.json();
  } catch (error) {
    throw warehouseError(error);
  }
}

export async function archiveHomePost(address, id, archived) {
  const author = idOf(address);
  if (!author || !id) return null;
  try {
    const res = await fetch(warehouseUrl(), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, author, archived: Boolean(archived) }),
    });
    if (!res.ok) throw await readError(res);
    return res.json();
  } catch (error) {
    throw warehouseError(error);
  }
}
