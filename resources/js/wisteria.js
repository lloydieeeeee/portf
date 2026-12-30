import '../css/wisteria.css';

const W = 900, H = 760, GROUND = 650;
const SEASONS = {
    spring: { bloom: ['#4a249c', '#6a35cc', '#8a55ea', '#ab7dff', '#d3bcff'], leaf: ['#3f8f55', '#5fb46b', '#8fd185'], grass: ['#2f7a4a', '#4a9c5c', '#74bd6f'], strands: 170, leaves: 800, fall: ['#b791ff', '#d3bcff', '#f1e8ff'] },
    summer: { bloom: ['#3d2a94', '#5540bd', '#7560d8', '#9a89ea', '#c3b8fa'], leaf: ['#1f6b3a', '#2f8a46', '#55ad55'], grass: ['#24733a', '#389647', '#62b852'], strands: 75, leaves: 2100, fall: ['#7fc56b', '#c3b8fa'] },
    autumn: { bloom: ['#7a3b12', '#a95a17', '#cc7f1f', '#e8a62f', '#f7cc5c'], leaf: ['#a5471b', '#d17a1f', '#e8b43a'], grass: ['#7a5a26', '#a07a32', '#c29b47'], strands: 100, leaves: 1100, fall: ['#d17a1f', '#e8b43a', '#b8501f'] },
    winter: { bloom: ['#5f6f9e', '#7f92bd', '#a3b5d8', '#c9d7ee', '#f4f8ff'], leaf: ['#c9d7ee', '#e8f0ff', '#ffffff'], grass: ['#8fa3c4', '#bccbe3', '#e6eefb'], strands: 55, leaves: 160, fall: ['#ffffff', '#e8f0ff'] },
};

/* ---------- site theme: applies to every page ---------- */
const THEMES = {
    //        day: paper, accent, line          night: paper, accent, line
    spring: { day: ['#F7F5F0', '#B84E2B', '#DCD7CE'], night: ['#15121F', '#E8906C', '#352E47'] },
    summer: { day: ['#F3F6EE', '#2F7A4B', '#D3DCCB'], night: ['#0F1714', '#70CB8C', '#263A30'] },
    autumn: { day: ['#F9F1E4', '#9E5314', '#E3D3BB'], night: ['#1B1310', '#E8A24A', '#41302A'] },
    winter: { day: ['#F1F4F9', '#3A5F99', '#D2DAE6'], night: ['#0E1320', '#93B6F0', '#28334A'] },
};
const state = { season: 'spring', night: false, storm: false };
try { Object.assign(state, JSON.parse(localStorage.getItem('portfolio-wisteria')) || {}); } catch (e) { /* storage blocked */ }
if (!SEASONS[state.season]) state.season = 'spring';

function applyTheme() {
    const [paper, accent, line] = THEMES[state.season][state.night ? 'night' : 'day'];
    const vars = {
        paper: state.storm ? `color-mix(in srgb, ${paper} 90%, #6b7488)` : paper,
        accent, line,
        ink: state.night ? '#F2EFF7' : '#242321',
        muted: state.night ? '#ABA4BA' : '#6B665F',
    };
    Object.entries(vars).forEach(([name, value]) => document.documentElement.style.setProperty(`--color-${name}`, value));
    document.documentElement.style.colorScheme = state.night ? 'dark' : 'light';
    try { localStorage.setItem('portfolio-wisteria', JSON.stringify(state)); } catch (e) { /* storage blocked */ }
}

