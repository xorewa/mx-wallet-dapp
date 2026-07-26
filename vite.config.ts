import basicSsl from '@vitejs/plugin-basic-ssl';
import react from '@vitejs/plugin-react';
import path from 'path';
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
      useFsEvents: false,
      // Inotify watch limit (fs.inotify.max_user_watches) is exhausted on this box,
      // which crashes the dev server with ENOSPC. Disable file-watching so the
      // server runs for manual testing (no hot-reload-on-save; restart to pick up
      // changes). Re-enable after raising the inotify limit via sudo.
      ignored: ['**/*']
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
  resolve: {
    // Pin @noble/hashes (and @noble/curves) to the hoisted root copies. sdk-core
    // nests @noble/hashes@1.3.0 (which lacks the `./blake2` subpath export), while
    // the hoisted 1.8.0 re-exports `./blake2` from its index — so bundlers resolve
    // `blake2` against the wrong nested copy and fail. Aliasing to root fixes it.
    alias: {
      '@noble/hashes': path.resolve(__dirname, 'node_modules/@noble/hashes'),
      '@noble/curves': path.resolve(__dirname, 'node_modules/@noble/curves')
    }
  },
  build: {
    outDir: 'build'
  },
  preview: {
    port: 3002,
    https: true,
    host: 'localhost',
    strictPort: true
  }
});
