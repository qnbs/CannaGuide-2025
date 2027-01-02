/* global document, location, URLSearchParams */
// The folded plant: drawn from numbers in the two-tone fold of the logo. Sketch code for #1093.
const mix = (a, b, t) => {
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
    const [x, y] = [p(a), p(b)]
    return (
        '#' +
        x
            .map((v, i) =>
                Math.round(v + (y[i] - v) * t)
                    .toString(16)
                    .padStart(2, '0'),
            )
            .join('')
    )
}
const GREEN = ['#7CCB4C', '#1F8A54']
const YELLOW = ['#F0D35B', '#C79A2B']
const DRY = ['#A9A765', '#6F7746']
const tone = (from, to, t) => [mix(from[0], to[0], t), mix(from[1], to[1], t)]

/** One blade of the logo: length l, relative width w, folded along the middle. */
const blade = (l, w, [a, b], turn = 0) => {
    const s = l / 80
    const half = (d) =>
        `M0 0C${-6.5 * s * d * w} ${-4 * s} ${-23.4 * s * d * w} ${-52 * s} 0 ${-l}Z`
    return `<g transform="rotate(${turn.toFixed(1)})"><path d="${half(1)}" fill="${a}"/><path d="${half(-1)}" fill="${b}"/></g>`
}

/** A fan leaf. width: 0.6 narrow (sativa) to 1.3 broad (indica). */
const leaf = (x, y, size, turn, colors, { n = 5, width = 1 } = {}) => {
    const fan = {
        1: [[0, 1]],
        3: [
            [-48, 0.72],
            [48, 0.72],
            [0, 1],
        ],
        5: [
            [-82, 0.5],
            [82, 0.5],
            [-42, 0.84],
            [42, 0.84],
            [0, 1],
        ],
        7: [
            [-104, 0.34],
            [104, 0.34],
            [-70, 0.62],
            [70, 0.62],
            [-35, 0.88],
            [35, 0.88],
            [0, 1],
        ],
    }[n]
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)})">${fan.map(([a, l]) => blade(size * l, width, colors, a)).join('')}</g>`
}

/** A flower: folded scales stacked to a cone, with hairs that darken towards the harvest. */
const bud = (x, y, size, ripe, colors) => {
    const hair = mix('#F6E7C8', '#C8621B', ripe)
    let out = ''
    for (let r = 0; r < 4; r++) {
        const yy = y - r * size * 0.24
        const s = size * (0.52 - r * 0.075)
        for (const a of [-58, 58, -22, 22])
            out += `<g transform="translate(${x} ${yy})">${blade(s, 1.7, colors, a)}</g>`
        out += `<path d="M${x - s * 0.5} ${yy - s * 0.55}q${-s * 0.18} ${-s * 0.2} ${-s * 0.3} ${-s * 0.1}M${x + s * 0.5} ${yy - s * 0.55}q${s * 0.18} ${-s * 0.2} ${s * 0.3} ${-s * 0.1}" stroke="${hair}" stroke-width="${size * 0.045}" fill="none" stroke-linecap="round"/>`
    }
    return (
        out +
        `<g transform="translate(${x} ${y - size * 0.92})">${blade(size * 0.36, 1.7, colors)}</g>`
    )
}

const seedShape = (x, y, s, turn = 0) =>
    `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M0 ${s}C${-s} ${s * 0.7} ${-s * 0.9} ${-s * 0.5} 0 ${-s}Z" fill="#B08A5B"/><path d="M0 ${s}C${s} ${s * 0.7} ${s * 0.9} ${-s * 0.5} 0 ${-s}Z" fill="#7A5A38"/><path d="M${-s * 0.42} ${-s * 0.1}L${-s * 0.2} ${s * 0.45}M${s * 0.38} ${-s * 0.2}L${s * 0.2} ${s * 0.4}" stroke="#4E3822" stroke-width="${s * 0.09}" stroke-linecap="round"/></g>`

/**
 * p: { stage, height (cm), nodes, width, health 0..100, yellow 0..1, droop 0..1, ripe 0..1 }
 * Units are centimetres; the pot stands on y = 0. Returns the inner SVG and its box.
 */
const drawPlant = (p) => {
    const {
        stage,
        height = 40,
        nodes = 6,
        width = 1,
        yellow = 0,
        droop = 0,
        ripe = 0,
        health = 100,
    } = p
    const base = tone(GREEN, ['#9DB46C', '#5B7F55'], (100 - health) / 110)
    if (stage === 'SEED') return seedShape(0, -6, 5, 24)
    if (stage === 'GERMINATION')
        return `<path d="M1 -5C6 1 -5 5 0 13" stroke="#EDE6D2" stroke-width="2" fill="none" stroke-linecap="round"/>${seedShape(0, -9, 5, 160)}`
    if (stage === 'CURING') {
        const g = tone(GREEN, DRY, 0.55)
        const b = [
            [-6, -2, 9],
            [6, -2, 9],
            [0, -3, 9],
            [-5, -11, 8.5],
            [5.5, -11, 8.5],
            [0, -17, 8],
        ]
            .map(([x, y, s]) => bud(x, y, s, 1, g))
            .join('')
        return `${b}<path d="M-13 -30V-4Q-13 0 -9 0H9Q13 0 13 -4V-30" fill="var(--glass)" stroke="var(--ink2)" stroke-width="1"/><path d="M-14 -36h28v6h-28z" fill="var(--ink2)"/><path d="M0 -36h14v6H0z" fill="var(--ink)" opacity=".35"/>`
    }
    const drying = stage === 'DRYING'
    const flower = ['FLOWERING', 'HARVEST', 'DRYING'].includes(stage)
    const small = stage === 'SEEDLING'
    let out = `<path d="M0 0Q${height * 0.02} ${-height * 0.5} 0 ${-height * (small ? 0.96 : 0.86)}" stroke="${drying ? '#7C7A4C' : '#4C8B45'}" stroke-width="${Math.max(0.9, height * 0.02)}" fill="none" stroke-linecap="round"/>`
    const col = (t) =>
        drying
            ? tone(GREEN, DRY, 0.7)
            : tone(base, YELLOW, Math.max(0, Math.min(1, yellow * 1.7 - t * 1.5)))
    if (small) {
        out +=
            leaf(0, -height * 0.42, 3.2, -78 - droop * 40, base, { n: 1, width: 2 }) +
            leaf(0, -height * 0.42, 3.2, 78 + droop * 40, base, { n: 1, width: 2 })
        return (
            out +
            leaf(0, -height * 0.94, height * 0.6, -62, col(1), { n: 3, width }) +
            leaf(0, -height * 0.94, height * 0.6, 62, col(1), { n: 3, width }) +
            leaf(0, -height * 0.95, height * 0.3, 0, col(1), { n: 1, width })
        )
    }
    const wood = drying ? '#7C7A4C' : '#4C8B45'
    const flowerTone = drying ? null : tone(base, ['#C9E39A', '#6FA85A'], 0.85)
    const back = []
    const front = []
    for (let i = 0; i < nodes; i++) {
        const t = i / (nodes - 1)
        const c = col(t)
        // The lowest branches get the least light and stay shorter.
        const reach = height * (0.3 - t * 0.215) * (i === 0 ? 0.78 : 1)
        for (const d of [-1, 1]) {
            const y = -height * (0.15 + t * 0.55 + (d > 0 ? 0.035 : 0))
            const tx = d * reach
            const ty = y - reach * (0.95 - droop * 0.55)
            back.push(
                `<path d="M0 ${y.toFixed(1)}Q${(tx * 0.72).toFixed(1)} ${(y - reach * 0.22).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}" stroke="${wood}" stroke-width="${Math.max(0.6, height * 0.012).toFixed(2)}" fill="none" stroke-linecap="round"/>`,
            )
            const size = height * (0.235 - t * 0.115)
            if (!drying) {
                const hang = droop * 75
                // In flower the plant shows its buds: fewer fan leaves, and those behind the flowers.
                if (!flower)
                    back.push(
                        leaf(tx * 0.3, y - reach * 0.12, size * 0.95, d * (82 + hang), c, {
                            n: 5,
                            width,
                        }),
                    )
                back.push(
                    leaf(
                        tx * 0.74,
                        y - reach * 0.4,
                        size * (flower ? 1.05 : 0.85),
                        d * ((flower ? 96 : 74) + hang),
                        c,
                        { n: 5, width },
                    ),
                )
                if (!flower)
                    front.push(
                        leaf(tx, ty, size, d * (34 + hang * 1.3 - t * 12), c, {
                            n: t > 0.8 ? 5 : 7,
                            width,
                        }),
                    )
            }
            if (flower) {
                front.push(
                    bud(tx, ty + size * 0.2, height * (0.185 - t * 0.05), ripe, flowerTone ?? c),
                )
            }
        }
    }
    out = back.join('') + out + front.join('')
    if (flower) return out + bud(0, -height * 0.7, height * 0.28, ripe, flowerTone ?? col(1))
    return out + leaf(0, -height * 0.84, height * 0.17, 0, col(1), { n: 5, width })
}
const pot = (w) =>
    `<path d="M${-w / 2} 0h${w}l${-w * 0.1} ${w * 0.62}h${-w * 0.8}z" fill="var(--pot)"/><path d="M0 0h${w / 2}l${-w * 0.1} ${w * 0.62}H0z" fill="var(--pot2)"/>`

