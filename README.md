# Mylene · Size Chart Studio

A Vite + TypeScript app for making branded size-chart images (PNG) for Facebook and Instagram.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

## Build

```bash
npm run build      # type-checks, then writes ONE self-contained dist/index.html
npm run preview    # test the production build locally
```

`dist/index.html` has the JS, CSS and fonts inlined, so you can double-click it, send it to a
colleague, or upload it to Netlify, Vercel, Cloudflare Pages or GitHub Pages as-is.

## Features

- Live preview on a canvas; the exported PNG is pixel-identical to what you see
- Editable table: rename sizes and measurements, add or remove rows and size columns, start from templates
- Glassmorphism table (blur, darkness, tint, corner radius) with a strong contrast default
- Replaceable background: file picker or drag and drop; opacity, zoom and focal-point controls
- Canvas presets: 4:5 portrait, 1:1 square, 9:16 story; 1× or 2× export
- Download PNG, copy image to clipboard, save and load a chart as `.json`
- Everything (including your background photo, downscaled) is remembered in the browser

## Structure

```
index.html        page markup
src/style.css     styling (light/dark aware)
src/types.ts      ChartState and shared types
src/state.ts      defaults, templates, validation, persisted Store
src/render.ts     all canvas drawing (background, glass, text)
src/bg.ts         image loading, downscaling, persistence
src/editor.ts     form + table editor bindings
src/main.ts       app wiring, export, drag and drop
```

## Why not Next.js?

This is a single-page tool with no server, routing or data fetching, so Vite is lighter and faster,
and the build can be a single HTML file. Next.js would add complexity without any benefit here.