function startWeather() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.createElement('canvas');
    cv.className = 'wisteria-weather';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    const g = cv.getContext('2d');
    const bits = Array.from({ length: innerWidth < 700 ? 60 : 130 }, () => ({ x: Math.random(), y: Math.random(), v: 0.5 + Math.random(), p: Math.random() * 6.28 }));
    let last = performance.now();
    requestAnimationFrame(function draw(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        const w = innerWidth, h = innerHeight;
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        g.clearRect(0, 0, w, h);
        const winter = state.season === 'winter', rain = state.storm && !winter;
        const colors = winter ? (state.night ? ['#ffffff'] : ['#8aa3cc']) : SEASONS[state.season].fall;
        const count = state.storm || winter ? bits.length : Math.ceil(bits.length / 6);
        g.font = '14px monospace';
        g.strokeStyle = state.night ? 'rgba(190,205,255,.35)' : 'rgba(70,90,130,.3)';
        for (let i = 0; i < count; i++) {
            const b = bits[i];
            b.y += dt * b.v * (rain ? 1.1 : state.storm ? 0.3 : 0.07);
            b.x += dt * (state.storm ? b.v * (rain ? 0.35 : 0.5) : Math.sin(now / 900 + b.p) * 0.02);
            if (b.y > 1.03) b.y = -0.03;
            if (b.x > 1.03) b.x = -0.03;
            const x = b.x * w, y = b.y * h;
            if (rain && i % 3) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y + 18); g.stroke(); continue; }
            g.globalAlpha = 0.6;
            g.fillStyle = colors[i % colors.length];
            g.fillText(winter ? '*' : state.season === 'autumn' ? '♣' : '✿', x, y);
            g.globalAlpha = 1;
        }
        requestAnimationFrame(draw);
    });
}