/** A plant in its pot, cropped to a box of w x h centimetres around it. */
const plantSvg = (p, { w = 60, h = 80, potW = 20, label = '', scale = 0 } = {}) => {
    const hang = p.stage === 'DRYING'
    const bare = ['SEED', 'GERMINATION', 'CURING'].includes(p.stage) || hang
    const inner = hang
        ? `<path d="M${-w / 2} ${-h + 6}h${w}" stroke="var(--ink2)" stroke-width=".7"/><g transform="translate(0 ${-h + 6}) rotate(180)">${drawPlant(p)}</g>`
        : (bare ? '' : pot(potW)) + drawPlant(p)
    const full = h + (p.stage === 'GERMINATION' ? 15 : bare ? 2 : potW * 0.62)
    // scale: pixels per centimetre as a CSS length, so plants next to each other can be compared.
    const fixed = scale ? `style="width:calc(${w}*var(--cm));height:calc(${full}*var(--cm))"` : ''
    return `<svg ${fixed} viewBox="${-w / 2} ${-h} ${w} ${full}" role="img" aria-label="${label}">${inner}</svg>`
}

// Sketch for #1093. Address: index.html?view=today&lang=de&mode=dark&theme=midnight
const q = new URLSearchParams(location.search)
const V = q.get('view') || 'today',
    L = ['en', 'fr'].includes(q.get('lang')) ? q.get('lang') : 'de',
    STATE = q.get('state') || 'day',
    T = q.get('theme') || 'standard'
document.documentElement.lang = L
document.documentElement.className = `${q.get('mode') === 'dark' ? 'dark' : ''} ${T}`
const t = (de, en, fr = en) => ({ de, en, fr })[L]
const num = (v, d = 1) =>
    v.toLocaleString(L, { minimumFractionDigits: d, maximumFractionDigits: d })
const LOGO = `<svg viewBox="0 0 100 100" aria-hidden="true">${[
    [-62, 0.72],
    [62, 0.72],
    [-34, 0.9],
    [34, 0.9],
    [0, 1],
]
    .map(([a, l]) => `<g transform="translate(50 86)">${blade(80 * l, 1, GREEN, a)}</g>`)
    .join('')}</svg>`
const PLANTS = [
    {
        id: 'nl',
        name: 'Northern Lights',
        day: 58,
        phase: t('Bl\u00fcte, Tag 21', 'Flowering, day 21'),
        p: { stage: 'FLOWERING', height: 72, nodes: 4, width: 1.15, ripe: 0.2, yellow: 0.12 },
    },
    {
        id: 'ah',
        name: 'Amnesia Haze',
        day: 33,
        phase: t('Wachstum, Tag 15', 'Vegetative, day 15'),
        p: { stage: 'VEGETATIVE', height: 41, nodes: 5, width: 0.7 },
    },
    {
        id: 'ww',
        name: 'White Widow',
        day: 9,
        phase: t('S\u00e4mling, Tag 5', 'Seedling, day 5'),
        p: { stage: 'SEEDLING', height: 8, width: 1 },
    },
]
const lamp = (on, len, now) =>
    `<div class="lamp" role="img" aria-label="${t(`Licht ${on} bis ${(on + len) % 24} Uhr, jetzt ${now} Uhr`, `Light from ${on}:00 to ${(on + len) % 24}:00, now ${now}:00`, `Lumi\u00e8re de ${on} h \u00e0 ${(on + len) % 24} h, il est ${now} h`)}">${Array.from({ length: 24 }, (_, h) => `<i class="${(h - on + 24) % 24 < len ? '' : 'off'}"></i>`).join('')}<b class="now" style="left:${(now / 24) * 100}%"></b></div><div class="hours"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>`
const SRC = {
    measured: [
        '<svg viewBox="0 0 18 14"><circle cx="9" cy="7" r="5" fill="currentColor"/></svg>',
        t('Gemessen', 'Measured', 'Mesur\u00e9'),
    ],
    calc: [
        '<svg viewBox="0 0 18 14"><path d="M3 4.5h12M3 9.500h12" stroke="currentColor" stroke-width="2.4"/></svg>',
        t('Berechnet', 'Calculated', 'Calcul\u00e9'),
    ],
    sim: [
        '<svg viewBox="0 0 18 14"><path d="M1 8q4-7 8 0t8 0" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',
        t('Simuliert', 'Simulated', 'Simul\u00e9'),
    ],
}
const val = (name, v, src, note) =>
    `<div><dt>${name}</dt><dd>${v}</dd><p class="src">${SRC[src][0]}${SRC[src][1]}${note ? `, ${note}` : ''}</p></div>`
const POINT =
    '<svg viewBox="0 0 34 58" preserveAspectRatio="none" aria-hidden="true"><path d="M7 0h20v36L17 57 7 36z" fill="var(--tag)" stroke="var(--tagline)"/><path d="M6 0h22v2H6z" fill="var(--tag)"/></svg>'

const PH = [
    [t('Keim', 'Germ.'), 4],
    [t('S\u00e4mling', 'Seedl.'), 14],
    [t('Wachstum', 'Vegetative'), 19],
    [t('Bl\u00fcte', 'Flowering'), 56],
    [t('Trocknen', 'Drying'), 10],
    [t('Reifen', 'Curing'), 28],
]
const TOTAL = PH.reduce((a, b) => a + b[1], 0)
const strip = (day) => {
    let before = 0
    return `<div class="phases">${PH.map(([, d]) => {
        const f = Math.max(0, Math.min(1, (day - before) / d))
        before += d
        return `<div class="${f === 1 ? 'full' : ''}" style="flex:${d} 0 0">${f ? `<i style="width:calc(${f * 100}% + ${f === 1 ? 4 : 0}px)"></i>` : ''}</div>`
    }).join('')}</div>`
}
const pointAt = (day) =>
    `<div class="point"><div style="position:absolute;left:${(day / TOTAL) * 100}%">${POINT}</div></div>`
