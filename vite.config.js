import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      },
      '/storage': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('lucide-react')) return 'icons';
            if (id.includes('canvas-confetti')) return 'confetti';
            if (id.includes('react-router-dom') || id.includes('react-dom') || id.includes('react/')) return 'vendor';
          }
          const normalized = id.replace(/\\/g, '/');
          if (normalized.includes('/src/views/teacher/') || normalized.includes('/src/features/teacher/')) return 'portal-teacher';
          if (normalized.includes('/src/views/student/') || normalized.includes('/src/features/student/')) return 'portal-student';
          if (normalized.includes('/src/views/center/') || normalized.includes('/src/features/center/')) return 'portal-center';
          if (normalized.includes('/src/views/parent/') || normalized.includes('/src/features/parent/')) return 'portal-parent';
          if (normalized.includes('/src/views/admin/') || normalized.includes('/src/features/admin/')) return 'portal-admin';
        }
      }
    }
  }
});