function init(root) {
    const cv = root.querySelector('canvas');
    const g = cv.getContext('2d');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const small = innerWidth < 700;
    const letters = (root.dataset.words || 'turning ideas into experiences').toLowerCase().replace(/[^a-z]/g, '') || 'wisteria';

    let seed = 11;
    const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
    const pick = list => list[R(0, list.length) | 0];
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;

    // Characters are drawn once, then reused as images.
    const cache = new Map();
    function glyph(ch, color) {
        const key = ch + color;
        if (!cache.has(key)) {
            const c = document.createElement('canvas');
            c.width = c.height = 32;
            const x = c.getContext('2d');
            x.font = 'bold 27px monospace';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillStyle = color;
            x.fillText(ch, 16, 17);
            cache.set(key, c);
        }
        return cache.get(key);
    }
    const put = (ctx, ch, color, x, y, s) => ctx.drawImage(glyph(ch, color), x - s / 2, y - s / 2, s, s);

    /* ---------- tree shape ---------- */
    const bezier = (p, t) => {
        const u = 1 - t;
        return [0, 1, 2].map(i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]);
    };
    const wood = [], anchors = [];
    function limb(path, w0, w1, count, twist, hang) {
        for (let i = 0; i < count; i++) {
            const t = R(), [x, y, z] = bezier(path, t), w = w0 + (w1 - w0) * t;
            const side = R(-1, 1);
            const wave = Math.sin(t * 19 + twist + side * 2) * w * 0.25;
            const shade = clamp(Math.floor(2 - side * 1.6 + Math.sin(t * 40 + side * 6)), 0, 3);
            wood.push({ x: x + side * w + wave, y: y + R(-w, w) * 0.4, z: z + R(-w, w), t, color: ['#3a2630', '#5a3f4a', '#7d5d68', '#a2848a'][shade], ch: pick('|/\\()){'), s: R(8, 13) });
        }
        if (hang) {
            for (let i = 0; i < hang; i++) {
                const [x, y, z] = bezier(path, R(0.3, 1));
                anchors.push({ x: x + R(-28, 28), y: y + R(-22, 26), z: z + R(-45, 45) });
            }
        }
    }
    // twisted trunk and roots
    limb([[438, GROUND, 0], [520, 560, 10], [380, 500, -10], [446, 400, 0]], 34, 17, 900, 0, 0);
    limb([[470, GROUND, 8], [390, 560, -10], [500, 490, 12], [456, 400, 0]], 20, 10, 500, 3, 0);
    [-95, -45, 55, 105].forEach((dx, i) => limb([[450, 615, 0], [450 + dx * 0.3, 640, 0], [450 + dx * 0.7, 640, 0], [450 + dx, GROUND + 14, (i % 2 ? 60 : -60)]], 12, 2, 110, i, 0));
    // main branches: [end x, end y, end z]
    [[120, 320, 10], [200, 230, -130], [300, 170, 120], [450, 140, -60], [590, 175, 130], [710, 235, -120], [785, 330, 20], [360, 260, 180], [560, 270, -180]].forEach(([x, y, z], i) => {
        const dx = x - 450;
        limb([[450, 420, 0], [450 + dx * 0.12, 270, z * 0.2], [450 + dx * 0.55, y - 70, z * 0.7], [x, y, z]], 13, 3, 270, i, 19);
    });
    const strands = anchors.map(a => ({ ...a, sprite: R(0, 24) | 0, size: R(0.7, 1.15), phase: R(0, 6.28), bend: 0 }));
    strands.sort(() => R(-1, 1));
    const leaves = Array.from({ length: small ? 1300 : 2100 }, () => {
        const a = anchors[R(0, anchors.length) | 0];
        return { x: a.x + R(-42, 42), y: a.y + R(-38, 24), z: a.z + R(-40, 40), shade: R(0, 3) | 0, ch: pick('vw<>^♣'), s: R(9, 14), phase: R(0, 6.28) };
    });
    const grass = Array.from({ length: small ? 800 : 1500 }, () => {
        const d = Math.pow(R(), 0.8);
        return { x: R(-350, 1250), y: GROUND - 8 + d * 130, d, shade: R(0, 3) | 0, ch: pick('/\\|,;"'), s: 8 + d * 10, phase: R(0, 6.28) };
    }).sort((a, b) => a.y - b.y);
    const stars = Array.from({ length: 110 }, () => ({ x: R(-500, 1400), y: R(-60, 460), phase: R(0, 6.28), s: R(5, 13) }));
    const flyers = Array.from({ length: small ? 260 : 520 }, () => ({ a: R(0, 6.28), r: R(40, 560), y: R(80, 720), speed: R(0.5, 1.7), s: R(7, 15), phase: R(0, 6.28), c: R(0, 9) | 0 }));
    const fireflies = Array.from({ length: 36 }, () => ({ x: R(100, 800), y: R(280, 660), phase: R(0, 6.28), speed: R(0.2, 0.7) }));

    /* ---------- hanging flower clusters, pre-drawn per season ---------- */
    let sprites = [];
    function buildSprites(season) {
        seed = 500;
        const colors = !state.night && season === 'winter'
            ? ['#3f4f7d', '#53699a', '#6d85b5', '#8aa1cb', '#a9bcdd']
            : !state.night && season === 'spring'
                ? ['#3b1d86', '#5124ad', '#6a35cc', '#8550e6', '#9d6ff5']
                : SEASONS[season].bloom;
        sprites = Array.from({ length: 24 }, (_, n) => {
            const c = document.createElement('canvas');
            const len = R(95, 235), width = R(15, 27);
            c.width = 80 * 2; c.height = (len + 24) * 2;
            const x = c.getContext('2d');
            x.scale(2, 2);
            let next = n * 5;
            for (let y = 6; y < len; y += 5.2) {
                const t = y / len;
                const spread = width * Math.sin(Math.min(1, t * 2.6 + 0.25) * Math.PI / 2) * (1 - t * 0.88);
                const count = Math.ceil(spread / 2.3) + 1;
                for (let i = 0; i < count; i++) {
                    const side = R(-1, 1);
                    const shade = clamp(Math.floor(1.6 - side * 1.1 + t * 1.5 + R(-1, 1)), 0, 4);
                    const ch = season === 'winter' ? pick('*·+\'❄') : t > 0.86 ? pick('.\':*') : letters[next++ % letters.length];
                    put(x, ch, colors[shade], 40 + side * spread, y + R(-4, 4), R(8, 12.5) * (1 - t * 0.3));
                }
            }
            return { image: c, height: len + 24 };
        });
    }

    /* ---------- state and controls ---------- */
    let night = state.night ? 1 : 0, power = 0, yaw = 0, spin = 0, cos = 1, sin = 0;
    buildSprites(state.season);

    function refreshButtons() {
        root.querySelectorAll('[data-season]').forEach(b => b.setAttribute('aria-pressed', b.dataset.season === state.season));
        root.querySelector('[data-toggle="night"]').textContent = state.night ? '☾ Night' : '☀ Day';
        root.querySelector('[data-toggle="storm"]').textContent = state.storm ? '⚡ Storm' : '❀ Calm';
    }
    root.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.season) state.season = b.dataset.season;
        if (b.dataset.toggle) state[b.dataset.toggle] = !state[b.dataset.toggle];
        if (!b.dataset.toggle || b.dataset.toggle === 'night') buildSprites(state.season);
        applyTheme();
        refreshButtons();
    });
    refreshButtons();

    // Sideways drag turns the tree. Vertical swipes still scroll the page.
    let dragX = null;
    cv.addEventListener('pointerdown', e => { dragX = e.clientX; spin = 0; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => {
        if (dragX === null) return;
        const dx = e.clientX - dragX;
        dragX = e.clientX; yaw += dx * 0.007; spin = dx * 0.3;
    });
    ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { dragX = null; }));
    cv.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') yaw -= 0.15;
        if (e.key === 'ArrowRight') yaw += 0.15;
    });

    let width = 0, height = 0, scale = 1, dpr = 1;
    new ResizeObserver(() => {
        dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
        width = cv.clientWidth; height = cv.clientHeight;
        cv.width = width * dpr; cv.height = height * dpr;
        scale = Math.min(width / 720, height / 640);
    }).observe(cv);

    function project(x, y, z) {
        const dx = x - 450, rx = dx * cos - z * sin, rz = dx * sin + z * cos, k = 1100 / (1100 + rz);
        return [450 + rx * k, 420 + (y - 420) * k, k, rz];
    }

    /* ---------- animation ---------- */
    let time = 0, last = 0, flash = 0, nextBolt = 2, bolt = [], frameId = 0, visible = false;

    function frame(now) {
        frameId = requestAnimationFrame(frame);
        const slow = reduced.matches ? 0.25 : 1;
        const dt = Math.min(0.05, (now - last) / 1000 || 0.016) * slow;
        last = now; time += dt;
        const t = time, season = SEASONS[state.season], winter = state.season === 'winter';
        night += ((state.night ? 1 : 0) - night) * Math.min(1, dt * 2);
        power += ((state.storm ? 1 : 0) - power) * Math.min(1, dt * 1.6);
        if (dragX === null) { yaw += spin * dt * 0.2 + dt * 0.04; spin *= Math.exp(-dt * 2); }
        cos = Math.cos(yaw); sin = Math.sin(yaw);
        const gust = Math.sin(t * 0.9) * 0.5 + Math.sin(t * 2.3) * 0.3 + Math.sin(t * 5.1) * 0.2;

        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, width, height);

        // soft rings and a sun or moon, echoing the site's line style
        const styles = getComputedStyle(document.documentElement);
        g.strokeStyle = styles.getPropertyValue('--color-accent');
        g.globalAlpha = 0.22; g.lineWidth = 1;
        g.beginPath(); g.arc(width / 2, height / 2, width * 0.47, 0, 6.29); g.setLineDash([3, 5]); g.stroke(); g.setLineDash([]);
        g.globalAlpha = 1 - power * 0.8;
        const orbX = width * 0.84, orbY = height * 0.14;
        g.fillStyle = state.night ? '#d9d2f5' : '#f0b84a';
        g.beginPath(); g.arc(orbX, orbY, 16, 0, 6.29); g.fill();
        if (state.night) { g.fillStyle = styles.getPropertyValue('--color-paper'); g.beginPath(); g.arc(orbX + 8, orbY - 5, 14, 0, 6.29); g.fill(); }
        g.globalAlpha = 1;

        // lightning
        flash *= Math.exp(-dt * 6);
        if (state.storm && !winter && !reduced.matches && t > nextBolt) {
            nextBolt = t + R(5, 10); flash = 1;
            let x = R(0.15, 0.85) * width; bolt = [[x, -10]];
            for (let y = 30; y < height * 0.6; y += 40) bolt.push([x += R(-30, 30), y]);
        }
        if (flash > 0.02) {
            g.strokeStyle = state.night ? `rgba(245,240,255,${flash})` : `rgba(110,90,200,${flash})`; g.lineWidth = 2.5; g.beginPath();
            bolt.forEach(p => g.lineTo(p[0], p[1])); g.stroke();
        }

        // scene
        const s = scale;
        g.setTransform(dpr * s, 0, 0, dpr * s, dpr * (width / 2 - 450 * s), dpr * (height / 2 - 400 * s));

        for (const star of stars) {
            g.globalAlpha = night * (1 - power) * (0.3 + 0.7 * Math.pow(Math.sin(t * 1.3 + star.phase) * 0.5 + 0.5, 3));
            if (g.globalAlpha > 0.02) put(g, star.s > 11 ? '✦' : '·', '#f1ecff', star.x, star.y, star.s * 1.4);
        }
        g.globalAlpha = 1;

        for (const p of grass) {
            if (p.x < 180 || p.x > 720 || p.y > GROUND + 45) continue;
            const sway = Math.sin(t * (1.3 + power * 5) + p.x * 0.018 + p.phase * 0.3) * (2 + power * 5) + power * 12;
            put(g, p.ch, season.grass[p.shade], p.x + sway, p.y, p.s);
        }

        const lean = y => power * Math.pow(clamp((GROUND - y) / 480, 0, 1), 2) * (26 + gust * 18);
        for (const p of wood) {
            const q = project(p.x, p.y, p.z);
            put(g, p.ch, p.color, q[0] + lean(p.y), q[1], p.s * q[2]);
            if (winter && p.t > 0.4 && p.s > 12) put(g, '▪', '#f4f8ff', q[0] + lean(p.y), q[1] - 7, 7);
        }

        const leafCount = Math.min(season.leaves, leaves.length);
        for (let i = 0; i < leafCount; i++) {
            const p = leaves[i], q = project(p.x, p.y, p.z);
            put(g, p.ch, season.leaf[p.shade], q[0] + lean(p.y) + Math.sin(t * (1.6 + power * 11) + p.phase) * (1.5 + power * 5), q[1], p.s * q[2]);
        }

        // flower clusters, far ones first, each bent in slices so it curves
        const placed = strands.slice(0, season.strands).map(r => [r, project(r.x, r.y, r.z)]).sort((a, b) => b[1][3] - a[1][3]);
        const SLICES = 7;
        for (const [r, [px, py, k, depth]] of placed) {
            const sprite = sprites[r.sprite];
            const bend = Math.sin(t * 1.2 + r.phase) * 0.09 + power * (0.8 + gust * 0.4 + Math.sin(t * 4.5 + r.phase * 3) * 0.18);
            const part = sprite.height / SLICES, size = r.size * k;
            let x = px + lean(r.y), y = py;
            g.globalAlpha = clamp(0.9 - depth / 600, 0.5, 1);
            for (let i = 0; i < SLICES; i++) {
                const angle = bend * (0.4 + (i / SLICES) * 0.9);
                g.save(); g.translate(x, y); g.rotate(-angle);
                g.drawImage(sprite.image, 0, i * part * 2, 160, part * 2, -40 * size, 0, 80 * size, part * size + 1);
                g.restore();
                x += Math.sin(angle) * part * size; y += Math.cos(angle) * part * size;
            }
        }
        g.globalAlpha = 1;

        // petals, leaves or snow
        const active = Math.round((winter ? 0.6 : 0.18) * flyers.length + power * flyers.length * (winter ? 0.4 : 0.82));
        for (let i = 0; i < active; i++) {
            const p = flyers[i];
            p.a += dt * p.speed * (0.12 + power * (1.9 + gust)) * (300 / (p.r + 120));
            p.y += dt * (p.speed * 30 + power * Math.sin(t * 2 + p.phase) * 90);
            p.r = clamp(p.r + dt * Math.sin(t * 0.8 + p.phase) * 60 * power, 40, 600);
            if (p.y > GROUND + 60) p.y = winter ? -40 : R(160, 380);
            const q = project(450 + Math.cos(p.a) * p.r, p.y, Math.sin(p.a) * p.r * 0.7);
            const ch = winter ? (p.c % 3 ? '·' : '❄') : state.season === 'autumn' ? '♣' : p.c % 2 ? '✿' : '*';
            put(g, ch, season.fall[p.c % season.fall.length], q[0], q[1], p.s * q[2]);
        }

        // fireflies on calm nights
        const glow = night * (1 - power) * (winter ? 0 : 1);
        if (glow > 0.02) for (const f of fireflies) {
            g.globalAlpha = glow * (0.4 + 0.6 * Math.sin(t * 3 + f.phase) ** 2);
            put(g, '•', '#ffe9a0', f.x + Math.sin(t * f.speed + f.phase) * 60, f.y + Math.cos(t * f.speed * 1.7 + f.phase) * 30, 14);
        }
        g.globalAlpha = 1;

    }

    // Only animate while the section is on screen.
    new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !visible) { visible = true; last = performance.now(); frameId = requestAnimationFrame(frame); }
        if (!entry.isIntersecting && visible) { visible = false; cancelAnimationFrame(frameId); }
    }).observe(root);
}

function start() {
    applyTheme();
    startWeather();
    document.querySelectorAll('[data-wisteria]').forEach(init);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
else start();