const today = () => {
    const one = (i, w) => {
        const x = PLANTS[i]
        return `<button>${plantSvg(x.p, { w, h: x.p.height * 1.06 + 2, potW: [25, 20, 11][i], scale: 1, label: t('Zeichnung aus den Daten der Pflanze', 'Drawn from the data of the plant') })}<span class="stick"><span class="name">${x.name}</span><small>${x.phase}</small></span><span class="tiny">${pointAt(x.day)}${strip(x.day)}</span></button>`
    }
    const tent = (name, light, on, len, inner) =>
        `<section class="tent"><header><h2>${name}</h2><p>${light}</p></header>${lamp(on, len, 14)}<div class="bench">${inner}</div></section>`
    return `<section class="due"><h2>${t('Heute f\u00e4llig', 'Due today')}</h2><ul>
  <li><div><b>${t('Northern Lights gie\u00dfen', 'Water Northern Lights')}</b><span class="late">${t('Seit gestern f\u00e4llig', 'Due since yesterday')}</span></div><button class="do">${t('Gegossen', 'Watered')}</button></li>
  <li><div><b>${t('Amnesia Haze d\u00fcngen', 'Feed Amnesia Haze')}</b><span>${t('Letzte D\u00fcngung vor 7 Tagen', 'Last fed 7 days ago')}</span></div><button class="do">${t('Ged\u00fcngt', 'Fed')}</button></li></ul></section>
  <div class="tents">${tent(t('Gro\u00dfes Zelt', 'Large tent'), t('Noch 4 Stunden Licht', '4 more hours of light'), 6, 12, one(0, 66))}${tent(t('Kleines Zelt', 'Small tent'), t('Noch 10 Stunden Licht', '10 more hours of light'), 6, 18, one(1, 44) + one(2, 30))}</div>`
}
const label = (x) => {
    return `<div class="life"><div class="label"><div><h1>${x.name}</h1><p>${t('Gro\u00dfes Zelt, 11-l-Topf', 'Large tent, 11 l pot')}</p></div><div class="day"><b>${t('Tag', 'Day')} ${x.day}</b><p>${x.phase}</p></div></div>
  ${pointAt(x.day)}${strip(x.day)}<div class="phnames">${PH.map(([n, d], i) => `<span class="${d < 25 ? 'minor' : ''}" style="flex:${d} 0 0">${d > 13 ? (i === 3 ? `<b>${n}</b>` : n) : ''}</span>`).join('')}</div>
  <p class="next">${t('Ernte voraussichtlich in 35 Tagen, um den 3.\u00a0Februar', 'Harvest expected in 35 days, around 3 February')}</p></div>`
}
const plant = () => {
    const x = PLANTS[0]
    return `${label(x)}<div class="cols two withdraw"><section><h2 style="margin-bottom:12px">${t('Licht heute', 'Light today')}</h2>${lamp(6, 12, 14)}
  <dl class="vals" style="margin-top:24px">${val(t('Temperatur', 'Temperature'), `${num(24.6)} \u00b0C`, 'measured', t('vor 3\u00a0Min.', '3\u00a0min ago'))}${val(t('Luftfeuchte', 'Humidity'), '52 %', 'measured', t('vor 3\u00a0Min.', '3\u00a0min ago'))}${val('VPD', `${num(1.13, 2)} kPa`, 'calc')}${val(t('Wasser im Topf', 'Water in the pot'), t('ca. 30 %', 'about 30 %'), 'sim')}</dl>
  <h2 style="margin-top:18px">${t('Logbuch', 'Log')}</h2><ul class="log"><li><time>${t('27. Dez.', '27 Dec')}</time><div><b>${t('Gegossen, 1,5\u00a0l', 'Watered, 1.5\u00a0l')}</b><br>pH ${num(6.3)}, EC ${num(1.4)}</div></li><li><time>${t('24. Dez.', '24 Dec')}</time><div><b>${t('Untere Bl\u00e4tter entfernt', 'Lower leaves removed')}</b><br>${t('Drei gelbe Bl\u00e4tter, sonst gesund', 'Three yellow leaves, healthy otherwise')}</div></li></ul></section>
  <section class="draw">${plantSvg(x.p, { w: 76, h: 80, potW: 26, label: x.name })}<p>${t('Zeichnung aus den Daten: 72\u00a0cm, Bl\u00fcte, Gesundheit 94\u00a0%', 'Drawn from the data: 72\u00a0cm, flowering, health 94\u00a0%')}</p><div class="acts"><button class="do">${t('Gie\u00dfen', 'Water')}</button><button class="quiet">${t('D\u00fcngen', 'Feed')}</button><button class="quiet">Foto</button><button class="quiet">${t('Mehr', 'More')}</button></div></section></div>`.replace(
        '>Foto<',
        `>${t('Foto', 'Photo')}<`,
    )
}
// Real records from apps/web/data/strains: name, sativa share in percent, flowering in weeks, packet color.
const STRAINS = [
    ['Northern Lights', 5, '7-9', '#CFE0D8'],
    ['Amnesia Haze', 80, '11', '#F0E3A6'],
    ['White Widow', 60, '8-10', '#DDE3EA'],
    ['Blueberry', 20, '7-9', '#CBD3EE'],
    ['Super Lemon Haze', 80, '9-11', '#F4DE82'],
    ['Girl Scout Cookies', 40, '9-10', '#E8D5C0'],
].map(([name, sativa, weeks, color]) => ({
    name,
    color,
    kind: sativa >= 50 ? `${sativa}\u00a0% Sativa` : `${100 - sativa}\u00a0% Indica`,
    time: `${weeks.replace('-', t(' bis ', ' to '))} ${t('Wochen', 'weeks')}`,
    width: 1.3 - (0.7 * sativa) / 100,
}))
const art = (w) =>
    `<svg viewBox="-46 -64 92 76" aria-hidden="true">${leaf(0, 0, 60, 0, GREEN, { n: 7, width: w })}<path d="M0 0v11" stroke="#1F8A54" stroke-width="2.6" stroke-linecap="round"/></svg>`
const packet = () => {
    const s = STRAINS[1]
    return `<div class="cols strain"><div class="packet" style="--pk:${s.color}"><div class="flap"></div><div class="front"><h1>${s.name}</h1><p>${t('Hybride', 'Hybrid')}, ${s.kind}</p><div class="art">${art(s.width)}</div><dl><dt>${t('Bl\u00fcte', 'Flowering')}</dt><dd>${s.time}</dd><dt>${t('Anbau', 'Growing')}</dt><dd>${t('Schwer', 'Difficult')}</dd><dt>${t('Aroma', 'Aroma')}</dt><dd>${t('Zitrone, Erde, Gew\u00fcrze', 'Lemon, earth, spice')}</dd></dl></div></div>
  <section class="back"><h2>${t('R\u00fcckseite', 'Back of the packet')}</h2><table><tr><td>THC</td><td>${t('20 bis 24 %', '20 to 24 %')}</td></tr><tr><td>CBD</td><td>${t('unter 1 %', 'below 1 %')}</td></tr><tr><td>${t('H\u00f6he innen', 'Indoor height')}</td><td>${t('120 bis 210 cm', '120 to 210 cm')}</td></tr><tr><td>${t('Ertrag innen', 'Indoor yield')}</td><td>${t('600 bis 650 g/m\u00b2', '600 to 650 g/m\u00b2')}</td></tr><tr><td>${t('Herkunft', 'Lineage')}</td><td>${t('S\u00fcdostasien \u00d7 Jamaican Haze \u00d7 Afghani/Hawaii', 'Southeast Asian \u00d7 Jamaican Haze \u00d7 Afghani/Hawaiian')}</td></tr></table><p style="margin:-8px 0 20px">${t('Alle Angaben aus der Sortendatenbank der App. Jede Pflanze kann abweichen.', 'All details come from the strain database of the app. Every plant can differ.')}</p><div class="acts" style="position:static"><button class="do">${t('Anbau starten', 'Start growing')}</button><button class="quiet">${t('Merken', 'Save')}</button><button class="quiet">${t('Vergleichen', 'Compare')}</button></div></section></div>`
}
const list = () =>
    `<h1 style="margin-bottom:16px">${t('Sorten', 'Strains')}</h1><input class="find" placeholder="${t('Name, Aroma oder Z\u00fcchter', 'Name, aroma or breeder')}" aria-label="${t('Sorte suchen', 'Search strains')}"><div class="chips"><button class="quiet" aria-pressed="true">${t('Alle', 'All')}</button><button class="quiet">Indica</button><button class="quiet">Sativa</button><button class="quiet">Hybrid</button><button class="quiet">${t('Weitere Filter', 'More filters')}</button></div><div class="shelf">${STRAINS.map((s) => `<button class="mini"><div class="packet" style="--pk:${s.color}"><div class="flap"></div><div class="front"><span class="name">${s.name}</span><div class="art">${art(s.width)}</div><small><b>${s.kind}</b></small><small>${s.time}</small></div></div></button>`).join('')}</div>`
