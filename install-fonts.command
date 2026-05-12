#!/bin/bash
# Double-click this file (or run in Terminal) to install the WOFF2 font files.
# It copies them from Claude's session outputs folder into your Assets folder.

set -e
SRC="/Users/yulifreed/Library/Application Support/Claude/local-agent-mode-sessions/3f65185d-e657-4d91-8c10-fcc1766a6f71/1a887d06-dc66-43a5-9e0c-55ffb79ee15c/local_7f5d4f12-0ed8-4f19-81a3-7793bd0c8580/outputs"
DEST="/Users/yulifreed/Documents/Scuro/Coder/BreathingFilmsSite2/Assets/Fonts"

cp "$SRC/CyGrotesk-GrandDark.woff2" "$DEST/MainTitle/CyGrotesk-GrandDark.woff2"
cp "$SRC/SpecialElite.woff2"        "$DEST/TitlePoeticOverlay/SpecialElite.woff2"

echo "✓ Fonts installed."
echo "✓ MainTitle/CyGrotesk-GrandDark.woff2"
echo "✓ TitlePoeticOverlay/SpecialElite.woff2"
