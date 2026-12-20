import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Web3AuthProvider } from '@web3auth/modal/react';
import { WagmiProvider } from '@web3auth/modal/react/wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { defineCustomElements } from '@metamask/multichain-ui/loader';
import web3AuthContextConfig from './web3authContext.js';
import App from './App.jsx';
import './index.css';

defineCustomElements(window);

const queryClient = new QueryClient();

createRoot(document.getElementById('root')).render(
  <Web3AuthProvider config={web3AuthContextConfig}>
    <QueryClientProvider client={queryClient}>
      <WagmiProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </WagmiProvider>
    </QueryClientProvider>
  </Web3AuthProvider>,
);

// Let the loading screen (public/boot-loader.js) finish its trick and fade
// once the page has loaded.
function bootDone() {
  window.__bootDone?.();
}
if (document.readyState === 'complete') setTimeout(bootDone, 0);
else window.addEventListener('load', bootDone, { once: true });
