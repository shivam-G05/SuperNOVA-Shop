#!/usr/bin/env bash
# Deploy the React app + nginx config to the EC2 host.
#   ./deploy/deploy.sh /path/to/SuperNOVA.pem
set -euo pipefail
KEY="${1:?usage: deploy.sh /path/to/key.pem}"
HOST="ubuntu@3.238.239.123"
SSH="ssh -i $KEY -o StrictHostKeyChecking=accept-new"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

( cd "$ROOT/FRONTEND" && npm ci && npm run build )

tar czf - -C "$ROOT/FRONTEND/dist" . | $SSH $HOST \
  "sudo mkdir -p /var/www/supernova && sudo rm -rf /var/www/supernova/* && sudo tar xzf - -C /var/www/supernova --no-same-owner && sudo chmod -R a+rX /var/www/supernova"

cat "$ROOT/deploy/nginx-supernova.conf" | $SSH $HOST \
  "sudo cp /etc/nginx/sites-available/supernova /etc/nginx/supernova.bak.\$(date +%s) && sudo tee /etc/nginx/sites-available/supernova >/dev/null && (sudo nginx -t && sudo systemctl reload nginx || { echo 'nginx config invalid - restoring'; sudo cp \$(ls -t /etc/nginx/supernova.bak.* | head -1) /etc/nginx/sites-available/supernova; sudo nginx -t && sudo systemctl reload nginx; exit 1; })"
echo "Deployed: https://api.shivamg.me/"
