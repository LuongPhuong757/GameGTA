#!/bin/sh
# Blender, headless, through a slot: tools/film/n.sh script.py [arguments]
s=$1; shift
exec "$(dirname "$0")/../../../n24.sh" /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P "$s" -- "$@"
