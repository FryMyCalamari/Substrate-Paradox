# Substrate Paradox

Interactive cellular automata and particle life simulation with customizable rules and patterns. Features both 2D and 3D visualization modes with WebGL acceleration.

## Features

- 🔬 **2D Mode**: Classic particle life simulation with customizable attraction/repulsion matrices
- 🌌 **3D Mode**: Volumetric Lenia organisms with GPU-accelerated rendering
- 🎨 **Real-time Controls**: Adjust parameters and see instant visual feedback
- ⚡ **WebGL Powered**: Hardware-accelerated graphics for smooth performance
- 🎮 **Interactive**: Mouse/touch controls for camera manipulation

## Technologies

- React 18
- TypeScript
- Three.js / React Three Fiber (3D rendering)
- Vite (build tool)
- Tailwind CSS (styling)
- Shadcn/ui (UI components)

## Development

### Prerequisites

- Node.js 18+
- npm or pnpm

### Installation

```bash
npm install --legacy-peer-deps
```

### Run Locally

```bash
npm run dev
```

Visits http://localhost:5000

### Build for Production

```bash
npm run build
```

Output will be in `dist/public/`

### Type Check

```bash
npm run check
```

## Deployment

### Netlify

This project is configured for Netlify deployment via `netlify.toml`.

**Automatic deployment:**
1. Push to GitHub
2. Connect repository to Netlify
3. Netlify will automatically detect the build settings from `netlify.toml`

**Manual deployment:**
```bash
npm run build
# Upload dist/public folder to Netlify
```

**Build settings:**
- Build command: `npm run build`
- Publish directory: `dist/public`

## Project Structure

```
├── client/
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── simulation/ # Simulation canvases
│   │   │   └── ui/         # UI components (shadcn)
│   │   ├── lib/            # Utilities and stores
│   │   ├── pages/          # Page components
│   │   ├── App.tsx         # Main app component
│   │   └── main.tsx        # Entry point
│   └── index.html
├── server/                  # Express server (dev only)
├── shared/                  # Shared types
└── dist/                    # Build output (gitignored)
```

## License

MIT

## Credits

Created as part of Glass-Box-Labs - Transparent AI Research & Development

Formerly known as "Cellular Automata"
