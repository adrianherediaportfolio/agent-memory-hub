#!/usr/bin/env bash
set -euo pipefail
name="${1:-agent-memory-hub-smoke}"
docker run -d --name "$name" -p 127.0.0.1::3000 agent-memory-hub
trap 'docker logs "$name"; docker rm -f "$name"' EXIT
address=$(docker port "$name" 3000/tcp)
for attempt in $(seq 1 30); do
  if curl --silent --show-error --fail --connect-timeout 2 --max-time 3 "http://$address/api/v1/health" >/dev/null; then
    echo "Docker health check passed"
    exit 0
  fi
  if [ "$(docker inspect --format '{{.State.Running}}' "$name")" != true ]; then
    echo "Container exited before becoming healthy" >&2
    exit 1
  fi
  sleep 2
done
echo "Container failed to become healthy" >&2
exit 1
