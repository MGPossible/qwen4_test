import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relativer Basispfad, damit die Seite unter jedem GitHub-Pages-Unterpfad läuft.
export default defineConfig({
  plugins: [react()],
  base: './'
});