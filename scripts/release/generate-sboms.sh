#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 || ! "$1" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]]; then
    echo "usage: generate-sboms.sh <release-version>" >&2
    exit 2
fi
release_version="$1"
repo_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "${repo_root}"

node_version="$(node -p 'process.versions.node')"
node_major="${node_version%%.*}"
node_minor="${node_version#*.}"
node_minor="${node_minor%%.*}"
if [[ "${node_major}" -ne 24 || "${node_minor}" -lt 15 ]]; then
    echo "[FAIL] Node.js ${node_version} is outside the required >=24.15.0 <25 range." >&2
    exit 1
fi
expected_pnpm="$(node -p "require('./package.json').packageManager.split('@').at(-1)")"
actual_pnpm="$(pnpm --version)"
if [[ "${actual_pnpm}" != "${expected_pnpm}" ]]; then
    echo "[FAIL] pnpm ${actual_pnpm} does not match packageManager ${expected_pnpm}." >&2
    exit 1
fi

temporary_root="${RUNNER_TEMP:-${TMPDIR:-/tmp}}"
tools="${temporary_root}/cannaguide-sbom-tools"
raw="${temporary_root}/cannaguide-product-sboms"
mkdir -p "${tools}/cargo" "${tools}/cli" "${raw}"

cargo_cyclonedx_version='0.5.10'
cargo_cyclonedx_sha256='2e4ef64a53c0a38d4b7d805c593b5f47ecd29821e98d81e484d03abaa0edb95f'
cyclonedx_cli_version='0.33.1'
cyclonedx_cli_sha256='bfc8b2538da86fe239bc53658bbb63c1c8c510a293c1e6891aa5bea5d3c58746'

curl --proto '=https' --tlsv1.2 -sSfL --retry 3 \
    -o "${tools}/cargo-cyclonedx.tar.xz" \
    "https://github.com/CycloneDX/cyclonedx-rust-cargo/releases/download/cargo-cyclonedx-${cargo_cyclonedx_version}/cargo-cyclonedx-x86_64-unknown-linux-gnu.tar.xz"
echo "${cargo_cyclonedx_sha256}  ${tools}/cargo-cyclonedx.tar.xz" | sha256sum --check --status
tar -xJf "${tools}/cargo-cyclonedx.tar.xz" -C "${tools}/cargo" --strip-components=1
test -x "${tools}/cargo/cargo-cyclonedx"

curl --proto '=https' --tlsv1.2 -sSfL --retry 3 \
    -o "${tools}/cli/cyclonedx" \
    "https://github.com/CycloneDX/cyclonedx-cli/releases/download/v${cyclonedx_cli_version}/cyclonedx-linux-x64"
echo "${cyclonedx_cli_sha256}  ${tools}/cli/cyclonedx" | sha256sum --check --status
chmod 0755 "${tools}/cargo/cargo-cyclonedx" "${tools}/cli/cyclonedx"
export PATH="${tools}/cargo:${tools}/cli:${PATH}"
export DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=1

pnpm sbom --sbom-format cyclonedx --sbom-spec-version 1.7 --prod \
    --filter @cannaguide/web --sbom-supplier qnbs --sbom-type application \
    --out "${raw}/web-1.7.json"
pnpm sbom --sbom-format cyclonedx --sbom-spec-version 1.5 --prod \
    --filter @cannaguide/web --sbom-supplier qnbs --sbom-type application \
    --out "${raw}/web-1.5.json"
node scripts/release/sbom.mjs finalize-web \
    --in "${raw}/web-1.7.json" --out cannaguide-sbom.cyclonedx.json \
    --version "${release_version}"

cargo cyclonedx --manifest-path apps/desktop/src-tauri/Cargo.toml \
    --format json --spec-version 1.5 --target all \
    --override-filename cannaguide-desktop-cargo-sbom
mv apps/desktop/src-tauri/cannaguide-desktop-cargo-sbom.json \
    "${raw}/desktop-cargo.json"
node scripts/release/sbom.mjs merge-desktop \
    --cargo "${raw}/desktop-cargo.json" --web "${raw}/web-1.5.json" \
    --out cannaguide-desktop-sbom.cyclonedx.json --version "${release_version}"

cyclonedx validate --input-file cannaguide-sbom.cyclonedx.json \
    --input-format json --input-version v1_7 --fail-on-errors
cyclonedx validate --input-file cannaguide-desktop-sbom.cyclonedx.json \
    --input-format json --input-version v1_5 --fail-on-errors
node scripts/release/sbom.mjs validate \
    --file cannaguide-sbom.cyclonedx.json --product web --version "${release_version}"
node scripts/release/sbom.mjs validate \
    --file cannaguide-desktop-sbom.cyclonedx.json --product desktop \
    --version "${release_version}" --cargo-lock apps/desktop/src-tauri/Cargo.lock
node scripts/release/sbom.mjs license-inventory \
    --web cannaguide-sbom.cyclonedx.json \
    --desktop cannaguide-desktop-sbom.cyclonedx.json \
    --out cannaguide-third-party-license-inventory.md