const calc = () => {
    const T1 = 25.5,
        RH = 58,
        svp = (c) => 0.6108 * Math.exp((17.27 * c) / (c + 237.3)),
        vpd = svp(T1 - 2) - (svp(T1) * RH) / 100,
        pos = Math.min(1, vpd / 2)
    const Z = [
            [t('zu feucht', 'too humid'), 0.4],
            [t('S\u00e4mling', 'Seedling'), 0.4],
            [t('Wachstum', 'Vegetative'), 0.4],
            [t('Bl\u00fcte', 'Flowering'), 0.4],
            [t('zu trocken', 'too dry'), 0.4],
        ],
        hit = Math.floor(vpd / 0.4)
    const dial = (n, v) =>
        `<div class="dial"><button aria-label="${n} ${t('senken', 'down')}">\u2212</button><div><small>${n}</small><output>${v}</output></div><button aria-label="${n} ${t('erh\u00f6hen', 'up')}">+</button></div>`
    return `<div class="cols two"><section><h1 style="margin-bottom:18px">${t('Luft im Zelt', 'Air in the tent')}</h1>${dial(t('Temperatur', 'Temperature'), `${num(T1)} \u00b0C`)}${dial(t('Luftfeuchte', 'Humidity'), `${RH} %`)}${dial(t('Blatt k\u00fchler als Luft um', 'Leaf cooler than air by'), `${num(2)} \u00b0C`)}</section>
  <section><div class="verdict"><h2>${t('Passt f\u00fcr das Wachstum', 'Right for vegetative growth')}</h2><p class="big">${num(vpd, 2)} kPa</p><p class="src">${SRC.calc[0]}${t('Berechnet aus deinen Angaben (VPD)', 'Calculated from your input (VPD)')}</p></div>
  <div class="scale"><div class="mark" style="left:${pos * 100}%">${POINT}</div>${Z.map(([, w], i) => `<div class="${i === hit ? 'good' : ''}" style="flex:${w}"></div>`).join('')}</div><div class="phnames">${Z.map(([n, w], i) => `<span style="flex:${w} 0 0;text-align:center;white-space:normal">${i === hit ? `<b>${n}</b>` : n}</span>`).join('')}</div>
  <p class="next">${t('In der Bl\u00fcte w\u00e4ren 1,2 bis 1,6 kPa besser. Daf\u00fcr die Luftfeuchte auf etwa 45 % senken.', 'For flowering, 1.2 to 1.6 kPa would be better. Lower the humidity to about 45 %.')}</p></section></div>`
}
const CASES = [
    ['SEED', t('Samen', 'Seed'), {}],
    ['GERMINATION', t('Keimung', 'Germination'), {}],
    ['SEEDLING', t('S\u00e4mling', 'Seedling'), { height: 9 }],
    ['VEGETATIVE', t('Wachstum', 'Vegetative'), { height: 45, nodes: 5 }],
    ['FLOWERING', t('Bl\u00fcte', 'Flowering'), { height: 72, nodes: 4, ripe: 0.1 }],
    ['HARVEST', t('Ernte', 'Harvest'), { height: 76, nodes: 4, ripe: 1, yellow: 0.5 }],
    ['DRYING', t('Trocknung', 'Drying'), { height: 62, nodes: 4, ripe: 1 }],
    ['CURING', t('Reifung', 'Curing'), {}],
]
const fig = (p, cap, note) => {
    const S = {
        SEED: [34, 22, 9],
        GERMINATION: [34, 20, 9],
        SEEDLING: [22, 16, 11],
        CURING: [46, 42, 20],
    }[p.stage] || [70, 84, 24]
    return `<figure>${plantSvg(p, { w: S[0], h: S[1], potW: S[2], label: cap })}<figcaption><b>${cap}</b><small>${note}</small></figcaption></figure>`
}
const phases = () =>
    `<h1 style="margin-bottom:24px">${t('Die gefaltete Pflanze', 'The folded plant')}</h1><div class="sheet">${CASES.map(([s, n, o]) => fig({ stage: s, ...o }, n, o.height ? `${o.height} cm` : ' ')).join('')}</div><h2 style="margin:34px 0 18px">${t('Dieselbe Pflanze mit zwei Problemen', 'The same plant with two problems')}</h2><div class="sheet">${fig({ stage: 'VEGETATIVE', height: 45, nodes: 5 }, t('Gesund', 'Healthy'), t('Gesundheit 95 %', 'Health 95 %'))}${fig({ stage: 'VEGETATIVE', height: 45, nodes: 5, yellow: 0.75, health: 68 }, t('Stickstoffmangel', 'Nitrogen deficiency'), t('Gelb von unten nach oben', 'Yellow from the bottom up'))}${fig({ stage: 'VEGETATIVE', height: 45, nodes: 5, droop: 0.85, health: 60 }, t('Zu viel Wasser', 'Overwatered'), t('Bl\u00e4tter h\u00e4ngen', 'Leaves hang down'))}</div>`
const alt = () => {
    const E = [
        [
            'r',
            t('Heute', 'Today'),
            t('Gie\u00dfen ist f\u00e4llig', 'Watering is due'),
            `<button class="do" style="margin-top:8px">${t('Gegossen', 'Watered')}</button>`,
        ],
        [
            'l',
            t('27. Dez.', '27 Dec'),
            t('Gegossen, 1,5\u00a0l', 'Watered, 1.5\u00a0l'),
            `pH ${num(6.3)}`,
        ],
        [
            'r',
            t('24. Dez.', '24 Dec'),
            t('Drei Bl\u00e4tter entfernt', 'Three leaves removed'),
            t('Unten gelb', 'Yellow at the bottom'),
        ],
        ['p', t('9. Dez.', '9 Dec'), t('Bl\u00fcte beginnt', 'Flowering starts')],
        [
            'l',
            t('6. Dez.', '6 Dec'),
            t('Licht auf 12\u00a0Stunden', 'Light set to 12\u00a0hours'),
            '',
        ],
        ['r', t('28. Nov.', '28 Nov'), t('Ged\u00fcngt', 'Fed'), `EC ${num(1.2)}`],
        ['p', t('20. Nov.', '20 Nov'), t('Wachstum beginnt', 'Vegetative phase starts')],
    ]
    const mid = (d, i) =>
        `<div class="mid"><svg viewBox="0 0 112 104" preserveAspectRatio="none"><path d="M56 ${i ? 0 : 34}V104" stroke="#4C8B45" stroke-width="${4 + i * 0.8}"/></svg><svg viewBox="0 0 112 104">${i === 0 ? bud(56, 60, 50, 0.25, tone(GREEN, ['#A9D66A', '#3F8F4C'], 0.55)) : ''}${d === 'p' ? '<circle cx="56" cy="52" r="9" fill="var(--page)" stroke="#4C8B45" stroke-width="5"/>' : i ? leaf(56, 58, 48, d === 'l' ? -74 : 74, i === 2 ? YELLOW : GREEN, { n: 3 }) : ''}</svg></div>`
    return `<div class="top" style="margin-bottom:8px"><div><h1>Northern Lights</h1><p style="margin:0">${t('Tag 58, Bl\u00fcte, Tag 21', 'Day 58, flowering, day 21')}</p></div></div><ul class="stem">${E.map(
        ([d, w, b, x], i) => {
            const txt = `<div class="txt ${d === 'l' ? 'l' : ''}"><time>${w}</time>${d === 'p' ? `<span class="phase">${b}</span>` : `<b>${b}</b>${x || ''}`}</div>`
            return `<li>${d === 'l' ? txt : '<div></div>'}${mid(d, i)}${d === 'l' ? '<div></div>' : txt}</li>`
        },
    ).join('')}</ul>`
}
// Direction 2, chosen on 2026-12-30: the log is the plant. Every entry is a leaf, every phase a node.
const GO = tone(GREEN, ['#A9D66A', '#3F8F4C'], 0.55)
const tip = (kind, x, y) =>
    kind === 'bud'
        ? bud(x, y, 40, 0.25, GO)
        : kind === 'done'
          ? `<path d="M${x - 9} ${y}h18" stroke="#4C8B45" stroke-width="5" stroke-linecap="round"/>`
          : leaf(x, y, kind === 'top' ? 34 : 22, 0, GO, { n: kind === 'top' ? 5 : 3 })
