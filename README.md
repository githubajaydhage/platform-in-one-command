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

## Architecture

You run one script. It makes a cluster and installs Argo CD, and Argo CD builds everything else from Git and keeps it that way. On the page you can click through the same map, with the code behind every part: https://githubajaydhage.github.io/platform-in-one-command/#architecture

```mermaid
flowchart LR
  you["You"]
  git["Git"]
  argo["Argo CD"]
  rules["House rules"]
  visitor["Visitor"]
  entrance["Entrance"]
  shop["Shop"]
  monitoring["Monitoring"]
  neighbour["Other programs"]
  door["Network rules"]
  gate["Gate for AI agents"]
  you --> git
  git --> argo
  argo --> rules
  argo --> shop
  argo --> monitoring
  visitor --> entrance
  entrance --> shop
  monitoring --> shop
  neighbour --> door
  door --> shop
  gate --> shop
```

**Follow a visitor, step by step**

1. A visitor opens port 8080. The entrance looks for a route that fits.
2. The shop brings its own route. The team can change it without asking anybody.
3. The network rules check where the request comes from. From the entrance it is let in.
4. One of the three copies answers. A copy that is not ready is left out, so visitors never notice a restart.
5. Prometheus sees how many answers were errors. When more than 5% fail for 15 seconds, the alarm goes off.

## Eight promises, each one tried out

`node prove.mjs` deletes the shop, changes it by hand, sends careless settings, knocks from a neighbour, sends an AI agent and makes the shop fail. It writes down what happened. GitHub Actions does this from nothing with every change to the code and every week.

## Add a team

Copy `apps/shop.yaml` and the folder `parts/shop`, change the names, push. Nobody needs access to the cluster for that.

## What is different in a real company

- The cluster comes from a cloud, with Terraform, and the entrance gets a load balancer and certificates.
- Prometheus keeps its data on a disk and sends its alerts to somebody's phone.
- Secrets come from a vault. There are none in this repository, because nothing here needs one.
