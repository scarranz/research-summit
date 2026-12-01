# Regenerates js/overviews/spcx-misc.js from SAB's SpaceX dashboard (Drive), repeating the edits of the
# Nov 25 2026 port, and writes the views' own CSS into css/spcx.css between markers.
# Usage (from the repo root): py -I scripts/spcx/gen_spcx_misc.py . "<SAB Drive>/Summit/Docs/Extras/Team/SAB/Company Analisys/SpaceX/SpaceX Dashboard"
# The dashboard is no longer in the repo (the sidebar tab was removed Dec 1 2026): its master copy is SAB's Drive folder.
# Run this after any change to that dashboard; it rewrites spcx-misc.js entirely, so hand edits there are lost.
import re, sys, pathlib

root = pathlib.Path(sys.argv[1])
if len(sys.argv) < 3: sys.exit('usage: gen_spcx_misc.py <repo root> <SpaceX Dashboard folder>')
dd = pathlib.Path(sys.argv[2]) / 'js'
out_js = root / 'js' / 'overviews' / 'spcx-misc.js'
out_css = root / 'css' / 'spcx.css'
old = out_js.read_text(encoding='utf-8').split('\n')

def must_replace(s, a, b, label):
    if a not in s:
        sys.exit('pattern not found: ' + label)
    return s.replace(a, b)

# 1) Header of the current port: imports, query root, registerView, formatters, palette (lines up to the helpers marker)
hi = next(i for i, l in enumerate(old) if l.startswith('/* ───── helpers'))
header = '\n'.join(old[:hi])
if "re-synced Dec 1 2026" not in header: header = must_replace(header, 'revamp of\n// Nov 25 2026)', 'revamp of\n// Nov 25 2026; re-synced Dec 1 2026 from spacex-deep-dive/ with the generator described in docs/profiles/SPCX.md)', 'header date')
if "v.css lives in" not in header: header = must_replace(header, "function registerView(v){ VIEWS[v.id] = { ...v, built:false }; }",
                      "function registerView(v){ VIEWS[v.id] = { ...v, built:false }; }   // v.css lives in css/spcx.css (#v-<id> → #spx-<id>)", 'registerView')

# 2) Helpers = dashboard core.js after its globals (VIEWS, $, formatters, palette, Chart.defaults, TIP stay out:
#    the header defines them, and Chart.defaults would restyle every chart in the portal)
core = (dd / 'core.js').read_text(encoding='utf-8')
core = core[core.index('\n', core.index('const TIP = ')) + 1:]
core = must_replace(core, "pointRadius: s.type === 'line' ? 3 : 0,",
                    "pointRadius: s.type === 'line' ? (cfg.pointRadius != null ? cfg.pointRadius : 3) : 0,", 'pointRadius')

