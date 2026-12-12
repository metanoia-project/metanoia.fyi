import {
  BUTTON_POSITION,
  CHAIN_NAMESPACES,
  CONNECTOR_INITIAL_AUTHENTICATION_MODE,
  WEB3AUTH_NETWORK,
  metaMaskConnector,
} from '@web3auth/modal';

const clientId = import.meta.env.VITE_WEB3AUTH_CLIENT_ID;

const web3AuthContextConfig = {
  web3AuthOptions: {
    clientId,
    web3AuthNetwork: WEB3AUTH_NETWORK.SAPPHIRE_DEVNET,
    defaultChainId: '0x2105',
    chains: [
      {
        chainNamespace: CHAIN_NAMESPACES.EIP155,
        chainId: '0x2105',
        rpcTarget: 'https://mainnet.base.org',
        displayName: 'Base',
        blockExplorerUrl: 'https://basescan.org',
        ticker: 'ETH',
        tickerName: 'ETH',
        decimals: 18,
      },
    ],
    initialAuthenticationMode: CONNECTOR_INITIAL_AUTHENTICATION_MODE.CONNECT_ONLY,
    connectors: [
      metaMaskConnector({
        dapp: {
          name: 'Μετάνοια',
          url: typeof window === 'undefined' ? 'https://metanoia.fyi' : window.location.origin,
        },
        ui: {
          preferExtension: false,
          showInstallModal: true,
          headless: false,
        },
      }),
    ],
    walletServicesConfig: {
      whiteLabel: {
        showWidgetButton: true,
        buttonPosition: BUTTON_POSITION.BOTTOM_LEFT,
      },
    },
  },
};

export default web3AuthContextConfig;