const TRUNKS = {
    nl: { tip: 'bud', older: 38, log: ['leaf', 'yellow', 'node', 'leaf', 'leaf'] },
    ah: { tip: 'top', older: 13, log: ['leaf', 'leaf', 'node', 'leaf'] },
    ww: { tip: 'sprout', older: 0, log: ['node', 'leaf'] },
    done: { tip: 'done', older: 64, log: ['node', 'leaf', 'node', 'leaf', 'leaf'] },
}
const trunk = (id) => {
    const { tip: kind, older, log } = TRUNKS[id],
        step = 34,
        top = 46,
        H = top + log.length * step + 26
    const marks = log.map((k, i) => {
        const y = top + 22 + i * step
        return k === 'node'
            ? `<circle cx="55" cy="${y}" r="6.500" fill="var(--page)" stroke="#4C8B45" stroke-width="4"/>`
            : leaf(55, y, 36, i % 2 ? -72 : 72, k === 'yellow' ? YELLOW : GREEN, { n: 3 })
    })
    const foot = older
        ? `<path d="M55 ${H - 12}V${H}" stroke="#4C8B45" stroke-width="5" stroke-dasharray="4 4"/>`
        : seedShape(55, H - 6, 9)
    return `<svg class="trunk" viewBox="0 0 110 ${H}" width="110" height="${H}" aria-hidden="true"><path d="M55 ${top - 6}V${H - 14}" stroke="#4C8B45" stroke-width="4.500"/>${foot}${marks.join('')}${tip(kind, 55, top)}</svg>`
}
const long = STATE === 'long'
const TODAY = [
    {
        id: 'nl',
        name: long ? 'Wohnzimmerfenster Northern Lights Automatic Nr. 2' : 'Northern Lights',
        phase: t('Bl\u00fcte, Tag 21', 'Flowering, day 21', 'Floraison, jour 21'),
        last:
            STATE === 'tapped'
                ? t('Heute gegossen', 'Watered today', "Arros\u00e9e aujourd'hui")
                : t('Vor 3 Tagen gegossen', 'Watered 3 days ago', 'Arros\u00e9e il y a 3 jours'),
        place: t('Gro\u00dfes Zelt', 'Large tent', 'Grande tente'),
        air: [
            'measured',
            `${num(24.6)} \u00b0C`,
            t('vor 3\u00a0Min.', '3\u00a0min ago', 'il y a 3\u00a0min'),
        ],
        need: STATE !== 'quiet',
    },
    {
        id: 'ah',
        name: 'Amnesia Haze',
        phase: t('Wachstum, Tag 15', 'Vegetative, day 15', 'Croissance, jour 15'),
        last: t('Gestern gegossen', 'Watered yesterday', 'Arros\u00e9e hier'),
        place: t('Kleines Zelt', 'Small tent', 'Petite tente'),
        air: null,
        need: STATE !== 'quiet',
    },
    STATE === 'done'
        ? {
              id: 'done',
              name: 'White Widow',
              phase: t('Fertig, 71\u00a0g', 'Finished, 71\u00a0g', 'Termin\u00e9e, 71\u00a0g'),
              last: t(
                  'Seit 12. Dez. im Glas',
                  'In the jar since 12 Dec',
                  'En bocal depuis le 12 d\u00e9c.',
              ),
              place: t('Abgeschlossen', 'Closed', 'Cl\u00f4tur\u00e9e'),
          }
        : {
              id: 'ww',
              name: 'White Widow',
              phase: t('S\u00e4mling, Tag 5', 'Seedling, day 5', 'Semis, jour 5'),
              last: t('Heute fr\u00fch gegossen', 'Watered this morning', 'Arros\u00e9e ce matin'),
              place: t('Kleines Zelt', 'Small tent', 'Petite tente'),
              air: null,
          },
]
const airLine = (x) => {
    if (x.air === undefined) return ''
    if (!x.air) return `<small>${t('Kein Sensor', 'No sensor', 'Pas de capteur')}</small>`
    return `<small class="src">${SRC[x.air[0]][0]}<span>${SRC[x.air[0]][1]} ${x.air[2]}: <b>${x.air[1]}</b></span></small>`
}
const job = (what, why, act, cls = '') =>
    `<li><div><b>${what}</b><span class="${cls}">${why}</span></div><button class="do">${act}</button></li>`
const written = (what, at) =>
    `<li class="written"><div><b>${what}</b><span>${at}</span></div><button class="quiet">${t('R\u00fcckg\u00e4ngig', 'Undo', 'Annuler')}</button></li>`
const jobs = () => {
    if (STATE === 'quiet')
        return `<p class="calm">${t('Heute ist nichts f\u00e4llig. Als N\u00e4chstes: Amnesia Haze d\u00fcngen, am Freitag.', 'Nothing is due today. Next: feed Amnesia Haze, on Friday.', "Rien \u00e0 faire aujourd'hui. Ensuite : fertiliser Amnesia Haze, vendredi.")}</p>`
    const n = TODAY[0].name
    const water =
        STATE === 'tapped'
            ? written(
                  t(`${n} gegossen`, `${n} watered`, `${n} arros\u00e9e`),
                  t(
                      'Im Tagebuch, heute 14:02',
                      'In the log, today 14:02',
                      "Dans le journal, aujourd'hui 14:02",
                  ),
              )
            : job(
                  t(`${n} gie\u00dfen`, `Water ${n}`, `Arroser ${n}`),
                  t('Seit gestern f\u00e4llig', 'Due since yesterday', 'Pr\u00e9vu depuis hier'),
                  t('Gegossen', 'Watered', 'Arros\u00e9e'),
                  'late',
              )
    // A finished plant has no tasks any more.
    const later =
        STATE === 'done'
            ? ''
            : `<p class="later">${t('Sp\u00e4ter: White Widow umtopfen, in 3 Tagen', 'Later: repot White Widow, in 3 days', 'Plus tard : rempoter White Widow, dans 3 jours')}</p>`
    return `<ul>${water}${job(t('Amnesia Haze d\u00fcngen', 'Feed Amnesia Haze', 'Fertiliser Amnesia Haze'), t('Heute, zuletzt vor 7 Tagen', 'Today, last fed 7 days ago', "Aujourd'hui, dernier apport il y a 7 jours"), t('Ged\u00fcngt', 'Fed', 'Fertilis\u00e9e'))}</ul>
  ${later}`
}
const head = {
    quiet: t('Heute ist Ruhe', 'A quiet day', 'Journ\u00e9e calme'),
    tapped: t(
        'Noch eine Aufgabe heute',
        'One more task today',
        "Encore une t\u00e2che aujourd'hui",
    ),
}[STATE]
const log2 = () =>
    STATE === 'empty'
        ? `<section class="first"><div>${`<svg viewBox="0 0 110 120" width="110" height="120" aria-hidden="true"><path d="M55 60V104" stroke="var(--line)" stroke-width="4.500" stroke-dasharray="4 6"/>${seedShape(55, 110, 11)}</svg>`}</div><div><h1>${t('Welche Pflanze willst du begleiten?', 'Which plant do you want to follow?', 'Quelle plante veux-tu suivre ?')}</h1><p>${t('W\u00e4hle eine Sorte. Ab dann wird jeder Eintrag ein Blatt an ihrem Stamm.', 'Choose a strain. From then on every entry becomes a leaf on its stem.', 'Choisis une vari\u00e9t\u00e9. Ensuite, chaque note devient une feuille sur sa tige.')}</p><button class="do">${t('Sorte w\u00e4hlen', 'Choose a strain', 'Choisir une vari\u00e9t\u00e9')}</button></div></section>`
        : `<section class="due jobs"><h1>${head || t('Zwei Aufgaben heute', 'Two tasks today', "Deux t\u00e2ches aujourd'hui")}</h1>${jobs()}</section>
  <section class="row"><div class="jump"><h2>${t('Deine Pflanzen', 'Your plants', 'Tes plantes')}</h2><button class="quiet small">${t('Raum ansehen', 'View the room', "Voir l'espace")}</button></div><p class="key">${t('Jedes Blatt ist ein Eintrag, jeder Ring eine neue Phase.', 'Every leaf is an entry, every ring a new phase.', 'Chaque feuille est une note, chaque anneau une nouvelle phase.')}</p><div class="stand">${TODAY.map((x) => `<button>${trunk(x.id)}<span class="who"><span class="name">${x.name}</span><span>${x.phase}</span><small>${x.last}</small><small>${x.place}</small>${airLine(x)}</span></button>`).join('')}</div></section>`
