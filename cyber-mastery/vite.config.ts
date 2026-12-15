import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  worker: { format: 'es' },
  server: {
    port: 5173,
    // En desarrollo, el tutor IA se atiende desde el servidor Node (npm start en otra terminal).
    proxy: { '/api': 'http://127.0.0.1:8787' },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
} as any);
