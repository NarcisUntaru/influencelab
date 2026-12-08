import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dezvoltare, cererile /api sunt trimise catre backend-ul FastAPI.
const apiTarget = process.env.VITE_API_TARGET || 'http://localhost:8000';

export default defineConfig({
  plugins: [react()],
  // Cytoscape singur are ~400 kB; aplicatia ruleaza local, deci un singur bundle e acceptabil.
  build: { chunkSizeWarningLimit: 1000 },
  server: {
    port: 5173,
    proxy: { '/api': { target: apiTarget, changeOrigin: true } },
  },
});
