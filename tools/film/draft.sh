#!/bin/zsh
# A moving draft, in parts of at most 72 pictures, so that it can be stopped at any time and taken up again:
#   tools/film/draft.sh OUT_DIR SHARE SAMPLES PLAYERS SHOT:LAST...      (LAST: the number of its last picture)
# It stops by itself when the disk is nearly full.
here=${0:a:h}; out=$1; share=$2; samples=$3; players=$4; shift 4; mkdir -p $out
for q in $@; do s=${q%%:*}; last=${q##*:}
  for ((a = 0; a <= last; a += 72)); do b=$((a+71 < last ? a+71 : last))
    free=$(df -g $out | tail -1 | awk '{print $4}'); if ((free < 15)); then echo "STOPPED: $free GB left"; exit 1; fi
    tag=$s; [[ $s = san || $s = tang ]] && tag=$s$players; have=0; for ((f = a; f <= b; f++)); do [ -f $out/$tag-$(printf %04d $f).exr ] && ((have++)); done; ((have == b-a+1)) && continue
    from=$(date +%s); nice -n 15 $here/n.sh $here/render.py $s $a-$b $out $share $samples $players 2>&1 | grep --line-buffered -E "BUILT|SHOT|Error|STOP" >> $out/times.txt; echo "$(date +%H:%M:%S) $s $a-$b $(( $(date +%s)-from )) s, $free GB free" >> $out/parts.txt
  done
done
echo "$(date +%H:%M:%S) ALL DONE" >> $out/parts.txt
