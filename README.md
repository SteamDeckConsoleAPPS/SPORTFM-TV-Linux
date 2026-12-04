# SPORTFM TV for Linux

Original SPORTFM TV interface in an isolated Linux desktop host, designed for Steam Deck, Steam Machine and other Linux handheld gaming consoles.

![Original SPORTFM TV home on Linux](docs/screenshots/sportfm-home.webp)

## Current checkpoint

The original television interface loads current catalogue data on Linux. A user confirmed playback of free content without signing in. Account pairing, subscription content, resolution and codec have not been verified. This is an early preview, not a stable release. The original interface and free playback were user-confirmed on Linux; the newly packaged AppImage still needs a Steam Deck test.

The host provides controller-to-remote input, a scaled 1920 × 1080 television viewport, normal window resizing, and F11 fullscreen. Each app has its own persistent profile. Remote content runs with Chromium sandboxing, context isolation and no Node integration. The host does not emulate TV DRM or change service entitlements.

## AppImage preview

Download [SPORTFM TV 0.1.0-preview.1 for Linux x86-64](https://github.com/SteamDeckConsoleAPPS/SPORTFM-TV-Linux/releases/download/v0.1.0-preview.1/SPORTFM-TV-Linux-0.1.0-preview.1-x86_64.AppImage), make it executable, and launch it normally. [Release notes and verification files](https://github.com/SteamDeckConsoleAPPS/SPORTFM-TV-Linux/releases/tag/v0.1.0-preview.1) accompany the download.

AppImage SHA-256: `08aa347b05ed32273faee7586f66ca6248943fe5b8a2b655a545b52a079432a7`. In Steam, add it as a non-Steam application and leave Proton/Wine compatibility disabled. Steam Gaming Mode enables fullscreen automatically; F11 toggles fullscreen on the desktop.

If FUSE is unavailable:

```sh
APPIMAGE_EXTRACT_AND_RUN=1 ./SPORTFM-TV-Linux-0.1.0-preview.1-x86_64.AppImage
```

The runtime and TV frontend are included. No importing or copying a television/browser profile is required. First launch may prepare the official playback component and restart once. Normal account sign-in remains necessary for account features. This AppImage still requires a physical Steam Deck test; free playback confirmation relates to the original Linux host checkpoint.

## Build and validate

```sh
npm run prepare:provider
npm test
npm run test:packaging
python3 -m unittest discover -s packaging/test -p '*_test.py'
npm run build:appimage
```

The fixed non-personal provider archive in vendor/sportfm-tv is checked file by file, safely extracted and staged separately from user data. The build downloads only pinned runtime/tools with SHA-256 verification. Run the AppImage with --check for a headless, FUSE-free integrity test. This path does not create a profile or use the network.

The host needs ordinary GTK/NSS/GBM/audio libraries and Chromium-compatible user namespaces. A sandbox failure is reported rather than silently disabling sandboxing. The older administrator sandbox helper is used only by the optional local development runner; the portable launcher does not depend on it.

## Verification

- Original TV home rendered at logical 1920 × 1080, with 459 DOM elements and 64 buttons in the initial observation.
- Original package HTML, JS and CSS were read through the paired TV's normal application-resource interface. No key material or account state was exported.
- Asset-tampering and viewport checks pass.
- Free playback: user-confirmed. Controller hardware, sign-in, protected playback and physical Steam Deck playback: pending. Packaging headless/extraction checks are available separately.

See [research checkpoint](docs/RESEARCH.md) for reproducible artifact identities and analysis limits.

## Credits

SPORTFM TV and its interface remain the property of their respective owners. The Linux host uses Electron for Content Security and existing MIT-licensed SteamDeckConsoleAPPS controller/runtime components. This project is independent and is not an official SPORTFM application.


## Third-party frontend and notices

The Linux host is our independently written MIT-licensed code. The bundled original SPORTFM TV interface and branding retain their original ownership and notices and are not relicensed as our MIT code. The fixed generic frontend contains no user data or provider partner credential. Full core-js MIT, Shaka/Closure Apache-2.0, Sofia Sans OFL and runtime notices accompany the package. See [packaging notice](packaging/NOTICE.md) and [provider notice](vendor/sportfm-tv/NOTICE.md).
