/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // unit tests run in a simulated browser: the components read localStorage and the DOM
  test: { environment: 'jsdom' },
});
