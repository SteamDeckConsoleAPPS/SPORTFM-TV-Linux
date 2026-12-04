# SPORTFM TV for Linux

The original SPORTFM TV interface in a native Linux desktop host for **Steam Deck, Steam Machine and other Linux handheld gaming consoles**.

[Download AppImage — x86-64](https://github.com/SteamDeckConsoleAPPS/SPORTFM-TV-Linux/releases/download/v0.1.0-preview.1/SPORTFM-TV-Linux-0.1.0-preview.1-x86_64.AppImage) · [Release notes and checksums](https://github.com/SteamDeckConsoleAPPS/SPORTFM-TV-Linux/releases/tag/v0.1.0-preview.1) · [Ελληνικά](#ελληνικά)

![Original SPORTFM TV home running on Linux](docs/screenshots/sportfm-home.webp)

## What works today

The original TV home loads the provider's current catalogue. **Free-content video playback was confirmed by a user on Linux**, without signing in. The host supplies controller-to-remote input, a scaled 1920 × 1080 logical TV viewport, window resizing and F11 fullscreen.

**0.1.0-preview.1 is an experimental preview.** The AppImage bundles the frontend and Linux runtime: no manual import, television files or existing browser profile are required. Account pairing, subscription/protected content, measured video resolution/codec, physical Steam Deck controls and long-session stability remain unverified. The logical UI size is not a claim about video resolution.

## Install on Steam Deck or a Linux desktop

1. Download the AppImage above and mark it executable in its file properties.
2. Launch it in Desktop Mode. For Gaming Mode, add the AppImage as a non-Steam application.
3. **Leave Proton/Wine compatibility disabled:** this is a native Linux x86-64 application.

Steam Gaming Mode opens fullscreen automatically. On the desktop, press **F11** to enter or leave fullscreen. The controller bridge maps the D-pad/left stick to arrow keys, **A** to Enter and **B** to Escape. These mappings are implemented; testing on physical Steam Deck hardware is still needed.

If FUSE is unavailable, launch from the directory containing the file:

```sh
chmod +x SPORTFM-TV-Linux-0.1.0-preview.1-x86_64.AppImage
APPIMAGE_EXTRACT_AND_RUN=1 ./SPORTFM-TV-Linux-0.1.0-preview.1-x86_64.AppImage
```

Internet access is needed for the provider's catalogue and streams. First graphical launch may prepare the official playback component and restart once. Sign in normally for account features. No account session, cookies, passwords, user tokens or television provisioning are imported or included.

## Verify the download

Published AppImage SHA-256:

```text
08aa347b05ed32273faee7586f66ca6248943fe5b8a2b655a545b52a079432a7
```

The release includes `SHA256SUMS`, build information and the AppImage-runtime source archive. A headless integrity check works without a display or network and does not create an account profile:

```sh
APPIMAGE_EXTRACT_AND_RUN=1 ./SPORTFM-TV-Linux-0.1.0-preview.1-x86_64.AppImage --check
```

The published CI build passed **21 automated tests**, extraction and file-hash checks, desktop/AppStream validation and the actual packaged `--check`. This does not replace playback testing on the receiving device. Source used for the release: [`337d5d2`](https://github.com/SteamDeckConsoleAPPS/SPORTFM-TV-Linux/commit/337d5d205bbd6eeb21a2b2c5974c27c9581047e9).

The preview requires Linux x86-64, ordinary GTK/NSS/GBM/audio libraries and Chromium-compatible user namespaces. Chromium sandboxing, context isolation and disabled Node integration remain in place. A sandbox problem is reported rather than silently bypassed. The host does not emulate TV DRM or change service entitlements.

## Build from source

```sh
npm run prepare:provider
npm test
npm run test:packaging
python3 -m unittest discover -s packaging/test -p '*_test.py'
npm run build:appimage
```

The generic static frontend archive is checksum pinned, safely extracted and checked file by file. Runtime and build-tool downloads are also pinned by SHA-256. Build output is placed in `dist/`; the optional local development runner is separate from the portable launcher. See [research checkpoint](docs/RESEARCH.md) for artifact identities and observation limits.

## Ελληνικά

Το SPORTFM TV for Linux μεταφέρει την **αυθεντική τηλεοπτική διεπαφή** σε εφαρμογή για Steam Deck, Steam Machine και άλλες φορητές κονσόλες Linux. Δεν είναι ανασχεδιασμένος κατάλογος ή απλό στιγμιότυπο: η αρχική φορτώνει τα τρέχοντα δεδομένα της υπηρεσίας. Η αναπαραγωγή δωρεάν περιεχομένου επιβεβαιώθηκε από χρήστη στο Linux.

### Εγκατάσταση

Κατέβασε το [AppImage 0.1.0-preview.1](https://github.com/SteamDeckConsoleAPPS/SPORTFM-TV-Linux/releases/download/v0.1.0-preview.1/SPORTFM-TV-Linux-0.1.0-preview.1-x86_64.AppImage), ενεργοποίησε την άδεια εκτέλεσης και άνοιξέ το. Για το Gaming Mode πρόσθεσέ το στη βιβλιοθήκη ως παιχνίδι εκτός Steam, **χωρίς ενεργοποιημένο Proton**. Το runtime και τα σταθερά αρχεία της TV εφαρμογής περιλαμβάνονται ήδη· δεν χρειάζεται εισαγωγή αρχείων από τηλεόραση ή αντιγραφή προφίλ.

Στο Gaming Mode ενεργοποιείται πλήρης οθόνη. Στην επιφάνεια εργασίας χρησιμοποιείται το **F11**. Το D-pad ή ο αριστερός μοχλός αντιστοιχεί στα βελάκια, το **A** στο Enter και το **B** στο Escape. Αν λείπει το FUSE, χρησιμοποίησε την εντολή `APPIMAGE_EXTRACT_AND_RUN=1` του παραδείγματος παραπάνω.

### Τι έχει ελεγχθεί

Η δημοσιευμένη έκδοση πέρασε 21 αυτοματοποιημένους ελέγχους και έλεγχο του πραγματικού εξαγόμενου πακέτου. **Η νέα έκδοση AppImage δεν έχει ακόμη δοκιμαστεί σε φυσικό Steam Deck.** Παραμένουν προς επιβεβαίωση η σύζευξη λογαριασμού, το συνδρομητικό/προστατευμένο περιεχόμενο, η πραγματική ανάλυση βίντεο και η σταθερότητα μεγάλης διάρκειας. Η ένδειξη 1920 × 1080 αφορά τη λογική διάσταση του UI.

Η πρώτη εκκίνηση μπορεί να προετοιμάσει το επίσημο στοιχείο αναπαραγωγής και να κάνει μία επανεκκίνηση της εφαρμογής. Χρησιμοποιείται δικό της προφίλ, χωρίς εισαγωγή προσωπικών δεδομένων ή διαπιστευτηρίων άλλης συσκευής. Για λειτουργίες λογαριασμού συνδέεσαι κανονικά μέσα στην εφαρμογή.

## Credits and license boundaries

The independently written Linux host is MIT licensed. The original SPORTFM TV frontend and branding retain their original ownership and notices and are **not relicensed as our MIT code**. This is an independent compatibility project, not an official SPORTFM application.

Electron for Content Security, Electron/Chromium, core-js, Shaka/Closure and Sofia Sans retain their respective licenses. Full MIT, Apache-2.0, OFL and runtime notices accompany the package. See [packaging notice](packaging/NOTICE.md) and [provider notice](vendor/sportfm-tv/NOTICE.md).
