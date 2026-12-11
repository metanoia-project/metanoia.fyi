const BASE_HEX = '0x2105';

export function walletProvider(web3Auth) {
  return (
    web3Auth?.connection?.ethereumProvider ||
    web3Auth?.provider ||
    (typeof window !== 'undefined' ? window.ethereum : null) ||
    null
  );
}

export async function switchToBase(provider) {
  if (!provider?.request) throw new Error('No wallet');
  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: BASE_HEX }],
    });
  } catch (error) {
    if (error?.code !== 4902) throw error;
    await provider.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: BASE_HEX,
          chainName: 'Base',
          nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
          rpcUrls: ['https://mainnet.base.org'],
          blockExplorerUrls: ['https://basescan.org'],
        },
      ],
    });
  }
}
