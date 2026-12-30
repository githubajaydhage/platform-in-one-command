#!/usr/bin/env bash
# From nothing to a running platform. Needs docker, kind, kubectl and jq.
# Only Argo CD is installed by hand. Everything else comes from Git: push a change, and the cluster follows.
set -euo pipefail
cd "$(dirname "$0")"
step() { echo "$(date +%s) $*" | tee -a "${STEPS:-/dev/null}"; }

step 'Three machines'
kind create cluster -q --config cluster.yaml --wait 120s
step 'Argo CD'
kubectl create namespace argocd
kubectl apply -n argocd --server-side -f https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.7/manifests/core-install.yaml > /dev/null
kubectl rollout status -n argocd deploy/argocd-repo-server --timeout=300s
kubectl rollout status -n argocd statefulset/argocd-application-controller --timeout=300s
step 'Everything else, from Git'
kubectl apply -f root.yaml
healthy() { kubectl get applications -n argocd -o json | jq '[.items[] | select(.status.sync.status == "Synced" and .status.health.status == "Healthy")] | length'; }
until [ "$(healthy)" = 6 ]; do
  sleep 3
  if [ "$SECONDS" -gt 900 ]; then kubectl get applications -n argocd; exit 1; fi
done
step 'First visitor'
until curl -sf -o /dev/null http://localhost:8080/; do
  sleep 1
  if [ "$SECONDS" -gt 960 ]; then exit 1; fi
done
step 'Ready'
echo 'The shop is at http://localhost:8080. Remove everything with: kind delete cluster --name platform'
