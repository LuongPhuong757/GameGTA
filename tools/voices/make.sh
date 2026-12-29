#!/bin/bash
# Makes the voices of all lines that are new or changed, checks them by speech
# to text, makes the bad ones again, and packs them into the game. Offline. May
# be stopped and begun again: what has been said is kept in out/voices.
#   bash tools/voices/make.sh
# VIENEU and LISTEN: the Pythons that have vieneu, and mlx_whisper (without the
# second the lines are checked by their length only). NODE: how node is run.
set -euo pipefail
cd "$(dirname "$0")/../.."
export HF_HUB_OFFLINE=1
VIENEU=${VIENEU:-$HOME/.local/venvs/vieneu/bin/python}
LISTEN=${LISTEN:-$HOME/.local/venvs/f5tts/bin/python}
NODE=${NODE:-node}
for round in 0 1 2 3; do
  $NODE tools/voices/make.mjs plan $round
  [ "$(cat out/voices/todo.json)" = "[]" ] && break
  nice -n 10 "$VIENEU" -I tools/voices/speak.py out/voices
  if [ -x "$LISTEN" ]; then nice -n 10 "$LISTEN" -I tools/voices/listen.py out/voices; else echo 'Nothing to listen with: only lengths are checked'; fi
done
$NODE tools/voices/make.mjs pack
