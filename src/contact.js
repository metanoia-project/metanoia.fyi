// Contact email kept in the warehouse (D1). Reading gives only a masked form;
// saving needs a wallet signature, so nobody can set it for someone else.

function base() {
  return (import.meta.env.VITE_WAREHOUSE_URL || '/warehouse').replace(/\/$/, '');
}

export async function readContact(address) {
  const res = await fetch(`${base()}/contact?address=${encodeURIComponent(String(address).toLowerCase())}`);
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
  return res.json();
}

export function contactMessage(address, email) {
  return `Metanoia contact email\nAddress: ${String(address).toLowerCase()}\nEmail: ${email}\nTime: ${Date.now()}`;
}

export async function saveContact(address, message, signature) {
  const res = await fetch(`${base()}/contact`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ address: String(address).toLowerCase(), message, signature }),
  });
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
  return res.json();
}
