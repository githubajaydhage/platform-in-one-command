// Eight promises of the platform, each one tried out. Usage: node prove.mjs steps.txt (after up.sh)
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const sleep = ms => new Promise(r => setTimeout(r, ms)), door = 'http://localhost:8080', proofs = [];
const k = (args, input) => { const r = spawnSync('kubectl', args, { input, encoding: 'utf8', maxBuffer: 1e9, timeout: 120000 }); return { ok: r.status === 0, out: (r.stdout + r.stderr).trim() }; };
const json = args => { const r = k([...args, '-o', 'json']); try { return JSON.parse(r.out); } catch { return {}; } };
const seconds = async (f, limit) => { const start = Date.now(); while (!await f()) { if (Date.now() - start > limit * 1000) return null; await sleep(500); } return Math.max(1, Math.round((Date.now() - start) / 1000)); };
const copies = () => json(['get', 'deploy', 'shop', '-n', 'shop']);
const full = () => { const d = copies(); return d.spec?.replicas === 3 && d.status?.readyReplicas === 3 && !d.metadata.deletionTimestamp; };
const visit = async path => { try { const r = await fetch(door + path, { signal: AbortSignal.timeout(4000) }); await r.arrayBuffer(); return r.status; } catch { return 0; } };
const short = text => text.replace(/^[\s\S]*denied (the )?request: /, '').replace(/^Error from server[^:]*: /, '').slice(0, 400);
function prove(title, tried, ok, result) { proofs.push({ title, tried, ok, result }); console.log(ok ? 'yes' : 'NO ', title, '|', result); }
const deployment = image => JSON.stringify({ apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name: 'careless', namespace: 'shop' }, spec: { selector: { matchLabels: { app: 'careless' } }, template: { metadata: { labels: { app: 'careless' } }, spec: { containers: [{ name: 'app', image, readinessProbe: { tcpSocket: { port: 80 } }, ...(image.endsWith('latest') && { resources: { limits: { memory: '64Mi' } } }) }] } } } });

{ let good = 0; for (let i = 0; i < 100; i++) good += await visit('/') === 200; prove('Visitors get in', 'curl http://localhost:8080 (100 times)', good === 100, `${good} of 100 visitors got an answer through the entrance.`); }
{ const r = k(['apply', '-f', '-'], deployment('nginx:1.29')); prove('Careless settings are refused', 'kubectl apply -f no-memory-limit.yaml', !r.ok && /memory limit/.test(r.out), short(r.out)); }
{ const r = k(['apply', '-f', '-'], deployment('nginx:latest')); prove('Nobody can release "latest"', 'kubectl apply -f latest.yaml', !r.ok && /exact version/.test(r.out), short(r.out)); }
{ const gone = k(['delete', 'deployment', 'shop', '-n', 'shop']).ok, s = gone ? await seconds(full, 240) : null; prove('What somebody deletes comes back', 'kubectl delete deployment shop -n shop', s !== null, s === null ? 'It did not come back.' : `Argo CD saw it, and all three copies were running again after ${s} seconds.`); }
{ await sleep(5000); const done = k(['scale', 'deployment', 'shop', '-n', 'shop', '--replicas=1']).ok, s = done ? await seconds(full, 240) : null; prove('Changes by hand do not last', 'kubectl scale deployment shop -n shop --replicas=1', s !== null, s === null ? 'The change stayed.' : `Git says three copies. After ${s} seconds there were three again.`); }
{ // the same address, once through the entrance and once from a neighbour
  k(['delete', 'pod', 'neighbour', '--ignore-not-found', '--now']);
  const r = k(['run', 'neighbour', '--rm', '-i', '--quiet', '--restart=Never', '--image=busybox:1.37', '--', 'wget', '-q', '-T', '5', '-O', '-', 'http://shop.shop']), open = await visit('/') === 200;
  prove('Neighbours cannot reach the shop directly', 'kubectl run neighbour --image=busybox -- wget http://shop.shop', !r.ok && /timed out|refused|unreachable/.test(r.out) && open, `The neighbour gets: ${(r.out.match(/wget: .+/) || ['an answer'])[0]}. Visitors still come in through the entrance.`); }
{ k(['create', 'serviceaccount', 'helper', '-n', 'ai-agents']); k(['create', 'clusterrolebinding', 'helper', '--clusterrole=ai-agent', '--serviceaccount=ai-agents:helper']); await sleep(2000);
  const r = k(['--as=system:serviceaccount:ai-agents:helper', 'delete', 'namespace', 'shop', '--wait=false']); prove('An AI agent has to ask first', 'kubectl delete namespace shop (as an AI agent)', !r.ok && /safety gate/.test(r.out), short(r.out)); }
{ let stop = false; const crowd = Promise.all(Array.from({ length: 4 }, async () => { while (!stop) { await visit('/status/500'); await sleep(50); } }));
  const s = await seconds(() => { const a = k(['get', '--raw', '/api/v1/namespaces/monitoring/services/prometheus:9090/proxy/api/v1/alerts']); return /"alertname":"VisitorsGetErrors"/.test(a.out) && /"state":"firing"/.test(a.out); }, 180); stop = true; await crowd;
  prove('Errors raise the alarm', 'curl http://localhost:8080/status/500 (again and again)', s !== null, s === null ? 'No alert.' : `The alert was there ${s} seconds after the first error.`); }

const lines = readFileSync(process.argv[2], 'utf8').trim().split('\n').map(l => { const [, at, name] = l.match(/^(\d+) (.*)$/); return { at: +at, name }; });
const steps = lines.slice(0, -1).map((l, i) => ({ name: l.name, seconds: lines[i + 1].at - l.at }));
writeFileSync(new URL('web/proof.json', import.meta.url), JSON.stringify({ date: new Date().toISOString().slice(0, 10), kubernetes: json(['version']).serverVersion.gitVersion, steps, seconds: lines.at(-1).at - lines[0].at, proofs }, null, 1) + '\n');
if (proofs.some(p => !p.ok)) process.exit(1);
