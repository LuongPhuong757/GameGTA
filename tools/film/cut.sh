#!/bin/zsh
# Puts graded pictures and a sound (as MP3: a viewer here is silent with AAC) together: tools/film/cut.sh JPG_DIR SOUND.wav OUT.mp4 TAG:COUNT...   (a second of black at the end; den:84 is black for so many pictures)
set -e; src=${1:A}; sound=$2; out=$3; shift 3; [ -e $out ] && { echo "$out is there already"; exit 1; }
dir=$(mktemp -d); n=0
for q in $@; do for ((f = 0; f < ${q##*:}; f++)); do p=$src/${q%%:*}-$(printf %04d $f).jpg; [ ${q%%:*} = den ] && p=$src/den.jpg; [ -f $p ] || { echo "missing $p"; exit 1; }; ln -s $p $dir/$(printf %05d $n).jpg; ((n += 1)); done; done
nice ffmpeg -v error -framerate 24 -i $dir/%05d.jpg -i $sound -vf "tpad=stop_mode=add:stop_duration=1:color=black,scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -af "afade=t=out:st=$((n/24.0+.2)):d=0.8" -c:v libx264 -preset slow -crf 17 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a libmp3lame -b:a 192k -ar 48000 -t $((n/24.0+1)) -movflags +faststart $out
echo "$n pictures, $(ffprobe -v error -show_entries format=duration,size -of csv=p=0 $out)"
