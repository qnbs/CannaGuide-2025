#!/bin/sh
set -eu

case "${1:-}" in
    install|upgrade) ;;
    *) exit 0 ;;
esac

# The in-app DEB updater uses dpkg -i. Depends alone is checked after unpacking.
version=$(getconf GNU_LIBC_VERSION 2>/dev/null | sed -n 's/^glibc \([0-9][0-9]*\.[0-9][0-9]*\)$/\1/p')
if [ -n "$version" ] && dpkg --compare-versions "$version" ge 2.39; then
    exit 0
fi

printf '%s\n' 'CannaGuide requires glibc 2.39 or newer. The package was stopped before replacing installed files.' >&2
exit 1
