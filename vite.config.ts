import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { dispatchApiRequest } from './server/api-dispatcher.js';

/**
 * CodeFlow Vite API Plugin
 * 
 * Intercepts /api/ai/* endpoints in both Vite dev server and Vite preview server,
 * routing requests directly to the serverless function handlers with full environment context.
 */
function codeflowApiPlugin(): Plugin {
  return {
    name: 'codeflow-api-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        try {
          const handled = await dispatchApiRequest(req, res);
          if (!handled) {
            next();
          }
        } catch (err) {
          next(err);
        }
      });
    },
    configurePreview(server) {
      server.middlewares.use(async (req, res, next) => {
        try {
          const handled = await dispatchApiRequest(req, res);
          if (!handled) {
            next();
          }
        } catch (err) {
          next(err);
        }
      });
    }
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), codeflowApiPlugin()],
  server: {
    port: 5173
  },
  preview: {
    port: 4173
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'zustand'],
          'vendor-icons': ['lucide-react'],
          'vendor-babel': ['@babel/parser', '@babel/types']
        }
      }
    }
  }
});
