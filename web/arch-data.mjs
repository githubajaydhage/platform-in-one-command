// The parts, the steps and the setup that arch.mjs shows
export default {
 "lead": "You run one script. It makes a cluster and installs Argo CD, and Argo CD builds everything else from Git and keeps it that way.",
 "parts": {
  "you": {
   "at": "1 1",
   "name": "You",
   "what": "You run `up.sh` once. After that you never touch the cluster by hand. You change a file and push it.",
   "code": {
    "file": "up.sh",
    "line": 8,
    "lines": 5,
    "text": "step 'Three machines'\nkind create cluster -q --config cluster.yaml --wait 120s\nstep 'Argo CD'\nkubectl create namespace argocd\nkubectl apply -n argocd --server-side -f https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.7/manifests/core-install.yaml > /dev/null"
   }
  },
  "git": {
   "at": "2 1",
   "name": "Git",
   "what": "The wanted state of everything. `root.yaml` points at the folder `apps`, and every file in there is one part of the platform.",
   "code": {
    "file": "root.yaml",
    "line": 12,
    "lines": 6,
    "text": "metadata: { name: platform, namespace: argocd }\nspec:\n  project: default\n  source: { repoURL: https://github.com/githubajaydhage/platform-in-one-command, targetRevision: main, path: apps }\n  destination: { server: https://kubernetes.default.svc, namespace: argocd }\n  syncPolicy: { automated: { prune: true, selfHeal: true } }"
   }
  },
  "argo": {
   "at": "3 1",
   "name": "Argo CD",
   "what": "Compares the cluster with Git all the time. What is missing comes back, what was changed by hand is changed back, and what is gone from Git is removed.",
   "code": {
    "file": "apps/shop.yaml",
    "line": 9,
    "lines": 4,
    "text": "syncPolicy:\n  automated: { prune: true, selfHeal: true }\n  syncOptions: [SkipDryRunOnMissingResource=true]\n  retry: { limit: 10, backoff: { duration: 5s, maxDuration: 30s } }"
   },
   "try": "kubectl get applications -n argocd"
  },
  "rules": {
   "at": "4 1",
   "name": "House rules",
   "what": "Kubernetes checks these itself, without an extra program. A workload without a memory limit, an exact version or a readiness check is not stored at all.",
   "code": {
    "file": "parts/rules/rules.yaml",
    "line": 12,
    "lines": 7,
    "text": "validations:\n  - expression: variables.containers.all(c, has(c.resources) && has(c.resources.limits) && 'memory' in c.resources.limits)\n    message: Every container needs a memory limit. Without one, a leak takes the whole machine down.\n  - expression: variables.containers.all(c, c.image.matches('(:[^:/]+|@sha256:[0-9a-f]{64})$') && !c.image.endsWith(':latest'))\n    message: Name the exact version of the image. With \"latest\" nobody can say what is running, or go back.\n  - expression: variables.containers.all(c, has(c.readinessProbe))\n    message: Every container needs a readiness check. Without one, visitors reach pods that are not ready."
   },
   "try": "kubectl get validatingadmissionpolicies"
  },
  "visitor": {
   "at": "1 2",
   "name": "Visitor",
   "what": "Opens `http://localhost:8080`. The first machine of the cluster passes that port on to the entrance.",
   "code": {
    "file": "cluster.yaml",
    "line": 6,
    "lines": 2,
    "text": "- role: control-plane\n  extraPortMappings: [{ containerPort: 30080, hostPort: 8080 }]"
   },
   "try": "curl http://localhost:8080"
  },
  "entrance": {
   "at": "2 2",
   "name": "Entrance",
   "what": "Envoy Gateway in two copies. It only accepts routes from namespaces with the label `entrance: open`.",
   "code": {
    "file": "parts/entrance/entrance.yaml",
    "line": 25,
    "lines": 3,
    "text": "gatewayClassName: entrance\nlisteners:\n  - { name: http, port: 80, protocol: HTTP, allowedRoutes: { namespaces: { from: Selector, selector: { matchLabels: { entrance: open } } } } }"
   },
   "try": "kubectl get gateway,httproute -A"
  },
  "shop": {
   "at": "3 2",
   "name": "Shop",
   "what": "The first team on the platform. Three copies on different machines, with a quota, a health check and no rights they do not need.",
   "code": {
    "file": "parts/shop/shop.yaml",
    "line": 24,
    "lines": 10,
    "text": "topologySpreadConstraints: # not all copies on one machine\n  - { maxSkew: 1, topologyKey: kubernetes.io/hostname, whenUnsatisfiable: ScheduleAnyway, labelSelector: { matchLabels: { app: shop } } }\ncontainers:\n  - name: shop\n    image: ghcr.io/stefanprodan/podinfo:7.1.0\n    command: [./podinfo, --port=9898, --port-metrics=9797, --level=warn]\n    ports: [{ containerPort: 9898 }, { containerPort: 9797 }]\n    readinessProbe: { httpGet: { path: /readyz, port: 9898 }, periodSeconds: 3 }\n    livenessProbe: { httpGet: { path: /healthz, port: 9898 } }\n    resources: { requests: { cpu: 20m, memory: 32Mi }, limits: { memory: 128Mi } }"
   },
   "try": "kubectl get pods -n shop -o wide"
  },
  "monitoring": {
   "at": "4 2",
   "name": "Monitoring",
   "what": "Prometheus finds every pod that says where its numbers are, and asks each one every five seconds. It has the one alert that matters: visitors get errors.",
   "code": {
    "file": "parts/monitoring/prometheus.yaml",
    "line": 35,
    "lines": 5,
    "text": "- alert: VisitorsGetErrors\n  expr: sum by (namespace, app) (rate(http_requests_total{status=~\"5..\"}[1m])) / sum by (namespace, app) (rate(http_requests_total[1m])) > 0.05\n  for: 15s\n  labels: { severity: page }\n  annotations: { summary: 'More than 5% of the requests to {{ $labels.app }} fail' }"
   },
   "try": "kubectl port-forward -n monitoring svc/prometheus 9090"
  },
  "neighbour": {
   "at": "2 3",
   "name": "Other programs",
   "what": "Everything else in the cluster. It can look up the shop's address, but nobody opens."
  },
  "door": {
   "at": "3 3",
   "name": "Network rules",
   "what": "Closed for everybody, in both directions. Then two doors are opened: one for the entrance and one for the monitoring.",
   "code": {
    "file": "parts/shop/shop.yaml",
    "line": 66,
    "lines": 3,
    "text": "ingress:\n  - { from: [{ namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: entrance } } }], ports: [{ port: 9898 }] }\n  - { from: [{ namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: monitoring } } }], ports: [{ port: 9797 }] }"
   },
   "try": "kubectl get networkpolicies -n shop"
  },
  "gate": {
   "at": "4 3",
   "name": "Gate for AI agents",
   "what": "Asks a person before an AI agent changes something risky. It has its own repository and comes in as one more application.",
   "code": {
    "file": "apps/agent-gate.yaml",
    "line": 7,
    "lines": 2,
    "text": "source: { repoURL: https://github.com/githubajaydhage/agent-safety-gate, targetRevision: main, path: deploy }\ndestination: { server: https://kubernetes.default.svc, namespace: agent-gate }"
   },
   "try": "kubectl get approvals"
  }
 },
 "links": [
  "you git",
  "git argo",
  "argo rules",
  "argo shop",
  "argo monitoring",
  "visitor entrance",
  "entrance shop",
  "monitoring shop",
  "neighbour door",
  "door shop",
  "gate shop"
 ],
 "flows": [
  {
   "name": "Follow a visitor",
   "steps": [
    {
     "path": "visitor entrance",
     "say": "A visitor opens port 8080. The entrance looks for a route that fits.",
     "code": {
      "file": "parts/entrance/entrance.yaml",
      "line": 26,
      "lines": 2,
      "text": "listeners:\n  - { name: http, port: 80, protocol: HTTP, allowedRoutes: { namespaces: { from: Selector, selector: { matchLabels: { entrance: open } } } } }"
     }
    },
    {
     "path": "entrance shop",
     "say": "The shop brings its own route. The team can change it without asking anybody.",
     "code": {
      "file": "parts/shop/shop.yaml",
      "line": 47,
      "lines": 5,
      "text": "kind: HTTPRoute\nmetadata: { name: shop, namespace: shop }\nspec:\n  parentRefs: [{ name: entrance, namespace: entrance }]\n  rules: [{ backendRefs: [{ name: shop, port: 80 }] }]"
     }
    },
    {
     "path": "door shop",
     "say": "The network rules check where the request comes from. From the entrance it is let in.",
     "code": {
      "file": "parts/shop/shop.yaml",
      "line": 67,
      "lines": 1,
      "text": "- { from: [{ namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: entrance } } }], ports: [{ port: 9898 }] }"
     }
    },
    {
     "path": "shop entrance visitor",
     "say": "One of the three copies answers. A copy that is not ready is left out, so visitors never notice a restart.",
     "code": {
      "file": "parts/shop/shop.yaml",
      "line": 31,
      "lines": 2,
      "text": "readinessProbe: { httpGet: { path: /readyz, port: 9898 }, periodSeconds: 3 }\nlivenessProbe: { httpGet: { path: /healthz, port: 9898 } }"
     }
    },
    {
     "path": "monitoring shop",
     "say": "Prometheus sees how many answers were errors. When more than 5% fail for 15 seconds, the alarm goes off.",
     "code": {
      "file": "parts/monitoring/prometheus.yaml",
      "line": 36,
      "lines": 2,
      "text": "expr: sum by (namespace, app) (rate(http_requests_total{status=~\"5..\"}[1m])) / sum by (namespace, app) (rate(http_requests_total[1m])) > 0.05\nfor: 15s"
     }
    }
   ]
  },
  {
   "name": "Follow a change",
   "steps": [
    {
     "path": "you git",
     "say": "You raise the version of the shop in a file and push it."
    },
    {
     "path": "git argo",
     "say": "Within a few minutes, Argo CD sees that Git and the cluster are no longer the same.",
     "code": {
      "file": "apps/shop.yaml",
      "line": 7,
      "lines": 2,
      "text": "source: { repoURL: https://github.com/githubajaydhage/platform-in-one-command, targetRevision: main, path: parts/shop }\ndestination: { server: https://kubernetes.default.svc, namespace: shop }"
     }
    },
    {
     "path": "argo rules",
     "say": "Kubernetes checks the new version against the house rules before it stores it.",
     "code": {
      "file": "parts/rules/rules.yaml",
      "line": 15,
      "lines": 2,
      "text": "- expression: variables.containers.all(c, c.image.matches('(:[^:/]+|@sha256:[0-9a-f]{64})$') && !c.image.endsWith(':latest'))\n  message: Name the exact version of the image. With \"latest\" nobody can say what is running, or go back."
     }
    },
    {
     "path": "argo shop",
     "say": "The copies are replaced one after the other, and there are never fewer than before.",
     "code": {
      "file": "parts/shop/shop.yaml",
      "line": 19,
      "lines": 1,
      "text": "strategy: { rollingUpdate: { maxUnavailable: 0 } }"
     }
    },
    {
     "path": "argo git",
     "say": "Something wrong? Take the change back in Git, and the cluster follows again."
    }
   ]
  }
 ],
 "setup": [
  {
   "has": "you git",
   "say": "Get the code. You need docker, kind, kubectl and jq.",
   "run": "git clone https://github.com/githubajaydhage/platform-in-one-command\ncd platform-in-one-command"
  },
  {
   "has": "visitor",
   "say": "The next three steps are what `up.sh` does for you. First, a cluster of three machines on your computer.",
   "run": "kind create cluster --config cluster.yaml",
   "code": {
    "file": "cluster.yaml",
    "line": 5,
    "lines": 5,
    "text": "nodes:\n  - role: control-plane\n    extraPortMappings: [{ containerPort: 30080, hostPort: 8080 }]\n  - role: worker\n  - role: worker"
   }
  },
  {
   "has": "argo",
   "say": "Then Argo CD, the only program that is installed by hand.",
   "run": "kubectl create namespace argocd\nkubectl apply -n argocd --server-side -f https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.7/manifests/core-install.yaml"
  },
  {
   "has": "rules entrance shop monitoring door neighbour gate",
   "say": "One file starts everything else. Now watch how the parts appear, until all six are healthy.",
   "run": "kubectl apply -f root.yaml\nkubectl get applications -n argocd --watch"
  },
  {
   "has": "visitor entrance shop",
   "say": "Be the first visitor.",
   "run": "curl http://localhost:8080"
  },
  {
   "has": "shop argo",
   "say": "Now break it. Delete the shop and watch it come back.",
   "run": "kubectl delete deployment shop -n shop\nkubectl get pods -n shop --watch"
  }
 ],
 "real": [
  "Let Terraform make the cluster in your cloud, and give the entrance a load balancer and certificates.",
  "Copy the repository, and put your own address in `root.yaml` and in `apps/`.",
  "Give Prometheus a disk, and send its alerts to a phone."
 ],
 "repo": "platform-in-one-command",
 "commit": "e3fa383a5a34"
};
