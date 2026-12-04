# SPORTFM TV for Linux

Original SPORTFM TV interface in an isolated Linux desktop host, designed for Steam Deck, Steam Machine and other Linux handheld gaming consoles.

![Original SPORTFM TV home on Linux](docs/screenshots/sportfm-home.webp)

## Current checkpoint

The original television interface loads current catalogue data on Linux. A user confirmed playback of free content without signing in. Account pairing, subscription content, resolution and codec have not been verified. This is an early research prototype, not a published stable release.

The host provides controller-to-remote input, a scaled 1920 × 1080 television viewport, normal window resizing, and F11 fullscreen. Each app has its own persistent profile. Remote content runs with Chromium sandboxing, context isolation and no Node integration. The host does not emulate TV DRM or change service entitlements.

## Local development

```sh
npm test
npm run configure -- /absolute/path/to/privately-retained/readable-app-assets
npm run check
TV_ELECTRON_PATH=/absolute/path/to/verified/electron npm start
```

`scripts/runtime.json` pins the existing Linux x86-64 content runtime and FFmpeg checksums. The local prototype uses the administrator-installed Chrome sandbox helper. A portable sandbox/runtime launcher is still required before packaging.

The development entry manifest is `build/runtime-entry.json`. It points to privately retained original application assets and pins their bytes and SHA-256 digests. These assets, provider packages and account state are excluded from source control. The repository alone does not include a distributable provider frontend.

## Verification

- Original TV home rendered at logical 1920 × 1080, with 459 DOM elements and 64 buttons in the initial observation.
- Original package HTML, JS and CSS were read through the paired TV's normal application-resource interface. No key material or account state was exported.
- Asset-tampering and viewport checks pass.
- Free playback: user-confirmed. Controller hardware, sign-in, protected playback and Steam Deck packaging: pending.

See [research checkpoint](docs/RESEARCH.md) for reproducible artifact identities and analysis limits.

## Credits

SPORTFM TV and its interface remain the property of their respective owners. The Linux host uses Electron for Content Security and existing MIT-licensed SteamDeckConsoleAPPS controller/runtime components. This project is independent and is not an official SPORTFM application.
