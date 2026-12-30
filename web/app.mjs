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
$('made').textContent = `Built and tried on ${new Date(data.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} on Kubernetes ${data.kubernetes}. It is built again from nothing with every change and every week.`;
