#!/bin/zsh
# Starts the planner (if it isn't already running) and opens it in your browser.
# Closing this window stops the planner.
cd "${0:A:h}"
URL=http://localhost:8417
if curl -s -o /dev/null "$URL/index.html"; then
  open "$URL"; exit 0
fi
python3 serve.py &
until curl -s -o /dev/null "$URL/index.html"; do sleep 0.2; done
open "$URL"
wait
