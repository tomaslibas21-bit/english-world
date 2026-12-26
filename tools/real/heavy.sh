#!/bin/bash
# heavy.sh COMMAND...: one heavy job at a time on this machine (light bakes, long tests, type checks, builds, films).
# It waits until the one before it is done; whoever only takes a few pictures uses browser.mjs instead.
exec 9>/tmp/heavy.lock; flock -n 9 || { echo "waiting for the heavy job before this one"; flock 9; }; nice -n 5 "$@"
