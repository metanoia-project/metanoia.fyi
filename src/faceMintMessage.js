import { encodeAbiParameters, keccak256 } from 'viem';

export function lookHash(on, color) {
  return keccak256(
    encodeAbiParameters([{ type: 'bool[9]' }, { type: 'bytes3[9]' }], [on, color]),
  );
}

export function mintMessage({ address, look }) {
  return `FACE mint\n${String(address).toLowerCase()}\n${look}`;
}
