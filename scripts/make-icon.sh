#!/bin/bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
project_dir="$(cd "${script_dir}/.." && pwd -P)"
source_svg="${project_dir}/assets/icon.svg"
output_icns="${1:-${project_dir}/build/icon.icns}"
temporary_root="${TMPDIR:-/tmp}"
working_dir="$(mktemp -d "${temporary_root%/}/constellation-studio-icon.XXXXXX")"

cleanup() {
  case "${working_dir}" in
    "${temporary_root%/}"/constellation-studio-icon.*)
      rm -rf -- "${working_dir}"
      ;;
  esac
}
trap cleanup EXIT

if [[ ! -f "${source_svg}" ]]; then
  echo "Missing SVG source: ${source_svg}" >&2
  exit 1
fi

master_png="${working_dir}/icon-1024.png"
rendered=false
if command -v rsvg-convert >/dev/null 2>&1; then
  rsvg-convert -w 1024 -h 1024 "${source_svg}" -o "${master_png}"
  rendered=true
elif sips -s format png "${source_svg}" --out "${master_png}" >/dev/null 2>&1; then
  rendered=true
elif command -v qlmanage >/dev/null 2>&1; then
  preview_dir="${working_dir}/preview"
  mkdir -p "${preview_dir}"
  qlmanage -t -s 1024 -o "${preview_dir}" "${source_svg}" >/dev/null 2>&1
  preview_png="${preview_dir}/$(basename "${source_svg}").png"
  if [[ -f "${preview_png}" ]]; then
    cp "${preview_png}" "${master_png}"
    rendered=true
  fi
fi

if [[ "${rendered}" != true || ! -s "${master_png}" ]]; then
  echo "The app icon could not be rendered on this Mac." >&2
  exit 1
fi

if [[ "$(sips -g pixelWidth "${master_png}" | awk '/pixelWidth/ {print $2}')" != "1024" ]]; then
  resized_master="${working_dir}/icon-1024-resized.png"
  sips -z 1024 1024 "${master_png}" --out "${resized_master}" >/dev/null
  mv "${resized_master}" "${master_png}"
fi

iconset="${working_dir}/ConstellationStudio.iconset"
mkdir -p "${iconset}"

make_size() {
  local pixels="$1"
  local filename="$2"
  sips -z "${pixels}" "${pixels}" "${master_png}" --out "${iconset}/${filename}" >/dev/null
}

make_size 16 icon_16x16.png
make_size 32 icon_16x16@2x.png
make_size 32 icon_32x32.png
make_size 64 icon_32x32@2x.png
make_size 128 icon_128x128.png
make_size 256 icon_128x128@2x.png
make_size 256 icon_256x256.png
make_size 512 icon_256x256@2x.png
make_size 512 icon_512x512.png
make_size 1024 icon_512x512@2x.png

mkdir -p "$(dirname "${output_icns}")"
iconutil -c icns "${iconset}" -o "${output_icns}"
echo "Created ${output_icns}"
