import basicSsl from '@vitejs/plugin-basic-ssl';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import svgrPlugin from 'vite-plugin-svgr';
import tsconfigPaths from 'vite-tsconfig-paths';

const port = Number(process.env.PORT) || 3000;
const proxyHost = `https://localhost:${port}`;

export default defineConfig({
  server: {
    port,
    strictPort: true,
    https: true,
    host: true,
    proxy: {
      proxyHost
    },
    hmr: {
      overlay: false
    },
    watch: {
      usePolling: false,
      useFsEvents: false
    }
  },
  plugins: [
    react(),
    basicSsl(),
    tsconfigPaths(),
    svgrPlugin(),
// nodePolyfills temporarily disabled — causes @noble/hashes resolution errors
    // nodePolyfills({ globals: { Buffer: true, global: true, process: true } })
  ],
  optimizeDeps: {
    exclude: [
      '@multiversx/sdk-passkey-provider',
      '@multiversx/sdk-metamask-provider',
      '@noble/hashes',
      '@noble/ed25519',
      '@noble/curves'
    ]
  },
  build: {
    outDir: 'build',
    rollupOptions: {
      external: (id) => id.includes('@ledgerhq')
    }
  },
  preview: {
    port: 3002,
    https: true,
    host: 'localhost',
    strictPort: true
  }
});
