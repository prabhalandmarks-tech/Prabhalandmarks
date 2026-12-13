#!/bin/sh
# Starts the API. On Render the database arrives as one URL (postgresql://user:pass@host[:port]/db);
# Spring needs it split into a JDBC URL, user and password.
set -e
if [ -n "${DATABASE_URL:-}" ] && [ -z "${SPRING_DATASOURCE_URL:-}" ]; then
  rest="${DATABASE_URL#*://}"
  creds="${rest%@*}"          # up to the LAST @ (passwords may contain @)
  hostdb="${rest##*@}"
  hostport="${hostdb%%/*}"
  db="${hostdb#*/}"
  query=""
  case "$db" in *\?*) query="?${db#*\?}"; db="${db%%\?*}" ;; esac
  # Neon adds channel_binding=require, which the Java driver spells differently; sslmode is enough
  query=$(printf '%s' "$query" | sed -e 's/[?&]channel_binding=[^&]*//' -e 's/^&/?/')
  case "$hostport" in *:*) ;; *) hostport="$hostport:5432" ;; esac
  export SPRING_DATASOURCE_URL="jdbc:postgresql://$hostport/$db$query"
  export SPRING_DATASOURCE_USERNAME="${creds%%:*}"
  export SPRING_DATASOURCE_PASSWORD="${creds#*:}"
fi
exec java $JAVA_OPTS -jar /app/app.jar
