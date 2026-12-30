import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative base, so the built site works from any folder.
  base: './',
  // The commit being built, where the workflow gives one. Source links point at it.
  define: { __COMMIT__: JSON.stringify(process.env.GITHUB_SHA ?? '') },
  plugins: [react()],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
