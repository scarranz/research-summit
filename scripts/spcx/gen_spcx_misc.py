# Regenerates js/overviews/spcx-misc.js from the sidebar dashboard (spacex-deep-dive/), repeating the edits of the
# Nov 25 2026 port, and writes the views' own CSS into css/spcx.css between markers.
# Usage (from the repo root): py -I scripts/spcx/gen_spcx_misc.py .
# Run it after any change to spacex-deep-dive/; it rewrites spcx-misc.js entirely, so hand edits there are lost.
import re, sys, pathlib

root = pathlib.Path(sys.argv[1])
dd = root / 'spacex-deep-dive' / 'js'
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
header = must_replace(header, 'revamp of\n// Nov 25 2026)', 'revamp of\n// Nov 25 2026; re-synced Dec 1 2026 from spacex-deep-dive/ with the generator described in docs/profiles/SPCX.md)', 'header date')
header = must_replace(header, "function registerView(v){ VIEWS[v.id] = { ...v, built:false }; }",
                      "function registerView(v){ VIEWS[v.id] = { ...v, built:false }; }   // v.css lives in css/spcx.css (#v-<id> → #spx-<id>)", 'registerView')

# 2) Helpers = dashboard core.js after its globals (VIEWS, $, formatters, palette, Chart.defaults, TIP stay out:
#    the header defines them, and Chart.defaults would restyle every chart in the portal)
core = (dd / 'core.js').read_text(encoding='utf-8')
core = core[core.index('\n', core.index('const TIP = ')) + 1:]
core = must_replace(core, "pointRadius: s.type === 'line' ? 3 : 0,",
                    "pointRadius: s.type === 'line' ? (cfg.pointRadius != null ? cfg.pointRadius : 3) : 0,", 'pointRadius')
helpers = '/* ───── helpers (dashboard core.js) ───── */\n' + core.strip('\n')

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

# 5) Views — every one except the Overview (the profile has its own). Misc tab names differ from the dashboard nav.
ORDER = ['fin', 'cash', 'val', 'si', 'ship', 'lch', 'conn', 'orb', 'def', 'comp', 'risk', 'tgt', 'src', 'cust', 'segx', 'own']
views, css = [], []
for k in ORDER:
    src = (dd / 'views' / (k + '.js')).read_text(encoding='utf-8')
    src = src.replace('Cash &amp; financing', 'Funding').replace('Cash & financing', 'Funding')
    m = re.search(r"\n(\s*)css:\s*`(.*?)`,\n", src, re.S)
    if m:
        css.append('/* ' + k + ' */\n' + m.group(2).replace('#v-' + k, '#spx-' + k).strip())
        src = src[:m.start()] + '\n' + src[m.end():]
    views.append('/* ───── view: ' + k + ' ───── */\n' + src.strip('\n'))

# 6) Keep the port's own tail: the Valuation ▸ Historic Multiple view and the portal exports
vi = next(i for i, l in enumerate(old) if l.startswith('/* ───── Valuation ▸ Historic Multiple'))
tail = '\n'.join(old[vi:])
tail = must_replace(tail, "  { k:'ship', l:'Starship & Launch' },\n", "  { k:'ship', l:'Starship & Launch' },\n  { k:'lch',  l:'Launch & Mass to Orbit' },\n", 'tabs')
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
