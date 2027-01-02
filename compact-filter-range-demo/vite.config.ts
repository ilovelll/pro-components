import { join } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: {
      '@ant-design/pro-components': join(__dirname, '../src'),
    },
  },
});
