import { decodeEventLog, encodeFunctionData, recoverMessageAddress, toHex } from 'viem';
import { isFounder } from './dao.js';
import { FACE_ABI, FACE_ADDRESS, FACE_BYTECODE, FACE_FACTORY, FACE_SALT } from './faceArtifact.js';
import { faceClient } from './faceChain.js';
import { lookHash, mintMessage } from './faceMintMessage.js';
import { dropMintRequest, queueMint } from './mintQueue.js';
import { packTraits } from './facePack.js';
import { switchToBase, walletProvider } from './wallet.js';

const BASE_HEX = '0x2105';
const DROP_TO = '0x98c0Bb4dc2BaE6D33267910c5F1bD3EbA06a84db';

function explain(error) {
  const message = error?.shortMessage || error?.message || String(error);
  if (/already exists/i.test(message)) return 'this face already exists';
  if (/already minted/i.test(message)) return 'this wallet already has a face';
  if (/insufficient funds|INSUFFICIENT/i.test(message)) {
    return 'Need a little Base ETH on the master wallet';
  }
  if (/eth_sendTransaction|does not exist|not available/i.test(message)) {
    return 'This wallet session cannot send a Base transaction. Open MetaMask, confirm Base, then try again.';
  }
  if (/torus|trouble connecting/i.test(message)) {
    return 'Wallet could not reach Base. Enable Base in the Embedded Wallets dashboard, then try again.';
  }
  return message;
}

function providerOf(web3Auth) {
  return walletProvider(web3Auth);
}

async function waitCallsHash(provider, id) {
  for (let i = 0; i < 60; i += 1) {
    const status = await provider.request({
      method: 'wallet_getCallsStatus',
      params: [id],
    });
    const hash = status?.receipts?.[0]?.transactionHash;
    const code = status?.status;
    if (hash) return hash;
    if (code === 200 || code === 'CONFIRMED') {
      if (hash) return hash;
    }
    if (code === 400 || code === 500 || code === 'REVERTED' || code === 'FAILED') {
      throw new Error('mint failed');
    }
    await new Promise((resolve) => window.setTimeout(resolve, 1500));
  }
  throw new Error('mint timed out');
}

async function sendOnchain({ web3Auth, walletClient, address, to, data }) {
  const provider = providerOf(web3Auth);
  if (provider?.request) {
    await switchToBase(provider);
    try {
      return await provider.request({
        method: 'eth_sendTransaction',
        params: [{ from: address, to, data }],
      });
    } catch (error) {
      const message = error?.shortMessage || error?.message || String(error);
      if (!/eth_sendTransaction|does not exist|not available/i.test(message)) throw error;
      const sent = await provider.request({
        method: 'wallet_sendCalls',
        params: [
          {
            version: '2.0.0',
            from: address,
            chainId: BASE_HEX,
            atomicRequired: false,
            calls: [{ to, data }],
          },
        ],
      });
      const id = typeof sent === 'string' ? sent : sent?.id;
      if (!id) throw new Error(message);
      return waitCallsHash(provider, id);
    }
  }
  if (!walletClient) throw new Error('No wallet');
  return walletClient.sendTransaction({
    account: address,
    chain: walletClient.chain,
    to,
    data,
  });
}

async function ensureDeployed({ web3Auth, walletClient, address, publicClient }) {
  const code = await publicClient.getCode({ address: FACE_ADDRESS });
  if (code && code !== '0x') return;
  const deployHash = await sendOnchain({
    web3Auth,
    walletClient,
    address,
    to: FACE_FACTORY,
    data: FACE_SALT + FACE_BYTECODE.slice(2),
  });
  const deployed = await publicClient.waitForTransactionReceipt({ hash: deployHash });
  if (deployed.status !== 'success') throw new Error('deploy failed');
}

async function waitMint(publicClient, hash) {
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== 'success') throw new Error('mint failed');
  let tokenId = null;
  for (const log of receipt.logs) {
    try {
      const parsed = decodeEventLog({
        abi: FACE_ABI,
        data: log.data,
        topics: log.topics,
      });
      if (parsed.eventName === 'Transfer') {
        tokenId = String(parsed.args.tokenId);
        break;
      }
    } catch {
      /* other logs */
    }
  }
  return { tokenId, tx: hash, contract: FACE_ADDRESS };
}

