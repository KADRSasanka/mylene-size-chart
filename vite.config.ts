import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` outputs ONE self-contained dist/index.html (fonts + JS + CSS inlined),
// so it can be double-clicked, e-mailed, or hosted anywhere.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
});
