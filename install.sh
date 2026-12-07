#!/usr/bin/env bash
set -euo pipefail

# Безопасный установщик AntiGravity RU для macOS и Linux с проверкой SHA256SUMS.txt из GitHub Releases.
#
# Использование:
#   curl -fsSL https://github.com/Lasckuer/antigravity-ru/releases/latest/download/install.sh | bash
#   bash install.sh --tag v1.2.0 --dir "$HOME/.antigravity-ru"

REPO="Lasckuer/antigravity-ru"
TAG="latest"
BUILD_ONLY=0
NO_RESTART=0

resolve_target_home() {
    if [[ -n "${SUDO_USER:-}" && "${SUDO_USER}" != "root" ]]; then
        if [[ "$(uname -s)" == "Darwin" ]]; then
            local mac_home
            mac_home="$(dscl . -read "/Users/${SUDO_USER}" NFSHomeDirectory 2>/dev/null | awk '{print $2}' || true)"
            if [[ -n "$mac_home" && -d "$mac_home" ]]; then
                printf '%s\n' "$mac_home"
                return
            fi
        elif command -v getent >/dev/null 2>&1; then
            local lin_home
            lin_home="$(getent passwd "$SUDO_USER" | cut -d: -f6 || true)"
            if [[ -n "$lin_home" && -d "$lin_home" ]]; then
                printf '%s\n' "$lin_home"
                return
            fi
        fi
    fi
    printf '%s\n' "$HOME"
}

TARGET_HOME="$(resolve_target_home)"
INSTALL_DIR="${TARGET_HOME}/.antigravity-ru"

while [[ $# -gt 0 ]]; do
    case "$1" in
        --tag)
            TAG="${2:?Missing value for --tag}"
            shift 2
            ;;
        --dir)
            INSTALL_DIR="${2:?Missing value for --dir}"
            shift 2
            ;;
        --build-only)
            BUILD_ONLY=1
            shift
            ;;
        --no-restart)
            NO_RESTART=1
            shift
            ;;
        -h|--help)
            echo "Usage: install.sh [--tag vX.Y.Z] [--dir PATH] [--no-restart] [--build-only]"
            exit 0
            ;;
        *)
            echo "[antigravity-ru] Unknown argument: $1" >&2
            exit 1
            ;;
    esac
done

run_as_user() {
    if [[ "$(id -u)" -eq 0 && -n "${SUDO_USER:-}" && "${SUDO_USER}" != "root" ]]; then
        sudo -u "$SUDO_USER" -H -- "$@"
    else
        "$@"
    fi
}

sha256_file() {
    if command -v sha256sum >/dev/null 2>&1; then
        sha256sum "$1" | awk '{print tolower($1)}'
    elif command -v shasum >/dev/null 2>&1; then
        shasum -a 256 "$1" | awk '{print tolower($1)}'
    else
        echo "[antigravity-ru] Error: neither sha256sum nor shasum found." >&2
        exit 1
    fi
}

for cmd in node npm curl tar; do
    if ! command -v "$cmd" >/dev/null 2>&1; then
        echo "[antigravity-ru] Error: '$cmd' is required. Install it and retry." >&2
        exit 1
    fi
done

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [[ "$NODE_MAJOR" -lt 18 ]]; then
    echo "[antigravity-ru] Error: Node.js 18+ is required (found $(node -v))." >&2
    exit 1
fi

if [[ "$TAG" == "latest" ]]; then
    echo "[antigravity-ru] Resolving latest release of ${REPO}..."
    TAG="$(curl -fsSL -H "User-Agent: antigravity-ru-installer" "https://api.github.com/repos/${REPO}/releases/latest" \
        | node -e 'const d = JSON.parse(require("fs").readFileSync(0, "utf8")); process.stdout.write(String(d.tag_name || ""));')"
fi

