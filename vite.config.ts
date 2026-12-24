import http from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { attachPartyMultiplayer } from './server/roomEngine.ts';

const useHttps = process.env.VITE_HTTPS === 'true';

function biblePartyMultiplayerPlugin(): Plugin {
  return {
    name: 'bible-party-multiplayer-ws',
    configureServer(server) {
      if (!server.httpServer) return;
      const { handleApi } = attachPartyMultiplayer(server.httpServer as http.Server);
      server.middlewares.use((req, res, next) => {
        if (handleApi(req, res)) return;
        next();
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: useHttps
    ? [react(), basicSsl(), biblePartyMultiplayerPlugin()]
    : [react(), biblePartyMultiplayerPlugin()],
  server: {
    port: 5174,
    host: true,
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          peerjs: ['peerjs'],
        },
      },
    },
  },
});
