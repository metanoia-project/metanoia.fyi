import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';

const root = path.dirname(fileURLToPath(import.meta.url));

function nftPublicPlugin() {
  return {
    name: 'nft-public',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = req.url?.split('?')[0] || '';
        const nft = pathname.match(/^\/nft\/([^/]+\.png)$/);
        const avatar = pathname.match(/^\/assets\/avatar\/([^/]+\.png)$/);
        const match = nft || avatar;
        if (!match) return next();
        const file = nft
          ? path.join(root, 'public', 'nft', nft[1])
          : path.join(root, 'public', 'assets', 'avatar', avatar[1]);
        if (!fs.existsSync(file)) return next();
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'no-store');
        fs.createReadStream(file).pipe(res);
      });
    },
  };
}

export default defineConfig({
  plugins: [nftPublicPlugin(), react()],
  resolve: {
    alias: {
      '@metamask/mobile-wallet-protocol-core': path.resolve(
        root,
        'src/shims/metamask-mobile-wallet-protocol-core.js',
      ),
    },
  },
  optimizeDeps: {
    include: ['eciesjs', '@metamask/multichain-ui/loader'],
  },
  server: {
    port: 5505,
    host: '127.0.0.1',
    proxy: {
      '/warehouse': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/warehouse/, '') || '/',
      },
      '/hardhat': {
        target: 'http://127.0.0.1:8545',
        changeOrigin: true,
        rewrite: () => '/',
      },
    },
  },
});