if [[ ! "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+([.-][0-9A-Za-z.-]+)?$ ]]; then
    echo "[antigravity-ru] Error: invalid release tag '${TAG}'" >&2
    exit 1
fi
echo "[antigravity-ru] Selected release: ${TAG}"

STAGE_DIR="$(mktemp -d "${TMPDIR:-/tmp}/antigravity-ru-install.XXXXXX")"
cleanup() {
    rm -rf "$STAGE_DIR"
}
trap cleanup EXIT

if [[ "$(id -u)" -eq 0 && -n "${SUDO_USER:-}" && "${SUDO_USER}" != "root" ]]; then
    chown "$SUDO_USER" "$STAGE_DIR"
fi

RELEASE_BASE="https://github.com/${REPO}/releases/download/${TAG}"
SUMS_FILE="${STAGE_DIR}/SHA256SUMS.txt"
BUNDLE_FILE="${STAGE_DIR}/ru-localization.js"
TARBALL="${STAGE_DIR}/source.tar.gz"
EXTRACT_DIR="${STAGE_DIR}/extracted"

echo "[antigravity-ru] Downloading SHA256SUMS.txt and release artifacts for ${TAG}..."
run_as_user curl -fsSL "${RELEASE_BASE}/SHA256SUMS.txt" -o "$SUMS_FILE"
run_as_user curl -fsSL "${RELEASE_BASE}/ru-localization.js" -o "$BUNDLE_FILE"
run_as_user curl -fsSL "https://github.com/${REPO}/archive/refs/tags/${TAG}.tar.gz" -o "$TARBALL"

run_as_user mkdir -p "$EXTRACT_DIR"
run_as_user tar -xzf "$TARBALL" -C "$EXTRACT_DIR"

SOURCE_ROOT="$(find "$EXTRACT_DIR" -mindepth 1 -maxdepth 1 -type d | head -n 1)"
if [[ -z "$SOURCE_ROOT" ]]; then
    echo "[antigravity-ru] Error: failed to locate extracted release directory." >&2
    exit 1
fi

run_as_user mkdir -p "${SOURCE_ROOT}/dist"
run_as_user cp "$BUNDLE_FILE" "${SOURCE_ROOT}/dist/ru-localization.js"

echo "[antigravity-ru] Verifying SHA-256 checksums against SHA256SUMS.txt..."
verify_entry() {
    local key="$1"
    local filepath="$2"
    local expected
    expected="$(awk -v k="$key" '{f=$2; sub(/^\*/, "", f); if (f == k) print tolower($1)}' "$SUMS_FILE" | head -n 1)"
    if [[ -z "$expected" ]]; then
        echo "[antigravity-ru] Error: checksum for '${key}' missing in SHA256SUMS.txt." >&2
        exit 1
    fi
    if [[ ! -f "$filepath" ]]; then
        echo "[antigravity-ru] Error: file '${key}' missing in release archive." >&2
        exit 1
    fi
    local actual
    actual="$(sha256_file "$filepath")"
    if [[ "$actual" != "$expected" ]]; then
        echo "[antigravity-ru] SHA-256 MISMATCH for '${key}'!" >&2
        echo "  Expected: ${expected}" >&2
        echo "  Actual:   ${actual}" >&2
        exit 1
    fi
    echo "[antigravity-ru]   SHA-256 OK: ${key}"
}

verify_entry "ru-localization.js" "${SOURCE_ROOT}/dist/ru-localization.js"
verify_entry "patcher.cjs"        "${SOURCE_ROOT}/patcher.cjs"
verify_entry "build.cjs"          "${SOURCE_ROOT}/build.cjs"
verify_entry "launch.cjs"         "${SOURCE_ROOT}/launch.cjs"
if [[ -f "${SOURCE_ROOT}/update.cjs" ]] && grep -qE '[[:space:]]\*?update\.cjs$' "$SUMS_FILE"; then
    verify_entry "update.cjs"     "${SOURCE_ROOT}/update.cjs"
fi

echo "[antigravity-ru] Installing verified files to ${INSTALL_DIR}..."
run_as_user mkdir -p "$INSTALL_DIR"
CUSTOM_DICT_BAK=""
if [[ -f "${INSTALL_DIR}/src/custom-dict.json" ]]; then
    CUSTOM_DICT_BAK="${STAGE_DIR}/custom-dict.json.bak"
    cp "${INSTALL_DIR}/src/custom-dict.json" "$CUSTOM_DICT_BAK"
fi
for item in "$SOURCE_ROOT"/* "$SOURCE_ROOT"/.[!.]*; do
    [[ -e "$item" ]] || continue
    base="$(basename "$item")"
    rm -rf "${INSTALL_DIR:?}/${base}"
    run_as_user cp -R "$item" "${INSTALL_DIR}/${base}"
done
if [[ -n "$CUSTOM_DICT_BAK" && -f "$CUSTOM_DICT_BAK" ]]; then
    run_as_user cp "$CUSTOM_DICT_BAK" "${INSTALL_DIR}/src/custom-dict.json"
fi

echo "[antigravity-ru] Installing pinned dependency (@electron/asar)..."
run_as_user bash -c 'cd "$1" && npm ci --omit=dev --ignore-scripts --no-audit --no-fund' _ "$INSTALL_DIR"

PATCH_ARGS=("${INSTALL_DIR}/patcher.cjs")
if [[ "$BUILD_ONLY" -eq 1 ]]; then
    PATCH_ARGS+=("--build-only")
elif [[ "$NO_RESTART" -eq 0 ]]; then
    PATCH_ARGS+=("--restart")
fi

echo "[antigravity-ru] Applying Russian localization..."
PATCH_RC=0
node "${PATCH_ARGS[@]}" || PATCH_RC=$?
if [[ "$PATCH_RC" -eq 2 ]]; then
    echo "[antigravity-ru] WARNING: Files for ${TAG} were installed, but app.asar was NOT patched because AntiGravity is still running."
    echo "  Close AntiGravity completely, then run: cd \"${INSTALL_DIR}\" && npm run patch"
elif [[ "$PATCH_RC" -ne 0 ]]; then
    exit "$PATCH_RC"
else
    echo "[antigravity-ru] Done! Installed and applied AntiGravity RU ${TAG} in ${INSTALL_DIR}"
fi
echo "  Launch with auto-update:  cd \"${INSTALL_DIR}\" && npm run launch"
echo "  Manual update & restart:  cd \"${INSTALL_DIR}\" && npm run update"
echo "  Restore original IDE:     cd \"${INSTALL_DIR}\" && npm run unpatch"
