import { createPublicClient, fallback, http } from 'viem';
import { base } from 'viem/chains';
import { FACE_ABI, FACE_ADDRESS } from './faceArtifact.js';

const transport = fallback([
  http('https://base.publicnode.com', { timeout: 20_000, retryCount: 1 }),
  http('https://base.llamarpc.com', { timeout: 20_000, retryCount: 1 }),
  http('https://mainnet.base.org', { timeout: 20_000, retryCount: 1 }),
]);

export const FACE_EXPLORER = `https://basescan.org/nft/${FACE_ADDRESS}`;

export function faceClient() {
  return createPublicClient({ chain: base, transport });
}

export function localTokenPng(id) {
  return id ? `/nft/${id}.png?v=3` : null;
}

function metaImage(meta) {
  const candidates = [meta?.image_data, meta?.image];
  for (const value of candidates) {
    if (typeof value === 'string' && value.startsWith('data:image')) return value;
  }
  for (const value of candidates) {
    if (typeof value === 'string' && value) return value;
  }
  return null;
}

function jsonImage(raw) {
  if (!raw) return null;
  for (const text of [raw, (() => { try { return decodeURIComponent(raw); } catch { return null; } })()]) {
    if (!text) continue;
    try {
      return metaImage(JSON.parse(text));
    } catch {
      /* not json */
    }
  }
  return null;
}

function decodeDataJson(uri) {
  const comma = uri.indexOf(',');
  const payload = comma >= 0 ? uri.slice(comma + 1) : '';
  const header = comma >= 0 ? uri.slice(0, comma) : '';
  if (/;base64/i.test(header)) {
    try {
      return atob(payload);
    } catch {
      return null;
    }
  }
  try {
    return decodeURIComponent(payload);
  } catch {
    return payload;
  }
}

function traitsFromMeta(meta) {
  const traits = {};
  for (const row of meta?.attributes || []) {
    if (row?.trait_type) traits[row.trait_type] = row.value;
  }
  return Object.keys(traits).length ? traits : null;
}

export async function readTokenMeta(id) {
  if (!id) return { image: null, traits: null };
  const publicClient = faceClient();
  try {
    const uri = await publicClient.readContract({
      address: FACE_ADDRESS,
      abi: FACE_ABI,
      functionName: 'tokenURI',
      args: [BigInt(id)],
    });
    if (typeof uri === 'string' && uri.startsWith('data:application/json')) {
      const raw = decodeDataJson(uri);
      let meta = null;
      try {
        meta = raw ? JSON.parse(raw) : null;
      } catch {
        meta = null;
      }
      return { image: metaImage(meta) || localTokenPng(id), traits: traitsFromMeta(meta) };
    }
  } catch {
    /* tokenURI revert */
  }
  return { image: localTokenPng(id), traits: null };
}

export async function readTokenImage(id) {
  if (!id) return null;
  const local = localTokenPng(id);
  const publicClient = faceClient();
  try {
    const data = await publicClient.readContract({
      address: FACE_ADDRESS,
      abi: FACE_ABI,
      functionName: 'imageData',
      args: [BigInt(id)],
    });
    if (typeof data === 'string' && data.startsWith('data:image')) return data;
  } catch {
    /* v2 without imageData, or RPC drop */
  }
  try {
    const uri = await publicClient.readContract({
      address: FACE_ADDRESS,
      abi: FACE_ABI,
      functionName: 'tokenURI',
      args: [BigInt(id)],
    });
    if (typeof uri !== 'string' || !uri) return local;
    if (uri.startsWith('data:image')) return uri;
    if (uri.startsWith('data:application/json')) {
      return jsonImage(decodeDataJson(uri)) || local;
    }
    if (uri.startsWith('http')) {
      try {
        const res = await fetch(uri);
        if (res.ok) {
          const type = res.headers.get('content-type') || '';
          if (type.includes('json') || uri.includes('.json')) {
            const image = jsonImage(await res.text());
            if (image) return image;
          }
          if (type.startsWith('image/')) return uri;
        }
      } catch {
        /* offline / blocked remote metadata */
      }
      return local;
    }
  } catch {
    /* tokenURI revert */
  }
  return local;
}

export async function readFaceId(address) {
  if (!address) return null;
  const publicClient = faceClient();
  const code = await publicClient.getCode({ address: FACE_ADDRESS });
  if (!code || code === '0x') return null;
  const id = await publicClient.readContract({
    address: FACE_ADDRESS,
    abi: FACE_ABI,
    functionName: 'faceOf',
    args: [address],
  });
  return id === 0n ? null : String(id);
}

export async function readMemberCount() {
  const publicClient = faceClient();
  const code = await publicClient.getCode({ address: FACE_ADDRESS });
  if (!code || code === '0x') return 0;
  const nextId = await publicClient.readContract({
    address: FACE_ADDRESS,
    abi: FACE_ABI,
    functionName: 'nextId',
  });
  const n = Number(nextId);
  return n > 1 ? n - 1 : 0;
}
