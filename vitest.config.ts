import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    // Test environment
    environment: 'jsdom',
    globals: true,
    
    // Setup files
    setupFiles: ['./test/setup.ts'],
    
    // Coverage configuration
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov', 'text-summary'],
      exclude: [
        'node_modules/',
        'dist/',
        'coverage/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/mockData',
        '**/test/**',
      ],
      lines: 80,
      functions: 80,
      branches: 75,
      statements: 80,
    },
    
    // Include/exclude patterns
    include: ['**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    exclude: ['node_modules', 'dist', '.idea', '.git', '.cache'],
    
    // Test reporters
    reporters: ['verbose', 'html'],
    
    // Timeout
    testTimeout: 10000,
    hookTimeout: 10000,
    
    // Globals
    globals: true,
    
    // Snapshot
    snapshotFormat: {
      printBasicPrototype: false,
    },
  },
  
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './client/src'),
      '@components': path.resolve(__dirname, './client/src/components'),
      '@hooks': path.resolve(__dirname, './client/src/hooks'),
      '@utils': path.resolve(__dirname, './client/src/utils'),
      '@services': path.resolve(__dirname, './client/src/services'),
      '@contexts': path.resolve(__dirname, './client/src/contexts'),
      '@pages': path.resolve(__dirname, './client/src/pages'),
    },
  },
});