const entry = (kind, day, what, more = '', o = {}) =>
    `<li class="${kind} ${o.side || ''} ${o.same ? 'same' : ''}"><div class="rail" aria-hidden="true">${
        kind === 'node'
            ? '<i class="ring"></i>'
            : kind === 'tip'
              ? `<svg viewBox="-30 -58 60 62" width="60" height="62">${bud(0, 0, 50, 0.25, GO)}</svg>`
              : `<svg viewBox="-2 -26 48 52" width="48" height="52">${leaf(0, 0, 42, o.lean || 74, kind === 'yellow' ? YELLOW : GREEN, { n: 3 })}</svg>`
    }</div><div class="txt">${o.same ? '' : `<time>${day}</time>`}${kind === 'node' ? `<h3>${what}</h3>` : `<b>${what}</b>`}${more ? `<p>${more}</p>` : ''}${o.act || ''}</div></li>`
const plant2 = () => {
    const src = (k, s) => `<span class="src">${SRC[k][0]}<span>${SRC[k][1]}: ${s}</span></span>`
    const items = [
        entry(
            'tip',
            t('Heute', 'Today', "Aujourd'hui"),
            t(
                'Gie\u00dfen ist seit gestern f\u00e4llig',
                'Watering is due since yesterday',
                "L'arrosage est pr\u00e9vu depuis hier",
            ),
            t(
                'Zuletzt 1,5\u00a0l vor 3 Tagen',
                'Last time 1.5\u00a0l, 3 days ago',
                'Dernier apport : 1,5\u00a0l, il y a 3 jours',
            ),
            { act: `<button class="do">${t('Gegossen', 'Watered', 'Arros\u00e9e')}</button>` },
        ),
        entry(
            'leaf',
            t('27. Dez.', '27 Dec', '27 d\u00e9c.'),
            t('Zwei Fotos', 'Two photos', 'Deux photos'),
            t(
                '19:30, von oben und von der Seite',
                '19:30, from above and from the side',
                '19:30, de dessus et de c\u00f4t\u00e9',
            ),
            {
                side: 'l',
                act: `<button class="quiet small">${t('Fotos ansehen', 'View photos', 'Voir les photos')}</button>`,
            },
        ),
        entry(
            'leaf',
            '',
            t('Gegossen, 1,5\u00a0l', 'Watered, 1.5\u00a0l', 'Arros\u00e9e, 1,5\u00a0l'),
            `${t('8:10', '8:10', '8:10')} ${src('measured', `pH ${num(6.3)}, EC ${num(1.4)}`)}`,
            { same: true, side: 'l', lean: 66 },
        ),
        entry(
            'yellow',
            t('24. Dez.', '24 Dec', '24 d\u00e9c.'),
            t(
                'Drei untere Bl\u00e4tter entfernt',
                'Three lower leaves removed',
                'Trois feuilles du bas retir\u00e9es',
            ),
            t(
                'Auff\u00e4llig: gelb zwischen den Blattadern, die Triebspitzen sehen gesund aus. Beim n\u00e4chsten D\u00fcngen Magnesium pr\u00fcfen.',
                'Noticed: yellow between the veins, the shoot tips look healthy. Check magnesium at the next feeding.',
                "\u00c0 surveiller : jaunissement entre les nervures, l'extr\u00e9mit\u00e9 des pousses para\u00eet saine. V\u00e9rifier le magn\u00e9sium au prochain apport d'engrais.",
            ),
            { side: 'r' },
        ),
        entry(
            'node',
            t('9. Dez.', '9 Dec', '9 d\u00e9c.'),
            t('Bl\u00fcte beginnt', 'Flowering starts', 'D\u00e9but de la floraison'),
            t('Tag 37', 'Day 37', 'Jour 37'),
            { side: 'r' },
        ),
        entry(
            'leaf',
            t('6. Dez.', '6 Dec', '6 d\u00e9c.'),
            t(
                'Licht auf 12\u00a0Stunden gestellt',
                'Light set to 12\u00a0hours',
                'Lumi\u00e8re r\u00e9gl\u00e9e sur 12\u00a0heures',
            ),
            '',
            { side: 'l', lean: 80 },
        ),
        entry(
            'leaf',
            t('28. Nov.', '28 Nov', '28 nov.'),
            t('Ged\u00fcngt', 'Fed', 'Fertilis\u00e9e'),
            src('measured', `EC ${num(1.2)}`),
            { side: 'r' },
        ),
        entry(
            'node',
            t('20. Nov.', '20 Nov', '20 nov.'),
            t('Wachstum beginnt', 'Vegetative phase starts', 'D\u00e9but de la croissance'),
            t('Tag 18', 'Day 18', 'Jour 18'),
            { side: 'r' },
        ),
    ]
    const tools = [
        t('Messwerte', 'Readings', 'Mesures'),
        t('Umgebung', 'Environment', 'Environnement'),
        t('Auswertung', 'Analytics', 'Analyses'),
        t('Alle Fotos', 'All photos', 'Toutes les photos'),
        t('Im Raum zeigen', 'Show in the room', "Voir dans l'espace"),
        t('Aufgaben', 'Tasks', 'T\u00e2ches'),
        t('Planer', 'Planner', 'Planificateur'),
        t('Probleme', 'Problems', 'Probl\u00e8mes'),
        t('Simulation', 'Simulation', 'Simulation'),
        t('KI-Rat', 'AI advice', "Conseil de l'IA"),
        t('Bericht', 'Report', 'Rapport'),
    ]
    const ago = t('vor 3\u00a0Min.', '3\u00a0min ago', 'il y a 3\u00a0min')
    return `<div class="who1"><button class="quiet back1" aria-label="${t('Zur\u00fcck zu den Pflanzen', 'Back to the plants', 'Retour aux plantes')}"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M13 3 6 10l7 7" fill="none" stroke="currentColor" stroke-width="2.6"/></svg></button><div><h1>Northern Lights</h1><p>${t('Bl\u00fcte, Tag 21. Insgesamt Tag 58. Gro\u00dfes Zelt', 'Flowering, day 21. Day 58 overall. Large tent', 'Floraison, jour 21. Jour 58 au total. Grande tente')}</p></div></div>
  <p class="brief"><b>${num(24.6)} \u00b0C</b> <b>52 %</b> <b>VPD ${num(1.13, 2)} kPa</b><span class="src">${SRC.measured[0]}<span>${SRC.measured[1]} ${ago}, ${t('VPD berechnet', 'VPD calculated', 'VPD calcul\u00e9')}</span></span></p>
  <div class="both"><section class="chron"><div class="jump"><h2>${t('Tagebuch', 'Log', 'Journal')}</h2><button class="quiet small">${t('Datum suchen', 'Find a date', 'Par date')}</button><button class="quiet small">${t('Filtern', 'Filter', 'Filtrer')}</button></div><ol class="stem2">${items.join('')}</ol><button class="quiet older">${t('38 \u00e4ltere Eintr\u00e4ge zeigen', 'Show 38 older entries', 'Afficher 38 notes plus anciennes')}</button></section>
  <aside class="nowcol"><h2>${t('Jetzt', 'Now', 'Maintenant')}</h2><dl class="vals">${val(t('Temperatur', 'Temperature', 'Temp\u00e9rature'), `${num(24.6)} \u00b0C`, 'measured', ago)}${val(t('Luftfeuchte', 'Humidity', 'Humidit\u00e9'), '52 %', 'measured', ago)}${val('VPD', `${num(1.13, 2)} kPa`, 'calc')}${val(t('Wasser im Topf', 'Water in the pot', 'Eau dans le pot'), t('ca. 30 %', 'about 30 %', 'env. 30 %'), 'sim')}</dl><h2 class="lt">${t('Licht heute', 'Light today', "Lumi\u00e8re aujourd'hui")}</h2>${lamp(6, 12, 14)}<h2 class="lt">${t('Mehr zu dieser Pflanze', 'More about this plant', 'Plus sur cette plante')}</h2><ul class="tools">${tools.map((n) => `<li><button>${n}</button></li>`).join('')}</ul></aside></div>
  <div class="add"><button class="do">${t('Eintrag schreiben', 'Write an entry', '\u00c9crire une note')}</button><button class="quiet">${t('Foto', 'Photo', 'Photo')}</button></div>`
}
// The room: the same places a second time, seen from above and, on request, in 3D.
// Places 1 and 3 carry the same name on purpose, place 2 is free.
const PLACES = [
    {
        name: 'Northern Lights',
        phase: t('Bl\u00fcte, Tag 21', 'Flowering, day 21', 'Floraison, jour 21'),
        last: t('Vor 3 Tagen gegossen', 'Watered 3 days ago', 'Arros\u00e9e il y a 3 jours'),
        size: 46,
        p: PLANTS[0].p,
    },
    null,
    {
        name: 'Northern Lights',
        phase: t('Wachstum, Tag 15', 'Vegetative, day 15', 'Croissance, jour 15'),
        last: t('Gestern ged\u00fcngt', 'Fed yesterday', 'Fertilis\u00e9e hier'),
        size: 34,
        p: PLANTS[1].p,
    },
]
const PICKED = 2
const FREE = t('Frei', 'Free', 'Libre')
/** A plant from above: the fan of the logo all the way round, younger leaves on top. */
const fromAbove = (x, y, size, flower) => {
    const ring = (n, l, turn, colors) =>
        Array.from({ length: n }, (_, i) =>
            leaf(x, y, l, turn + (i * 360) / n, colors, { n: 5, width: 0.9 }),
        ).join('')
    const top = flower ? bud(x, y + size * 0.16, size * 0.5, 0.25, GO) : ''
    return ring(6, size, 0, GREEN) + ring(5, size * 0.62, 30, GO) + top
}
const placeSign = (x, y, n, picked) =>
    `<g class="sign ${picked ? 'on' : ''}"><rect x="${x - 15}" y="${y - 15}" width="30" height="30" rx="4"/><text x="${x}" y="${y + 6.5}" text-anchor="middle">${n}</text></g>`
