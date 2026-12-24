#!/usr/bin/env bash
set -euo pipefail
umask 077
export LC_ALL=C

if (( $# )); then
  echo "Usage: bash rsa-oaep.sh" >&2
  exit 2
fi

[[ $(uname -s) == Darwin || $(uname -s) == Linux ]] || {
  echo "Use macOS or Linux with Bash and OpenSSL 3." >&2
  exit 1
}
openssl version | grep -Eq '^OpenSSL 3\.' || {
  echo "OpenSSL 3 is required." >&2
  exit 1
}

work=$(mktemp -d "${TMPDIR:-/tmp}/rsa-oaep.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
cd "$work"

printf '%s\n' 'RSA OAEP local self-test' > plain
openssl genpkey -quiet -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out key.pem
openssl pkey -in key.pem -pubout -out pub.pem
oaep=(-pkeyopt rsa_padding_mode:oaep -pkeyopt rsa_oaep_md:sha256 -pkeyopt rsa_mgf1_md:sha256)
openssl pkeyutl -encrypt -pubin -inkey pub.pem -in plain -out encrypted "${oaep[@]}"
test "$(wc -c < encrypted | tr -d ' ')" -eq 256
openssl pkeyutl -decrypt -inkey key.pem -in encrypted -out recovered "${oaep[@]}"
cmp plain recovered
printf 'RSA-2048 OAEP-SHA256 passed.\n'
