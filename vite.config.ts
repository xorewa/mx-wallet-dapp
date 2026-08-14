import basicSsl from '@vitejs/plugin-basic-ssl';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import svgrPlugin from 'vite-plugin-svgr';
import tsconfigPaths from 'vite-tsconfig-paths';

// 3002 is permanently occupied by a local chain-simulator this machine runs
// (unrelated to this app); default off it so this doesn't have to be
// rediscovered/worked around per session.
const port = Number(process.env.PORT) || 3005;
const proxyHost = `https://localhost:${port}`;

export default defineConfig({
  server: {
    port,
    strictPort: true,
    https: true,
    host: true,
    proxy: {
      proxyHost,
      // Vite's dev server runs in Node, not the browser -- proxying here
      // (rather than pointing guardianServiceUrl straight at the service)
      // means the browser only ever talks to this already-https/-trusted
      // origin, and the plain-http hop to the real service happens
      // server-side where mixed-content rules don't apply. See
      // sharedNetworks.ts's ldevnet guardianServiceUrl.
      '/guardian-proxy': {
        target: 'http://localhost:3030',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/guardian-proxy/, '')
      }
    },
    hmr: {
      overlay: false
    }
  },
  plugins: [
    react(),
    basicSsl(),
    tsconfigPaths(),
    svgrPlugin(),
    nodePolyfills({
      globals: { Buffer: true, global: true, process: true }
    })
  ],
  build: {
    outDir: 'build'
  },
  preview: {
    port: 3005,
    https: true,
    host: 'localhost',
    strictPort: true
  }
});
