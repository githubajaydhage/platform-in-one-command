import { choose, scene } from './scene.mjs';
const $ = id => document.getElementById(id), el = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; n.append(...kids); return n; };
const data = await (await fetch('proof.json')).json(), time = s => s < 90 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`;
const good = data.proofs.filter(p => p.ok).length, all = data.proofs.length;
$('title').textContent = `From nothing to a running platform in ${time(data.seconds)}. ${good === all ? `All ${all} promises held.` : `${good} of ${all} promises held.`}`;
let before = 0;
$('steps').append(...data.steps.map(s => {
  const bar = el('i'), text = el('b', '', time(s.seconds)), from = before / data.seconds * 100, wide = s.seconds / data.seconds * 100; before += s.seconds;
  bar.style.cssText = `left:${from}%;width:${wide}%`; text.style.cssText = from + wide > 80 ? `right:${100 - from}%` : `left:${from + wide}%`; // the time stands where there is room
  return el('div', 'step', el('div', '', s.name), el('span', '', bar, text));
}));
$('proofs').append(...data.proofs.map(p => el('li', '', el('span', `lamp ${p.ok ? '' : 'bad'}`), el('div', '', el('h3', '', p.title), el('code', '', p.tried), el('p', '', p.result)))));
$('made').textContent = `Built and tried on ${new Date(data.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} on Kubernetes ${data.kubernetes}. It is built again from nothing with every change to the code and every week.`;
// The same run as a picture. Every story ends with the sentence from the real run.
const view = scene($('scene'), 'The platform: visitors come in through the entrance to a shop with three copies. Argo CD keeps it the way Git says, rules check every change, a gate stops AI agents, and the monitoring watches.', (m, narrow) => {
  m.size(...(narrow ? [360, 540] : [860, 350]));
  const w = narrow ? { door: m.box(100, 14, 112, 62, 'Entrance'), argo: m.box(226, 14, 126, 62, 'Argo CD', 'follows Git'), shop: m.box(40, 134, 280, 104, 'Shop', 'three copies'), rules: m.box(8, 292, 150, 62, 'House rules', 'check changes'), gate: m.box(202, 292, 150, 62, 'Agent gate', 'asks a person'), watch: m.box(8, 462, 150, 62, 'Monitoring', 'quiet'), next: m.box(202, 462, 150, 62, 'Neighbour') }
    : { door: m.box(140, 128, 120, 64, 'Entrance'), argo: m.box(375, 12, 170, 62, 'Argo CD', 'follows Git'), shop: m.box(350, 118, 220, 100, 'Shop', 'three copies'), rules: m.box(230, 274, 150, 62, 'House rules', 'check changes'), gate: m.box(540, 274, 150, 62, 'Agent gate', 'asks a person'), watch: m.box(672, 137, 170, 62, 'Monitoring', 'quiet'), next: m.box(672, 12, 170, 62, 'Neighbour') };
  const at = narrow ? { people: [40, 45], dev: [83, 404], robot: [277, 404], wall: [180, 252], knock: [[202, 493], [180, 493], [180, 252]], pods: [100, 180, 260], y: 208 } : { people: [44, 160], dev: [120, 305], robot: [800, 305], wall: [584, 150], knock: [[672, 60], [584, 130]], pods: [395, 460, 525], y: 190 };
  m.icon('person', ...at.people, 32); m.text(at.people[0] - (narrow ? 32 : 26), at.people[1] + 34, 'Visitors', 'small'); m.icon('person', ...at.dev); m.text(at.dev[0] - 32, at.dev[1] + 32, 'Developer', 'small'); m.icon('robot', ...at.robot, 32); m.text(at.robot[0] - 28, at.robot[1] + 34, 'AI agent', 'small');
  return { ...w, ...at, pods: at.pods.map(x => m.pod(x, at.y)), narrow };
});
const visit = (p, w, cls = '') => { const pod = w.pods[Math.random() * 3 | 0].at, way = [w.people, w.door.at, ...(w.narrow ? [[w.door.at[0], 110]] : []), pod]; return p.fly(way).then(() => p.fly([...way].reverse(), cls || 'ok')); };
const change = (p, w, cls) => p.fly(w.narrow ? [w.dev, w.rules.foot] : [w.dev, w.rules.left], cls);
const STORIES = [
  ['Build it', async (p, w) => { const later = [w.door, w.shop, w.rules, w.gate, w.watch, w.next]; for (const b of [w.argo, ...later]) b.state('gone'); for (const x of w.pods) x.set('gone');
    const names = [[], [w.argo], later, []]; let sum = 0;
    for (const [i, s] of data.steps.entries()) { p.say(`${s.name} …`); await p.wait(500 + s.seconds * 25); sum += s.seconds; for (const b of names[i] || []) { b.state('on'); await p.wait(180); } if (i === 2) for (const x of w.pods) { await p.fly([w.argo.foot, x.at], 'large'); x.set(); } p.say(`${s.name}: ready after ${time(sum)}.`); }
    await visit(p, w); p.say(`From nothing to the first visitor in ${time(data.seconds)}. One command, and Git did the rest.`); }],
  ['Send visitors', async (p, w) => { p.say('A hundred visitors come in through the entrance.'); const stop = p.stream(220, () => visit(p, w)); await p.wait(4500); stop(); w.shop.state('on'); }],
  ['Forget the memory limit', async (p, w) => { p.say('A developer wants to put a program into the shop, without a memory limit.'); await change(p, w); w.rules.state('bad'); await p.wait(500); await p.fly([w.narrow ? w.rules.foot : w.rules.left, w.dev], 'bad'); }],
  ['Release “latest”', async (p, w) => { p.say('A developer releases an image without saying which version it is.'); await change(p, w); w.rules.state('bad'); await p.wait(500); await p.fly([w.narrow ? w.rules.foot : w.rules.left, w.dev], 'bad'); }],
  ['Delete the shop', async (p, w) => { p.say('Somebody deletes the whole shop by accident.'); await p.wait(700); w.shop.state('bad'); for (const x of w.pods) x.set('gone'); await visit(p, w, 'bad'); p.say('Argo CD compares the cluster with Git and sees that something is missing.'); w.argo.state('on'); await p.wait(700); for (const x of w.pods) { await p.fly([w.argo.foot, x.at], 'large'); x.set('new'); } w.shop.state('on'); await visit(p, w); }],
  ['Switch off two copies', async (p, w) => { p.say('Somebody changes three copies to one, by hand, without telling anyone.'); await p.wait(700); w.pods[1].set('gone'); w.pods[2].set('gone'); await p.wait(900); w.argo.state('on'); for (const x of w.pods.slice(1)) { await p.fly([w.argo.foot, x.at], 'large'); x.set('new'); } }],
  ['Knock from next door', async (p, w) => { p.say('Another program in the same cluster tries to read from the shop, past the entrance.'); w.next.state('bad'); for (let i = 0; i < 3; i++) { await p.fly(w.knock, 'bad'); await p.wait(250); } await visit(p, w); }],
  ['Send an AI agent', async (p, w) => { p.say('An AI agent decides to clean up, and wants to delete the whole shop.'); await p.fly([w.robot, w.narrow ? w.gate.foot : w.gate.right], 'ask'); w.gate.state('bad'); await p.wait(900); }],
  ['Cause errors', async (p, w) => { p.say('Visitors get errors.'); const stop = p.stream(260, () => visit(p, w, 'bad')); w.shop.state('bad'); const s = +data.proofs[7].result.match(/\d+/)?.[0] || 30; await p.count(0, s, 5000, x => w.watch.sub(`${Math.round(x)} s of errors`)); stop(); w.watch.state('bad'); w.watch.sub('Alarm!'); }]];
choose($('tries'), STORIES.map(s => s[0]), i => view.run(async (p, w) => { await STORIES[i][1](p, w); if (i) p.say(data.proofs[i - 1].result); }));
view.note.textContent = 'This is the platform. Choose what should go wrong.';