export async function requestFace({ web3Auth, address, traits, image }) {
  if (!address) throw new Error('No wallet');
  const provider = providerOf(web3Auth);
  if (!provider?.request) throw new Error('No wallet');
  const { on, color } = packTraits(traits);
  const look = lookHash(on, color);
  const signature = await provider.request({
    method: 'personal_sign',
    params: [toHex(mintMessage({ address, look })), address],
  });
  queueMint({ address, on, color, image, look, signature, traits });
  return { queued: true };
}

export async function mintFace({ web3Auth, walletClient, address, traits, image }) {
  if (!address) throw new Error('No wallet');
  if (!isFounder(address)) return requestFace({ web3Auth, address, traits, image });
  if (!walletClient && !providerOf(web3Auth)) throw new Error('No wallet');

  try {
    const publicClient = faceClient();
    const { on, color } = packTraits(traits);
    const look = lookHash(on, color);
    try {
      if (web3Auth?.switchChain) await web3Auth.switchChain({ chainId: BASE_HEX });
    } catch {
      /* already on Base */
    }
    await ensureDeployed({ web3Auth, walletClient, address, publicClient });
    const taken = await publicClient.readContract({
      address: FACE_ADDRESS,
      abi: FACE_ABI,
      functionName: 'idByHash',
      args: [look],
    });
    if (taken !== 0n) throw new Error('this face already exists');
    const owned = await publicClient.readContract({
      address: FACE_ADDRESS,
      abi: FACE_ABI,
      functionName: 'faceOf',
      args: [address],
    });
    if (owned !== 0n) throw new Error('this wallet already has a face');
    const hash = await sendOnchain({
      web3Auth,
      walletClient,
      address,
      to: FACE_ADDRESS,
      data: encodeFunctionData({
        abi: FACE_ABI,
        functionName: 'mintFor',
        args: [address, on, color, image],
      }),
    });
    return waitMint(publicClient, hash);
  } catch (error) {
    throw new Error(explain(error));
  }
}

export async function executeMintFor({ web3Auth, walletClient, founder, request }) {
  if (!isFounder(founder)) throw new Error('master');
  if (!walletClient && !providerOf(web3Auth)) throw new Error('No wallet');
  const to = request?.address;
  if (!to) throw new Error('mint');

  try {
    const look = lookHash(request.on, request.color);
    const recovered = await recoverMessageAddress({
      message: mintMessage({ address: to, look }),
      signature: request.signature,
    });
    if (recovered.toLowerCase() !== to.toLowerCase()) throw new Error('signature');

    const publicClient = faceClient();
    try {
      if (web3Auth?.switchChain) await web3Auth.switchChain({ chainId: BASE_HEX });
    } catch {
      /* already on Base */
    }
    await ensureDeployed({ web3Auth, walletClient, address: founder, publicClient });
    const hash = await sendOnchain({
      web3Auth,
      walletClient,
      address: founder,
      to: FACE_ADDRESS,
      data: encodeFunctionData({
        abi: FACE_ABI,
        functionName: 'mintFor',
        args: [to, request.on, request.color, request.image],
      }),
    });
    const minted = await waitMint(publicClient, hash);
    dropMintRequest(to);
    return minted;
  } catch (error) {
    throw new Error(explain(error));
  }
}

export async function dropFace({ web3Auth, walletClient, address, tokenId }) {
  if (!address) throw new Error('No wallet');
  if (!walletClient && !providerOf(web3Auth)) throw new Error('No wallet');
  if (!tokenId) throw new Error('No face');

  try {
    const publicClient = faceClient();
    try {
      if (web3Auth?.switchChain) await web3Auth.switchChain({ chainId: BASE_HEX });
    } catch {
      /* already on Base */
    }
    const hash = await sendOnchain({
      web3Auth,
      walletClient,
      address,
      to: FACE_ADDRESS,
      data: encodeFunctionData({
        abi: FACE_ABI,
        functionName: 'transferFrom',
        args: [address, DROP_TO, BigInt(tokenId)],
      }),
    });
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== 'success') throw new Error('drop failed');
    return { tx: hash };
  } catch (error) {
    throw new Error(explain(error));
  }
}
