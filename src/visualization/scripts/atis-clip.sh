#!/bin/sh
# The pitch clip: a teammate reads data/blackout/atis-pitch-260.txt (wind 260°, 4 kt, time 0655 UT
# = 07:55 local, round 4; KNMI 344 slot HH 7 on 24 Jan 2017 had DD 260, FH 2.0 m/s ≈ 4 kt), and the clip is
# run once through the offline chain with outbound network denied to the process.
#
#   sh src/visualization/scripts/atis-clip.sh record [seconds]   record from the laptop microphone
#   sh src/visualization/scripts/atis-clip.sh run [audio]        ffmpeg → whisper-cli → atis-parse.js, network denied
#
# Run from the repository root. record writes data/blackout/atis-pitch-260-teammate.m4a (the
# terminal app must be allowed to use the microphone: macOS asks once). run writes, next to the
# audio, <name>.transcript.txt (whisper's words), <name>.wind.json (the parser's answer) and
# <name>.run.txt (tools, times, exit codes). Needs: ffmpeg, whisper-cli and the model
# ~/.cache/whisper/ggml-large-v3-turbo.bin, all on disk before the blackout. No step uses the
# network; `run` proves it with sandbox-exec (macOS), which denies all outbound IP traffic.
# run also puts the transcript on the macOS clipboard (pbcopy, local, no network), so the operator
# pastes it into the panel with one ⌘V. Set ATIS_NOCOPY=1 to skip that.
# Label on stage: "read by a team member, not a real broadcast". Data scout, blackout round 3 (pbcopy: round 5).
set -eu
MODEL="${WHISPER_MODEL:-$HOME/.cache/whisper/ggml-large-v3-turbo.bin}"
DEFAULT=data/blackout/atis-pitch-260-teammate.m4a
DENY=$(mktemp -t deny).sb
printf '(version 1)\n(allow default)\n(deny network-outbound (remote ip))\n' > "$DENY"

case "${1:-}" in
record)
	secs="${2:-40}"
	echo "Read data/blackout/atis-pitch-260.txt aloud, calmly, at ATIS pace. Recording ${secs} s from the default microphone..."
	cat data/blackout/atis-pitch-260.txt
	ffmpeg -hide_banner -loglevel error -y -f avfoundation -i ":0" -t "$secs" -ac 1 -ar 16000 -c:a aac -b:a 48k "$DEFAULT"
	echo "saved $DEFAULT; now: sh $0 run"
	;;
run)
	audio="${2:-$DEFAULT}"
	base="${audio%.*}"
	wav=$(mktemp -t atis).wav
	log="$base.run.txt"
	{
		echo "audio: $audio"
		echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
		echo "whisper-cli: $(command -v whisper-cli); model: $MODEL"
		echo "network: outbound IP denied to every step (sandbox-exec)"
		printf 'control: curl https://example.com under the same profile → '
		if sandbox-exec -f "$DENY" curl -s --max-time 5 https://example.com >/dev/null 2>&1; then echo "REACHED (profile not working!)"; else echo "failed, as it should"; fi
	} > "$log"
	t0=$(perl -MTime::HiRes=time -e 'printf "%.3f", time')
	sandbox-exec -f "$DENY" ffmpeg -hide_banner -loglevel error -y -i "$audio" -ar 16000 -ac 1 "$wav"
	sandbox-exec -f "$DENY" whisper-cli -m "$MODEL" -l en -nt -np -f "$wav" > "$base.transcript.txt" 2>/dev/null
	sandbox-exec -f "$DENY" node src/visualization/scripts/atis-parse.js < "$base.transcript.txt" > "$base.wind.json"
	t1=$(perl -MTime::HiRes=time -e 'printf "%.3f", time')
	echo "wall time, audio to wind: $(echo "$t1 - $t0" | bc) s" >> "$log"
	rm -f "$wav"
	cat "$log"
	echo "--- transcript"; cat "$base.transcript.txt"; echo
	echo "--- wind"; cat "$base.wind.json"
	if [ -z "${ATIS_NOCOPY:-}" ] && command -v pbcopy >/dev/null 2>&1; then
		tr -s ' \n' ' ' < "$base.transcript.txt" | sed 's/^ //; s/ $//' | pbcopy
		echo "--- transcript copied to the clipboard: click the transcript box in /smog and press ⌘V"
	fi
	;;
*)
	sed -n '2,17p' "$0"
	exit 1
	;;
esac
