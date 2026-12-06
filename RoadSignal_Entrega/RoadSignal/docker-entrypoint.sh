#!/bin/sh
set -eu

if [ -z "${DB_URL:-}" ] && [ -n "${RENDER_DATABASE_URL:-}" ]; then
  case "$RENDER_DATABASE_URL" in
    postgresql://*@*/*) DB_URL="jdbc:postgresql://${RENDER_DATABASE_URL##*@}" ;;
    *) printf '%s\n' 'La URL interna de PostgreSQL no es válida.' >&2; exit 1 ;;
  esac
  export DB_URL
fi

if [ "${RENDER:-false}" = true ]; then
  exec java -XX:TieredStopAtLevel=1 -jar /app/roadsignal.jar "$@"
fi

exec java -jar /app/roadsignal.jar "$@"