const above = () =>
    `<svg class="plan" viewBox="7 7 346 186" aria-hidden="true"><path class="floor" d="M8 8h344v184H8z"/><path class="door" d="M150 192h60"/>${PLACES.map(
        (x, i) => {
            const cx = 70 + i * 110
            const on = i === PICKED
            return `<circle class="spot ${on ? 'on' : ''} ${x ? '' : 'free'}" cx="${cx}" cy="92" r="50"/>${x ? fromAbove(cx, 92, x.size, i === 0) : ''}${placeSign(cx, 166, i + 1, on)}`
        },
    ).join('')}</svg>`
/** The floor of the room in metres, seen by a camera in front of it, a little to the right. */
const ROOM = { x: 1.75, back: -0.75, front: 1.05, high: 1.45 }
const project = (x, y, z) => {
    const [turn, tilt, far, scale] = [0.24, 0.52, 7, 88]
    const side = x * Math.cos(turn) - z * Math.sin(turn)
    const near = x * Math.sin(turn) + z * Math.cos(turn)
    const k = far / (far - (y * Math.sin(tilt) + near * Math.cos(tilt)))
    const up = y * Math.cos(tilt) - near * Math.sin(tilt)
    return { x: 180 + side * scale * k, y: 158 - up * scale * k, k }
}
const shape = (points) =>
    `M${points
        .map((at) => project(...at))
        .map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`)
        .join('L')}z`
const ringAt = (x, r) =>
    shape(
        Array.from({ length: 36 }, (_, i) => {
            const a = (i * Math.PI) / 18
            return [x + r * Math.cos(a), 0, r * Math.sin(a)]
        }),
    )
/** What the 3D view shows after opening: calm, matt, from the front at an angle, at rest. */
const inDepth = () => {
    const { x: w, back, front, high } = ROOM
    const wall = shape([
        [-w, 0, back],
        [-w, high, back],
        [w, high, back],
        [w, 0, back],
    ])
    const side = shape([
        [-w, 0, back],
        [-w, high, back],
        [-w, high, front],
        [-w, 0, front],
    ])
    const floor = shape([
        [-w, 0, back],
        [w, 0, back],
        [w, 0, front],
        [-w, 0, front],
    ])
    const places = PLACES.map((x, i) => {
        const at = (i - 1) * 1.12
        const { x: cx, y: cy, k } = project(at, 0, 0)
        const on = i === PICKED
        const mark = project(at, 0, 0.74)
        const body = x
            ? `<g transform="translate(${cx} ${cy - 13 * k}) scale(${k})">${pot(24)}${drawPlant({ ...x.p, height: x.p.height * 1.08 })}</g>`
            : ''
        return `<path class="spot ${on ? 'on' : ''} ${x ? '' : 'free'}" d="${ringAt(at, 0.42)}"/>${body}${placeSign(mark.x, mark.y, i + 1, on)}`
    })
    // The picture is cut to the room itself, so that no corner is lost at any width.
    const corners = [-w, w].flatMap((x) =>
        [
            [0, back],
            [0, front],
            [high, back],
            [high, front],
        ].map(([y, z]) => project(x, y, z)),
    )
    const xs = corners.map(({ x }) => x)
    const ys = corners.map(({ y }) => y)
    const [left, up] = [Math.min(...xs) - 3, Math.min(...ys) - 3]
    const view = [left, up, Math.max(...xs) + 3 - left, Math.max(...ys) + 3 - up]
    return `<svg class="plan deep" viewBox="${view.map((n) => n.toFixed(1)).join(' ')}" aria-hidden="true"><path class="wall" d="${side}"/><path class="wall" d="${wall}"/><path class="floor" d="${floor}"/>${places.join('')}</svg>`
}
const room = () => {
    const turn = (d) =>
        `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`
    const steer = [
        [
            turn('M12 2v8M22 10c0 4-4 7-10 7-4 0-7-1.5-9-4M3 19.5v-7h7'),
            t('Nach links drehen', 'Turn left', 'Tourner \u00e0 gauche'),
        ],
        [
            turn('M12 2v8M2 10c0 4 4 7 10 7 4 0 7-1.5 9-4M21 19.5v-7h-7'),
            t('Nach rechts drehen', 'Turn right', 'Tourner \u00e0 droite'),
        ],
        [turn('M12 4v16M4 12h16'), t('N\u00e4her', 'Closer', 'Plus pr\u00e8s')],
        [turn('M4 12h16'), t('Weiter weg', 'Farther', 'Plus loin')],
    ]
    const arrows = steer.map(([i, n]) => `<button class="quiet" aria-label="${n}">${i}</button>`)
    const failed = `<p class="fail" role="status">${t('Die 3D-Ansicht l\u00e4sst sich auf diesem Ger\u00e4t gerade nicht zeichnen. Die Pl\u00e4tze und Tageb\u00fccher sind vollst\u00e4ndig da.', 'This device cannot draw the 3D view right now. All places and logs are here.', "Cet appareil ne peut pas dessiner la vue 3D pour l'instant. Toutes les places et tous les journaux sont l\u00e0.")}</p>`
    // The first button changes the view and stays in its place in all states.
    const bigger = `<button class="quiet" aria-label="${t('Vollbild', 'Full screen', 'Plein \u00e9cran')}">${turn('M9 3H3v6M15 3h6v6M9 21H3v-6M15 21h6v-6')}</button>`
    const tools = {
        day: `<button class="quiet">${t('In 3D \u00f6ffnen', 'Open in 3D', 'Ouvrir en 3D')}</button>`,
        fail: `<button class="quiet">${t('Noch einmal versuchen', 'Try again', 'R\u00e9essayer')}</button>`,
        '3d': `<button class="quiet">${t('Von oben zeigen', 'Show from above', 'Vue de dessus')}</button><button class="quiet">${t('Zur\u00fccksetzen', 'Reset', 'R\u00e9initialiser')}</button><div class="steer">${arrows.join('')}${bigger}</div>`,
        full: `<button class="quiet">${t('Vollbild beenden', 'Exit full screen', 'Quitter le plein \u00e9cran')}</button><button class="quiet">${t('Zur\u00fccksetzen', 'Reset', 'R\u00e9initialiser')}</button><div class="steer">${arrows.join('')}</div>`,
    }
    const place = (x, i) => {
        const on = i === PICKED
        const n = `<span class="no">${i + 1}</span>`
        if (!x)
            return `<li class="free">${n}<span><b>${FREE}</b></span><button class="quiet small">${t('Pflanze anlegen', 'Add a plant', 'Ajouter une plante')}</button></li>`
        return `<li class="${on ? 'on' : ''}"><button class="pick" aria-pressed="${on}">${n}<span><b>${x.name}</b><span>${x.phase}</span><span>${x.last}</span></span></button>${on ? `<button class="do">${t('Zum Tagebuch', 'Open the log', 'Ouvrir le journal')}</button>` : ''}</li>`
    }
    // The same three signs as everywhere: nobody may take a simulated value for a measurement.
    const air = `<h2>${t('Luft im Raum', 'Air in the room', "L'air de l'espace")}</h2><dl class="vals">${val(
        t('Temperatur', 'Temperature', 'Temp\u00e9rature'),
        t('etwa 24,6\u00a0\u00b0C', 'about 24.6\u00a0\u00b0C', 'environ 24,6\u00a0\u00b0C'),
        'sim',
    )}${val(t('Feuchte', 'Humidity', 'Humidit\u00e9'), t('etwa 58\u00a0%', 'about 58%', 'environ 58\u00a0%'), 'sim')}${val(
        t('VPD', 'VPD', 'DPV'),
        t('1,1 kPa, passt', '1.1 kPa, good', '1,1 kPa, bon'),
        'calc',
        t('aus beiden Werten', 'from both values', 'avec ces deux valeurs'),
    )}</dl>`
    const deep = STATE === '3d' || STATE === 'full'
    return `<div class="who1"><button class="quiet back1" aria-label="${t('Zur\u00fcck zu den Pflanzen', 'Back to the plants', 'Retour aux plantes')}"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M13 3 6 10l7 7" fill="none" stroke="currentColor" stroke-width="2.6"/></svg></button><div><h1>${t('Dein Raum', 'Your room', 'Ton espace')}</h1><p>${t('Zwei Pflanzen, ein Platz frei', 'Two plants, one place free', 'Deux plantes, une place libre')}</p></div></div>
  <div class="room ${STATE === 'full' ? 'full' : ''}"><section>${deep ? inDepth() : above()}<p class="key">${t('Eine Zeichnung der Pl\u00e4tze, keine Messung.', 'A drawing of the places, not a measurement.', 'Un dessin des places, pas une mesure.')}</p>${STATE === 'fail' ? failed : ''}<div class="viewtools">${tools[STATE] ?? tools.day}</div></section>
  <section><h2>${t('Pl\u00e4tze', 'Places', 'Places')}</h2><ol class="places">${PLACES.map(place).join('')}</ol></section><section class="air">${air}</section></div>`
}
const VIEWS = new Map(
    Object.entries({
        today,
        plant,
        packet,
        list,
        calc,
        phases,
        alt,
        log: log2,
        stem: plant2,
        room,
    }),
)
const draw = VIEWS.get(V)
const content =
    typeof draw === 'function'
        ? draw()
        : t('Diese Ansicht gibt es nicht.', 'There is no such view.')
const icon = {
    today: `<g transform="translate(13 25)">${leaf(0, 0, 21, 0, ['currentColor', 'currentColor'], { n: 5 })}</g>`,
    list: '<path d="M5 3h16v20H5zM5 8h16" fill="none" stroke="currentColor" stroke-width="2.4"/>',
    tool: '<path d="M3 6h20M3 13h20M3 20h20M8 3v6M17 10v6M11 17v6" stroke="currentColor" stroke-width="2.6"/>',
    know: '<path d="M13 6C9 3 5 3 2 4v17c4-1 7 0 11 3 4-3 7-4 11-3V4c-3-1-7-1-11 2zM13 6v18" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    more: '<circle cx="5" cy="13" r="2.6" fill="currentColor"/><circle cx="13" cy="13" r="2.6" fill="currentColor"/><circle cx="21" cy="13" r="2.6" fill="currentColor"/>',
}
const cur = {
    today: 0,
    plant: 0,
    alt: 0,
    phases: 0,
    log: 0,
    stem: 0,
    room: 0,
    list: 1,
    packet: 1,
    calc: 2,
}[V]
const NAV = [
    ['today', t('Pflanzen', 'Plants', 'Plantes')],
    ['list', t('Sorten', 'Strains', 'Vari\u00e9t\u00e9s')],
    ['tool', t('Ausr\u00fcstung', 'Equipment', 'Mat\u00e9riel')],
    ['know', t('Wissen', 'Knowledge', 'Savoir')],
    ['more', t('Mehr', 'More', 'Plus')],
]
document.body.innerHTML = `<main class="app">${V === 'log' ? `<div class="top day">${LOGO}<p>${t('Mittwoch, 30. Dezember', 'Wednesday, 30 December', 'Mercredi 30 d\u00e9cembre')}</p></div>` : ''}${V === 'today' ? `<div class="top">${LOGO}<h1>${t('Pflanzen', 'Plants')}</h1><p>${t('Mi., 30. Dezember', 'Wed, 30 December')}</p></div>` : ''}${content}</main><nav aria-label="${t('Hauptnavigation', 'Main navigation')}">${NAV.map(([i, n], k) => `<button ${k === cur ? 'aria-current="page"' : ''}><svg viewBox="0 0 26 26" aria-hidden="true">${icon[i]}</svg>${n}</button>`).join('')}</nav>`
