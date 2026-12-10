#!/bin/sh
set -eu

case "${1:-}" in
    install|upgrade) ;;
    *) exit 0 ;;
esac

refuse() {
    printf '%s\n' 'CannaGuide requires glibc 2.39 or newer. The package was stopped before replacing installed files.' >&2
    exit 1
}

# The in-app DEB updater uses dpkg -i. Depends alone is checked after unpacking.
# A failing or missing getconf is an unknown runtime, whatever it printed.
if ! runtime=$(getconf GNU_LIBC_VERSION 2>/dev/null); then
    refuse
fi
version=$(printf '%s\n' "$runtime" | sed -n 's/^glibc \([0-9][0-9]*\.[0-9][0-9]*\)$/\1/p')
if [ -n "$version" ] && dpkg --compare-versions "$version" ge 2.39; then
    exit 0
fi
refuse
