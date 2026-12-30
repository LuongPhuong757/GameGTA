#!/bin/sh
# Grades one picture: tools/film/g.sh IN.exr OUT.jpg '{"look":"numbers"}' [frame]
exec /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P "$(dirname "$0")/grade.py" -- "$@" 2>&1 | grep -v "^Blender\|^$"
