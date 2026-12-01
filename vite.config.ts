import { defineConfig } from 'vitest/config';

// Vite-Konfiguration.
// base: './' sorgt dafür, dass alle Pfade relativ sind. So läuft die App
// sowohl lokal (http://localhost:5173/) als auch auf GitHub Pages
// unter https://<name>.github.io/werkstatt-scanner/ ohne Anpassung.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    // Größere Bibliotheken (jsPDF) in eigene Dateien auslagern
    chunkSizeWarningLimit: 900,
  },
  test: {
    // Unit-Tests laufen in Node; IndexedDB wird dort durch fake-indexeddb ersetzt.
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['tests/unit/setup.ts'],
  },
});
