#!/bin/zsh
# The whole film as a moving draft, shot after shot; run it again after a stop, and only what is missing is done:
#   tools/film/film.sh OUT_DIR SHARE SAMPLES PLAYERS SHOT:COUNT...
# Each shot: rendered in parts of 48 (one slot each, so that others come in between), graded, put into a small film that is
# played through and counted; only then do its raw pictures go, and its `done` is written. `touch OUT_DIR/PAUSE` stops it within a picture or two.
here=${0:a:h}; out=${1:a}; share=$2; samples=$3; players=$4; shift 4; mkdir -p $out/jpg $out/part; say() { echo "$(date +%H:%M:%S) $*" | tee -a $out/parts.txt; }
REST=/tmp/chimcat-slots/PAUSE   # others measure: no drawing while it is there, unless it was forgotten (20 minutes)
halt() { while [ -n "$(find $REST -mmin -20 2>/dev/null)" ]; do [ -z "$resting" ] && say RESTING; resting=1; sleep 5; done; resting=; [ -f $out/PAUSE ] && { say PAUSED; exit 2; }; free=$(df -g $out | tail -1 | awk '{print $4}'); ((free < 9)) && { say "STOPPED: $free GB left"; exit 1; }; return 0; }
for q in $@; do s=${q%%:*}; n=${q##*:}; tag=$s; [[ $s = san || $s = tang ]] && tag=$s$players; raw=$out/raw/$tag; [ -f $out/part/$tag.done ] && continue; mkdir -p $raw
  count() { ls $raw | grep -c '\.exr$'; }
  for ((a = 0; a < n; a += 48)); do b=$((a+47 < n-1 ? a+47 : n-1)); bad=0
    while :; do halt; have=0; for ((f = a; f <= b; f++)); do [ -s $raw/$tag-$(printf %04d $f).exr ] && ((have++)); done; ((have == b-a+1)) && break
      ((bad == 3)) && { say "FAILED $tag $a-$b: $have"; exit 1; }
      from=$(date +%s); STOP=$out/PAUSE REST=$REST nice -n 15 $here/n.sh $here/render.py $s $a-$b $raw $share $samples $players 2>&1 | grep --line-buffered -E "BUILT|SHOT|Error|STOP" >> $out/times.txt; say "$tag $a-$b $(( $(date +%s)-from )) s with the waiting, $free GB free"
      tail -1 $out/times.txt | grep -q STOP || ((bad++)); done; done
  halt; (($(count) == n)) || { say "FAILED $tag: $(count) of $n"; exit 1; }
  nice -n 15 $here/n.sh $here/develop.py $raw $out/jpg 2>&1 | grep -E "DEVEL|Error" >> $out/times.txt
  for ((f = 0; f < n; f++)); do [ -s $out/jpg/$tag-$(printf %04d $f).jpg ] || { say "FAILED $tag: picture $f is not graded"; exit 1; }; done
  nice ffmpeg -v error -y -framerate 24 -i $out/jpg/$tag-%04d.jpg -frames:v $n -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset fast -crf 17 -movflags +faststart $out/part/$tag.mp4
  plays=$(ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames -of csv=p=0 $out/part/$tag.mp4); ((plays == n)) || { say "FAILED $tag: the film of it has $plays of $n"; exit 1; }
  rm -f $raw/$tag-[0-9][0-9][0-9][0-9].exr; date > $out/part/$tag.done; say "DONE $tag, $n pictures"
done; say "ALL DONE"