# 2b) Portal skin (step 3 of the Dec 1 2026 move; SAB: "the dashboard kit does not feel like the portal"). The views keep
#     calling the same five helpers; what they draw is now the portal's own components, as in googl-misc.js:
#     chips .rs-leg (hide a series in chart AND table), .ov-chart-card, zoom hint .ov-fynote, "Period detail" in a
#     .rs-collap, tables .twrap/.rt, section titles .ew-h, KPI tiles .ov-kpi, toggles .mg-seg/.mg-pill.
SKIN = [
 ("""  root.innerHTML = `<div class="leg"></div><div class="ch-wrap ${cfg.height||''}"><canvas></canvas></div>
    <details class="tbl"><summary>${cfg.tableTitle || 'Data table'}</summary><div class="tw"></div><div class="tn"></div></details>`;
  const leg = root.querySelector('.leg'),""",
  """  root.innerHTML = `<div class="mx-leg leg"></div><div class="ov-chart-card mx-chart"><div class="ov-chart-wrap ch-wrap ${cfg.height||''}"><canvas></canvas></div></div>
    <div class="ov-fynote mx-zhint">Drag sideways to zoom, up or down to zoom values; double-click resets. Click a chip to hide a series.</div>
    <div class="rs-collap mx-collap"><button type="button" class="rs-collap-h" data-selfwired="1"><span class="rs-collap-ic">▸</span> ${cfg.tableTitle || 'Period detail'}</button><div class="rs-collap-b" hidden><div class="tw"></div><div class="tn"></div></div></div>`;
  { const hb = root.querySelector('.rs-collap-h'), bb = root.querySelector('.rs-collap-b');
    hb.onclick = () => { bb.hidden = !bb.hidden; hb.querySelector('.rs-collap-ic').textContent = bb.hidden ? '▸' : '▾'; }; }
  const leg = root.querySelector('.leg'),""", 'chartBlock markup'),
 ("""  el.innerHTML = items.map(it => `<span class="li${hidden.has(it.key)?' off':''}" data-k="${it.key}"><span class="${it.type==='line'?'ll':'ls'}" style="background:${it.dash ? 'repeating-linear-gradient(90deg,'+it.color+' 0 4px,transparent 4px 7px)' : (it.est ? it.color+'66' : it.color)}"></span>${it.label}</span>`).join('');
  el.querySelectorAll('.li').forEach(""",
  """  el.innerHTML = items.map(it => `<button type="button" class="rs-leg li${hidden.has(it.key)?' off':''}" data-k="${it.key}"><span class="${it.type==='line'?'rs-leg-line':'ave-leg-act'}" style="background:${it.dash ? 'repeating-linear-gradient(90deg,'+it.color+' 0 4px,transparent 4px 7px)' : (it.est ? it.color+'66' : it.color)}"></span>${it.label}</button>`).join('');
  el.querySelectorAll('.li').forEach(""", 'legend chips'),
 ("""  return `<table><thead>""", """  return `<div class="twrap mx-twrap"><table class="rt mx-tbl"><thead>""", 'table open'),
 ("""`<tr>${r.map((c,i)=>`<td class="${est.has(i)?'est':''}">${c}</td>`).join('')}</tr>`).join('') + '</tbody></table>';""",
  """`<tr>${r.map((c,i)=>`<td class="${i===0?'mx-k':''}${est.has(i)?' est':''}">${c}</td>`).join('')}</tr>`).join('') + '</tbody></table></div>';""", 'table close'),
 ("""const sec = (o) => `<section class="card"${o.id ? ` id="${o.id}"` : ''}><div class="ch"><div><div class="ct">${o.t}</div>${o.s ? `<div class="cs">${o.s}</div>` : ''}</div>${o.ctl || ''}</div><div class="cb">${o.b}</div>${o.n ? `<div class="snote">${o.n}</div>` : ''}</section>`;""",
  """const sec = (o) => `<section class="mx-sec"${o.id ? ` id="${o.id}"` : ''}><div class="ew-h">${o.t}</div>${o.s ? `<p class="mx-sub">${o.s}</p>` : ''}${o.ctl ? `<div class="mx-ctl">${o.ctl}</div>` : ''}<div class="mx-body">${o.b}</div>${o.n ? `<div class="ov-fynote mx-src">${o.n}</div>` : ''}</section>`;""", 'sec'),
 ("""const tile = (l, v, s) => `<div class="sc"><div class="sl">${l}</div><div class="sv">${v}</div><div class="ss">${s}</div></div>`;""",
  """const tile = (l, v, s) => `<div class="ov-kpi"><div class="ov-kpi-l">${l}</div><div class="ov-kpi-v">${v}</div><div class="ov-kpi-d muted">${s}</div></div>`;""", 'tile'),
 ("""const seg = (id, label, opts, active) => `<div><span class="ctl-l">${label}</span><div class="fbg" id="${id}">${opts.map(([v,t]) => `<button class="fb${v===active?' active':''}" data-v="${v}">${t}</button>`).join('')}</div></div>`;""",
  """const seg = (id, label, opts, active) => `<div class="mx-ctl-g"><span class="mx-ctl-l">${label}</span><span class="mg-seg" id="${id}">${opts.map(([v,t]) => `<button type="button" class="mg-pill${v===active?' active':''}" data-v="${v}">${t}</button>`).join('')}</span></div>`;""", 'seg'),
]
for a, b, label in SKIN:
    core = must_replace(core, a, b, 'skin: ' + label)
# pills() drives both the portal toggles (.mg-pill) and the few dashboard ones a view writes by hand (.fb)
core = must_replace(core, "$$(sel + ' .fb').forEach(b => b.onclick", "$$(sel + ' .fb, ' + sel + ' .mg-pill').forEach(b => b.onclick", 'pills 1')
core = must_replace(core, "$$(sel + ' .fb').forEach(x => x.classList", "$$(sel + ' .fb, ' + sel + ' .mg-pill').forEach(x => x.classList", 'pills 2')
helpers = '/* ───── helpers (dashboard core.js, drawn with the portal\'s components) ───── */\n' + core.strip('\n')

# 3) Data, verbatim
data = '/* ───── data (dashboard data.js, data-model.js, data-launch.js) ───── */\n' + '\n'.join(
    (dd / f).read_text(encoding='utf-8').strip('\n') for f in ('data.js', 'data-model.js', 'data-launch.js'))

# 4) Engine with the port's guards (no price yet, rebuilt Deep Dive)
model = (dd / 'model.js').read_text(encoding='utf-8')
model = must_replace(model, 'f.equity / (f.eqPrice || PRICE.px) : 0;', 'f.equity / (f.eqPrice || PRICE.px || 135) : 0;   // IPO price if no quote yet', 'eqPrice')
model = must_replace(model, 'up: pick.pv / PRICE.px - 1 }', 'up: PRICE.px ? pick.pv / PRICE.px - 1 : null }', 'up')
model = re.sub(r'(\n(\s*)on\(fn\)\{)', r"\n\2clear(){ subs.length = 0; },   // portal: drop the previous mount's listeners when the Deep Dive is rebuilt\1", model, count=1)
if 'clear(){' not in model: sys.exit('clear() not inserted')
model = model.replace('isNaN(m)', '!isFinite(m)').replace('isNaN(x)', '!isFinite(x)')
engine = '/* ───── engine (dashboard model.js) ───── */\n' + model.strip('\n')

