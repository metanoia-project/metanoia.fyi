import { useWeb3AuthConnect } from '@web3auth/modal/react';
import { useAccount } from 'wagmi';

// Local demo mode (`npm run dev:demo`): every page opens without signing in,
// as a made-up member with founder rights. Never on in a production build.
export const DEMO = import.meta.env.DEV && import.meta.env.VITE_DEMO === '1';
export const DEMO_ADDRESS = '0x00000000000000000000000000000000000De000';

export function useSession() {
  const { isConnected } = useWeb3AuthConnect();
  const { address } = useAccount();
  if (DEMO) return { isConnected: true, address: DEMO_ADDRESS };
  return { isConnected, address };
}
