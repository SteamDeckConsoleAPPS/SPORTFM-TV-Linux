# SPORTFM TV research checkpoint — 4 December 2026

## Artifact identity

- LG app ID: `gr.sportfmtv.tv`.
- Original IPK: 1,408,244 bytes; SHA-256 `f7b719fd5a578fc9b00564092e019dc38d7e71c625317d8cab97872d28caaa61`.
- Package control and app manifest: **1.0.1**. Store/download metadata reported **1.0.0**; these identities are retained separately.
- Safe archive extraction: 31 regular files, 1,672,955 bytes; links and traversal rejected; no native ELF payload found.

## Analysis and observed behavior

The initial static pass encountered protected application resources and parsed zero JS files. Its parent REA Evidence is `ev_e016cf2e1cd529ff1221a5ef621659ea6ef74842b588dd82f97e16ac8dff3a6d`. That pass did not establish the authentication or player implementation.

The existing paired-TV application-resource reader subsequently returned four selected HTML/JS/CSS resources, totalling 919,121 bytes. It used the TV's normal application-resource interface, kept the device's key material and opaque logs on the TV, confirmed its process terminated, and removed its temporary workspace. No TV app was installed or launched.

Readable-source REA parent: `ev_248fd6a57f36882788834585094607896810ee2fe716b3d0031b32b79d426733`. One selected JS file parsed successfully; its 84,388 AST nodes were visited. Semantic retention reached a per-file bound and five inventoried relevant files were outside this selected pass, so graph coverage is partial. Static code shows a remote-control focus manager, QR pairing, an HTML5 player and Shaka DASH support. Static parsing does not prove these paths execute successfully.

The Linux prototype rendered the original current catalogue at a logical 1920 × 1080 viewport. The initial local observation counted 459 DOM elements and 64 buttons. Screenshot: `screenshots/sportfm-home.webp`.

The user then confirmed free-content video playback without signing in. This is user-confirmed playback, not a measured resolution/codec or a protected-content test. The active playback session was left undisturbed.

## Remaining work

Verify normal account pairing and entitled protected playback; measure video resolution/codec; exercise actual Steam Deck controls; verify the portable preview on physical Steam Deck. The public build input contains only a fixed generic static frontend; original IPKs, account profiles, television provisioning and raw research remain excluded from Git.