# 5a) Customers sits under Top Line ▸ Customers (the segments engine), which already shows the 10-Q concentration text,
#     the customer classes, the named customers and "What each top customer buys". SAB (Dec 1 2026): keep both, without
#     repeating — so the dashboard part keeps only what the engine lacks: the concentration chart and who A and B probably
#     are, revenue by class and how each pays, and the compute contracts.
def cust_profile(src):
    a = src.index('<p class="lede">'); b = src.index('</p>', a) + 4
    src = src[:a] + src[b:]                                                            # lede: the engine opens the tab
    a = src.index('<div class="pt">What the 10-Q says'); b = src.index('</blockquote>', a) + len('</blockquote>')
    src = src[:a] + '<div class="pt">The 90-day exit <span class="tag ok">Filing · verbatim</span></div>' + src[b:]   # Note 3 text: shown above
    src = must_replace(src, '<blockquote style="margin-top:10px">', '<blockquote>', 'cust quote margin')
    a = src.index("${sec({ t:'What each top customer buys'"); b = src.index("${sec({ t:'Customer classes")
    src = src[:a] + src[b:]                                                            # same table as the engine's section 5
    a = src.index("table(['Class','Who (named in the filings)','How they pay','Revenue line'], ["); b = src.index('])}', a)
    block = src[a:b].replace("['Class','Who (named in the filings)','How they pay','Revenue line']", "['Class','How they pay','Revenue line']")
    block, n = re.subn(r"(\['<b>[^']*</b>', )'[^']*', ", r"\1", block)                 # "Who": the engine's Named on the record
    if n != 8: sys.exit('cust: expected 8 class rows, got %d' % n)
    src = src[:a] + block + src[b:]
    src = must_replace(src, "t:'Concentration: two customers, neither named'", "t:'Concentration over time, and who A and B probably are'", 'cust conc title')
    src = must_replace(src, "t:'Customer classes and the revenue they pay'", "t:'Revenue by customer class and how each pays'", 'cust classes title')
    return src

# 5) Views — every one except the Overview (the profile has its own). Misc tab names differ from the dashboard nav.
ORDER = ['fin', 'cash', 'val', 'si', 'ship', 'lch', 'conn', 'orb', 'def', 'comp', 'risk', 'tgt', 'src', 'cust', 'segx', 'own']
views, css = [], []
for k in ORDER:
    src = (dd / 'views' / (k + '.js')).read_text(encoding='utf-8')
    src = src.replace('Cash &amp; financing', 'Funding').replace('Cash & financing', 'Funding')
    src = src.replace('class="srow"', 'class="ov-kpis mx-kpis"')   # KPI rows: the portal's tile grid
    if k == 'cust':
        src = cust_profile(src)
    m = re.search(r"\n(\s*)css:\s*`(.*?)`,\n", src, re.S)
    if m:
        css.append('/* ' + k + ' */\n' + m.group(2).replace('#v-' + k, '#spx-' + k).strip())
        src = src[:m.start()] + '\n' + src[m.end():]
    views.append('/* ───── view: ' + k + ' ───── */\n' + src.strip('\n'))

# 6) Keep the port's own tail: the Valuation ▸ Historic Multiple view and the portal exports
vi = next(i for i, l in enumerate(old) if l.startswith('/* ───── Valuation ▸ Historic Multiple'))
tail = '\n'.join(old[vi:])
if "k:'lch'" not in tail: tail = must_replace(tail, "  { k:'ship', l:'Starship & Launch' },\n", "  { k:'ship', l:'Starship & Launch' },\n  { k:'lch',  l:'Launch & Mass to Orbit' },\n", 'tabs')
# The dashboard now carries a last close; the live quote still replaces it (spcxMiscWire)
out_js.write_text('\n\n'.join([header, helpers, data, engine] + views + [tail]).rstrip('\n') + '\n', encoding='utf-8', newline='\n')

# 7) View CSS into css/spcx.css between markers
A, B = '/* >>> generated: dashboard view styles (gen_spcx_misc.py) */', '/* <<< generated */'
cs = out_css.read_text(encoding='utf-8')
if A in cs:
    cs = cs[:cs.index(A)].rstrip('\n') + cs[cs.index(B) + len(B):]
cs = cs.rstrip('\n') + '\n\n' + A + '\n' + '\n'.join(css) + '\n' + B + '\n'
out_css.write_text(cs, encoding='utf-8', newline='\n')
print('views:', len(views), '| css blocks:', len(css), '| lines:', sum(1 for _ in out_js.open(encoding='utf-8')))
