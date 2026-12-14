import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const rootDir = fileURLToPath(new URL('..', import.meta.url));
  const env = loadEnv(mode, rootDir, '');
  const apiProxyTarget =
    env.BACKEND_HOST && env.BACKEND_PORT
      ? `http://${env.BACKEND_HOST}:${env.BACKEND_PORT}`
      : undefined;

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      allowedHosts: true,
      proxy: apiProxyTarget
        ? {
            '/api': {
              target: apiProxyTarget,
              changeOrigin: true,
            },
          }
        : undefined,
    },
  };
});
