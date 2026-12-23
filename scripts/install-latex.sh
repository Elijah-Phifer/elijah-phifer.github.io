#!/usr/bin/env bash
# Installs XeLaTeX on the GitHub runner without letting a slow Ubuntu mirror hold up the site.
# Downloads go to a folder the workflow keeps between runs, every attempt has a time limit, and a
# retry picks up where the last one stopped. If this fails, the workflow publishes without a new PDF.
set -uo pipefail
PACKAGES="texlive-xetex texlive-latex-extra texlive-pictures texlive-fonts-recommended lmodern"
DEBS="${LATEX_DEBS:-$HOME/latex-debs}"
APT="apt-get -q -o Acquire::Retries=2 -o Acquire::http::Timeout=20 -o Acquire::https::Timeout=20 -o DPkg::Lock::Timeout=60 -o Dir::Cache::archives=$DEBS"
export DEBIAN_FRONTEND=noninteractive

try() { # try <attempts> <seconds> <command...>
  local n=$1 secs=$2 i; shift 2
  for i in $(seq "$n"); do
    sudo timeout -k 10 "$secs" "$@" && return 0
    echo "Attempt $i of $n failed or ran past ${secs}s: $*"
    sleep 3
  done
  return 1
}

mkdir -p "$DEBS/partial"
sudo rm -f /var/lib/man-db/auto-update # skips a slow manual-page rebuild nobody reads here
try 3 60 $APT update || echo "Carrying on with the package list already on the runner."
ok=0
try 3 150 $APT install -y --no-install-recommends --download-only $PACKAGES > /dev/null \
  && try 1 180 $APT install -y --no-install-recommends $PACKAGES > /dev/null && ok=1
sudo chown -R "$(id -u):$(id -g)" "$DEBS" # so the cache step can read it
[ "$ok" = 1 ] && xelatex --version > /dev/null
