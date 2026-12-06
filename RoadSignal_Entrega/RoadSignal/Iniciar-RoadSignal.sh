#!/usr/bin/env sh
set -eu

cd "$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
mode=${1:-}

case "$mode" in
  ''|--detener|--configurar-solamente) ;;
  *) printf '%s\n' 'Usá --detener o --configurar-solamente.' >&2; exit 2 ;;
esac

if [ "$mode" != '--configurar-solamente' ]; then
  if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
    printf '%s\n' 'Primero instalá o iniciá Docker con Compose.' >&2
    exit 1
  fi
fi

if [ "$mode" = '--detener' ]; then
  if [ -f .env ]; then docker compose down; fi
  exit
fi

new_password() {
  LC_ALL=C od -An -N24 -tx1 /dev/urandom | tr -d ' \n'
}

if [ ! -f .env ]; then
  umask 077
  printf 'DB_PASSWORD=%s\nADMIN_EMAIL=municipal@roadsignal.test\nADMIN_PASSWORD=%s\n' \
    "$(new_password)" "$(new_password)" > .env
fi

if [ "$mode" = '--configurar-solamente' ]; then exit; fi
docker compose up --build -d

url='http://127.0.0.1:8080/login'
if command -v curl >/dev/null 2>&1; then
  attempts=0
  until curl --silent --fail --noproxy '*' --max-time 3 --output /dev/null "$url"; do
    attempts=$((attempts + 1))
    if [ "$attempts" -ge 25 ]; then
      printf '%s\n' 'El portal todavía no responde. Revisá docker compose logs app.' >&2
      exit 1
    fi
    sleep 2
  done
fi
printf 'RoadSignal  %s\nMailpit     http://127.0.0.1:8025\n' "$url"
sed -n '/^ADMIN_EMAIL=/p; /^ADMIN_PASSWORD=/p' .env
if command -v open >/dev/null 2>&1; then
  open "$url" >/dev/null 2>&1 || true
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$url" >/dev/null 2>&1 || true
fi
