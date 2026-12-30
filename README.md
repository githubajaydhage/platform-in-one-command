# Platform in one command

**The last run, with times and proofs: https://githubajaydhage.github.io/platform-in-one-command/**

```
./up.sh    # needs docker, kind, kubectl and jq
```

builds a Kubernetes cluster of three machines on your computer and installs Argo CD. Everything else comes from Git by itself.

| Part | What it does | Where |
|---|---|---|
| Entrance | Envoy Gateway with the standard Gateway API | `parts/entrance` |
| House rules | Refuse workloads without a memory limit, an exact version or a readiness check | `parts/rules` |
| Monitoring | Prometheus with one alert: visitors get errors | `parts/monitoring` |
| Gate for AI agents | Stops risky changes until a person agrees | [agent-safety-gate](https://github.com/githubajaydhage/agent-safety-gate) |
| Shop | The first tenant: three copies, a quota, a closed network | `parts/shop` |

## Eight promises, each one tried out

`node prove.mjs` deletes the shop, changes it by hand, sends careless settings, knocks from a neighbour, sends an AI agent and makes the shop fail. It writes down what happened. GitHub Actions does this from nothing with every change to the code and every week.

## Add a team

Copy `apps/shop.yaml` and the folder `parts/shop`, change the names, push. Nobody needs access to the cluster for that.

## What is different in a real company

- The cluster comes from a cloud, with Terraform, and the entrance gets a load balancer and certificates.
- Prometheus keeps its data on a disk and sends its alerts to somebody's phone.
- Secrets come from a vault. There are none in this repository, because nothing here needs one.
