const KEY = 'metanoia.notes';

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

function addressKey(address) {
  return String(address).toLowerCase();
}

export function listNotes(address) {
  if (!address) return [];
  const notes = readAll()[addressKey(address)];
  return Array.isArray(notes) ? notes : [];
}

export function addNote(address, text) {
  const body = String(text || '').trim();
  if (!address || !body) return listNotes(address);
  const all = readAll();
  const key = addressKey(address);
  const notes = Array.isArray(all[key]) ? all[key] : [];
  all[key] = [{ id: String(Date.now()), text: body, at: Date.now() }, ...notes];
  localStorage.setItem(KEY, JSON.stringify(all));
  return all[key];
}
