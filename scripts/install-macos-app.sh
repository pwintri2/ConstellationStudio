#!/bin/bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
project_dir="$(cd "${script_dir}/.." && pwd -P)"
source_app="${1:-}"
default_app="${HOME%/}/Library/Caches/ConstellationStudioBuild/release/mac-arm64/Constellation Studio.app"

if [[ -z "${source_app}" ]]; then
  source_app="${default_app}"
fi

if [[ ! -d "${source_app}" || "$(basename "${source_app}")" != "Constellation Studio.app" ]]; then
  echo "Constellation Studio.app was not found. Build it with: npm run dist:mac" >&2
  exit 1
fi

plist="${source_app}/Contents/Info.plist"
bundle_identifier="$(/usr/libexec/PlistBuddy -c "Print :CFBundleIdentifier" "${plist}" 2>/dev/null || true)"
if [[ "${bundle_identifier}" != "com.philipwintrip.constellationstudio" ]]; then
  echo "Refusing to install an unexpected app bundle." >&2
  exit 1
fi

executable_name="$(/usr/libexec/PlistBuddy -c "Print :CFBundleExecutable" "${plist}" 2>/dev/null || true)"
executable="${source_app}/Contents/MacOS/${executable_name}"
if [[ -z "${executable_name}" || ! -x "${executable}" ]]; then
  echo "The app bundle has no valid executable." >&2
  exit 1
fi

architectures="$(lipo -archs "${executable}" 2>/dev/null || true)"
case " ${architectures} " in
  *" arm64 "*) ;;
  *)
    echo "The app does not contain an arm64 executable." >&2
    exit 1
    ;;
esac

applications_dir="${HOME%/}/Applications"
destination="${applications_dir}/Constellation Studio.app"
backup_dir="${HOME%/}/Library/Application Support/Constellation Studio/Backups"
temporary_root="${TMPDIR:-/tmp}"
staging_dir="$(mktemp -d "${temporary_root%/}/constellation-studio-install.XXXXXX")"
staged_app="${staging_dir}/Constellation Studio.app"

cleanup() {
  case "${staging_dir}" in
    "${temporary_root%/}"/constellation-studio-install.*)
      rm -rf -- "${staging_dir}"
      ;;
  esac
}
trap cleanup EXIT

mkdir -p "${applications_dir}" "${backup_dir}"
ditto --rsrc --extattr "${source_app}" "${staged_app}"

backup=""
if [[ -e "${destination}" ]]; then
  backup="${backup_dir}/Constellation Studio-$(date +%Y%m%d-%H%M%S).app"
  mv "${destination}" "${backup}"
fi

if ! mv "${staged_app}" "${destination}"; then
  if [[ -n "${backup}" && -e "${backup}" && ! -e "${destination}" ]]; then
    mv "${backup}" "${destination}"
  fi
  echo "Installation failed; the previous app was restored when possible." >&2
  exit 1
fi

touch "${destination}"
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "${destination}" >/dev/null 2>&1 || true

echo "Installed Constellation Studio at ${destination}"
if [[ -n "${backup}" ]]; then
  echo "The previous version was preserved at ${backup}"
fi
