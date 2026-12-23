import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// El build sale como un único HTML que se abre con doble clic.
export default defineConfig({
  plugins: [viteSingleFile()],
  build: { target: 'es2022', assetsInlineLimit: 100000000, chunkSizeWarningLimit: 5000 },
  server: { hmr: false },
});
