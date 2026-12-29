import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // This matches the existing GitHub repository: /app-ask-out/.
  // For a username.github.io repository or a custom domain, use '/'.
  base: '/app-ask-out/',
});
