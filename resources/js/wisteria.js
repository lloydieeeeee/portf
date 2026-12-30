import '../css/wisteria.css';

const GROUND = 650;

// Original lines written for this site. The blooms are spelled from them.
const LINES = [
    'keep me close when the sky breaks',
    'i would stay through every storm',
    'let me be the place you rest',
    'all my quiet belongs to you',
    'hold on to me, i am yours tonight',
];
// Words the storm tears loose
const STORM_WORDS = ['yours', 'stay', 'hold on', 'keep me', 'always', 'come back', 'closer', 'tonight', 'do not let go', 'my love', 'here', 'still yours'];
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
try { Object.assign(state, JSON.parse(localStorage.getItem('portfolio-wisteria-v2')) || {}); } catch (e) { /* storage blocked */ }
if (!SEASONS[state.season]) state.season = 'spring';
const dark = () => state.night || state.storm;

function applyTheme() {
    const [paper, accent, line] = THEMES[state.season][dark() ? 'night' : 'day'];
    const vars = {
        paper: state.storm ? `color-mix(in srgb, ${paper} 80%, #1d2638)` : paper,
        accent, line,
        ink: dark() ? '#F2EFF7' : '#242321',
        muted: dark() ? '#B4AEC3' : '#6B665F',
    };
    Object.entries(vars).forEach(([name, value]) => document.documentElement.style.setProperty(`--color-${name}`, value));
    document.documentElement.style.colorScheme = dark() ? 'dark' : 'light';
    try { localStorage.setItem('portfolio-wisteria-v2', JSON.stringify(state)); } catch (e) { /* storage blocked */ }
}

function makeScene() {
    const root = document.createElement('div');
    root.innerHTML = `
        <canvas class="wisteria-sky" aria-hidden="true"></canvas>
        <canvas class="wisteria-weather" aria-hidden="true"></canvas>
        <div class="wisteria-dock">
            <div class="wisteria-menu" id="wisteria-menu" hidden>
                <button type="button" data-season="spring">Spring</button>
                <button type="button" data-season="summer">Summer</button>
                <button type="button" data-season="autumn">Autumn</button>
                <button type="button" data-season="winter">Winter</button>
                <button type="button" data-toggle="night"></button>
                <button type="button" data-toggle="storm"></button>
            </div>
            <button type="button" class="wisteria-seed" aria-expanded="false" aria-controls="wisteria-menu" aria-label="Change the season and weather">❀</button>
        </div>`;
    document.body.appendChild(root);
    return root;
}

function init(root) {
    const cv = root.querySelector('.wisteria-sky');
    const g = cv.getContext('2d');
    const front = root.querySelector('.wisteria-weather');
    const f2 = front.getContext('2d');
    const stage = document.querySelector('[data-wisteria-stage]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const small = innerWidth < 700;
    const letters = LINES.join('').replace(/[^a-z]/g, '');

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
    const flyers = Array.from({ length: small ? 420 : 900 }, () => ({ a: R(0, 6.28), r: R(40, 560), y: R(80, 720), speed: R(0.5, 1.7), s: R(7, 15), phase: R(0, 6.28), c: R(0, 9) | 0 }));
    const rain = Array.from({ length: small ? 480 : 1300 }, () => ({ x: R(), y: R(), v: R(0.8, 1.7), l: R(18, 46) }));
    const fireflies = Array.from({ length: 36 }, () => ({ x: R(100, 800), y: R(280, 660), phase: R(0, 6.28), speed: R(0.2, 0.7) }));

    /* ---------- hanging flower clusters, pre-drawn per season ---------- */
    let sprites = [];
    function buildSprites(season) {
        seed = 500;
        const colors = !dark() && season === 'winter'
            ? ['#3f4f7d', '#53699a', '#6d85b5', '#8aa1cb', '#a9bcdd']
            : !dark() && season === 'spring'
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
            if (n % 3 === 0 && season !== 'winter') {
                const line = LINES[(n / 3) % LINES.length];
                for (let i = 0; i < line.length && 10 + i * 8 < len; i++) put(x, line[i], colors[4 - (n % 2)], 40, 10 + i * 8, 11);
            }
            return { image: c, height: len + 24 };
        });
    }

    /* ---------- state and controls ---------- */
    let night = state.night ? 1 : 0, power = 0, yaw = 0, spin = 0, cos = 1, sin = 0;
    buildSprites(state.season);

    const menu = root.querySelector('.wisteria-menu');
    const seedButton = root.querySelector('.wisteria-seed');
    function refreshButtons() {
        root.querySelectorAll('[data-season]').forEach(b => b.setAttribute('aria-pressed', b.dataset.season === state.season));
        root.querySelector('[data-toggle="night"]').textContent = state.night ? '☾ Night' : '☀ Day';
        root.querySelector('[data-toggle="storm"]').textContent = state.storm ? 'Clear sky' : 'Storm';
    }
    function openMenu(open) {
        menu.hidden = !open;
        seedButton.setAttribute('aria-expanded', open);
    }
    root.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b === seedButton) { openMenu(menu.hidden); return; }
        if (b.dataset.season) state.season = b.dataset.season;
        if (b.dataset.toggle) state[b.dataset.toggle] = !state[b.dataset.toggle];
        if (b.dataset.toggle === 'storm' && state.storm) { nextBolt = time + 0.8; openMenu(false); }
        applyTheme();
        buildSprites(state.season);
        refreshButtons();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') openMenu(false); });
    refreshButtons();

    // Drag sideways on empty space in the hero to turn the tree.
    let dragX = null;
    const hero = stage && stage.closest('section');
    if (hero) {
        hero.classList.add('wisteria-hero');
        hero.addEventListener('pointerdown', e => {
            if (e.target.closest('a, button, p, h1')) return;
            dragX = e.clientX; spin = 0;
        });
        addEventListener('pointermove', e => {
            if (dragX === null) return;
            const dx = e.clientX - dragX;
            dragX = e.clientX; yaw += dx * 0.007; spin = dx * 0.3;
        });
        ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { dragX = null; }));
    }

    let width = 0, height = 0, dpr = 1;
    function resize() {
        dpr = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5);
        width = innerWidth; height = innerHeight;
        [cv, front].forEach(c => { c.width = width * dpr; c.height = height * dpr; });
    }
    addEventListener('resize', resize);
    resize();

    const gale = Array.from({ length: small ? 22 : 55 }, (_, i) => ({
        x: R(), y: R(), depth: R(0.25, 1), phase: R(0, 6.28), turn: R(-2, 2), word: STORM_WORDS[i % STORM_WORDS.length],
    }));
    const funnel = Array.from({ length: small ? 40 : 90 }, (_, i) => ({
        a: R(0, 6.28), h: R(0, 1), speed: R(0.7, 1.4), word: i % 3 ? letters[i % letters.length] : STORM_WORDS[i % STORM_WORDS.length],
    }));

    // Words ripped off the tree, spiralling around it like a tornado
    function drawFunnel(t, dt) {
        g.textAlign = 'center'; g.textBaseline = 'middle';
        for (const w of funnel) {
            w.a += dt * w.speed * 3.4;
            w.h = (w.h + dt * w.speed * 0.14) % 1;
            const radius = 90 + w.h * 420 + Math.sin(t * 2 + w.a) * 30;
            const x = 450 + Math.cos(w.a) * radius, y = GROUND - w.h * 620 + Math.sin(w.a) * radius * 0.22;
            const near = (Math.sin(w.a) + 1) / 2;
            g.globalAlpha = power * (0.3 + near * 0.7) * Math.sin(w.h * Math.PI);
            g.font = `bold ${12 + near * 20}px monospace`;
            g.fillStyle = near > 0.6 ? '#f1eaff' : '#a98cff';
            g.fillText(w.word, x, y);
        }
        g.globalAlpha = 1;
    }

    // Big words and wind streaks blasting across the whole screen
    function drawGale(t, dt, gust, strength) {
        f2.setTransform(dpr, 0, 0, dpr, 0, 0);
        f2.lineWidth = 1.5;
        for (let i = 0; i < 16; i++) {
            const x = ((t * (900 + i * 70) + i * 517) % (width + 700)) - 350;
            const y = ((i * 0.618) % 1) * height + Math.sin(t * 2 + i) * 30;
            f2.strokeStyle = `rgba(210,220,255,${0.16 * power})`;
            f2.beginPath(); f2.moveTo(x, y); f2.quadraticCurveTo(x + 130, y - 34, x + 280, y + 16); f2.stroke();
        }
        f2.textAlign = 'center'; f2.textBaseline = 'middle';
        for (const [i, w] of gale.entries()) {
            w.x += dt * (0.25 + w.depth * 0.75) * (1.2 + gust * 0.5);
            w.y += dt * Math.sin(t * 2.5 + w.phase) * 0.22;
            if (w.x > 1.2) { w.x = -0.2; w.y = R(0.05, 0.95); }
            // fewer and fainter words once you are reading the page
            if (strength < 0.5 && i % 5) continue;
            const size = 10 + w.depth * w.depth * (small ? 30 : 48);
            f2.save();
            f2.translate(w.x * width, w.y * height);
            f2.rotate(Math.sin(t * w.turn * 2 + w.phase) * 0.55);
            f2.font = `bold ${size}px "Space Grotesk", monospace`;
            // faint trail behind each word
            f2.fillStyle = '#b79cff';
            f2.globalAlpha = power * 0.16 * (0.3 + strength * 0.7); f2.fillText(w.word, -size * 1.1, size * 0.15);
            f2.fillStyle = flash > 0.3 ? '#ffffff' : '#e4d8ff';
            f2.globalAlpha = power * (0.25 + w.depth * 0.45) * (0.3 + strength * 0.7); f2.fillText(w.word, 0, 0);
            f2.restore();
        }
        f2.globalAlpha = 1;
    }

    function project(x, y, z) {
        const dx = x - 450, rx = dx * cos - z * sin, rz = dx * sin + z * cos, k = 1100 / (1100 + rz);
        return [450 + rx * k, 420 + (y - 420) * k, k, rz];
    }

    /* ---------- animation ---------- */
    let time = 0, last = 0, flash = 0, nextBolt = 2, bolt = [], quake = 0;

    function frame(now) {
        requestAnimationFrame(frame);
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
        f2.setTransform(dpr, 0, 0, dpr, 0, 0);
        f2.clearRect(0, 0, width, height);

        // sky over the whole page
        const sky = g.createLinearGradient(0, 0, 0, height);
        const top = state.storm ? '8,12,28' : state.night ? '28,18,70'
            : { spring: '150,190,240', summer: '110,190,230', autumn: '236,170,110', winter: '150,175,215' }[state.season];
        sky.addColorStop(0, `rgba(${top},${state.storm ? 0.95 : 0.5})`);
        sky.addColorStop(1, `rgba(${top},${state.storm ? 0.25 : 0})`);
        g.fillStyle = sky; g.fillRect(0, 0, width, height);

        if (!state.storm) {
            if (state.night) for (const star of stars) {
                g.globalAlpha = 0.25 + 0.75 * Math.pow(Math.sin(t * 1.3 + star.phase) * 0.5 + 0.5, 3);
                put(g, star.s > 11 ? '✦' : '·', '#f1ecff', ((star.x + 500) / 1900) * width, ((star.y + 60) / 520) * height * 0.8, star.s * 1.2);
            }
            g.globalAlpha = 1;
            const orbX = width * 0.92, orbY = 110;
            g.fillStyle = state.night ? '#d9d2f5' : '#f0b84a';
            g.beginPath(); g.arc(orbX, orbY, 24, 0, 6.29); g.fill();
            if (state.night) { g.fillStyle = '#1c1540'; g.beginPath(); g.arc(orbX + 11, orbY - 8, 20, 0, 6.29); g.fill(); }
        }

        // rolling storm clouds
        if (power > 0.02) for (let i = 0; i < 22; i++) {
            const radius = width * (0.14 + (i % 4) * 0.04);
            const x = ((i * 0.137 * width + t * (30 + (i % 5) * 18)) % (width + radius * 2)) - radius;
            const y = (i % 3) * height * 0.07 - 20 + Math.sin(t * 0.7 + i) * 12;
            const cloud = g.createRadialGradient(x, y, 0, x, y, radius);
            const lit = 40 + flash * 170;
            cloud.addColorStop(0, `rgba(${lit},${lit + 4},${lit + 28},${0.75 * power})`);
            cloud.addColorStop(1, 'rgba(20,22,40,0)');
            g.fillStyle = cloud; g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
        }

        // lines drifting across the sky like vines
        g.font = '13px monospace'; g.textBaseline = 'middle';
        g.fillStyle = dark() ? 'rgba(190,175,255,.16)' : 'rgba(90,60,150,.13)';
        LINES.forEach((line, i) => {
            const span = width + 420;
            const x = ((i * 390 + t * (12 + power * 160)) % span) - 320;
            g.fillText(line, x, height * (0.12 + i * 0.19) + Math.sin(t * 0.6 + i * 2) * 14);
        });

        // lightning
        flash *= Math.exp(-dt * 5);
        quake *= Math.exp(-dt * 3);
        if (state.storm && !reduced.matches && t > nextBolt) {
            nextBolt = t + R(2, 4.5); flash = 1; quake = 1.8;
            document.querySelector('main')?.animate(
                [0, -9, 8, -6, 4, -2, 0].map(v => ({ transform: `translate(${v}px, ${-v / 2}px)` })),
                { duration: 480, easing: 'ease-out' });
            let x = R(0.1, 0.9) * width;
            const main = [[x, -20]];
            for (let y = 30; y < height * 0.85; y += 45) main.push([x += R(-42, 42), y]);
            bolt = [main];
            for (let b = 0; b < 3; b++) {
                let [bx, by] = main[R(2, main.length - 3) | 0];
                const side = b % 2 ? 1 : -1, branch = [[bx, by]];
                for (let i = 0; i < 5; i++) branch.push([bx += side * R(12, 44), by += R(14, 40)]);
                bolt.push(branch);
            }
        }
        if (flash > 0.02) {
            g.fillStyle = `rgba(185,190,255,${flash * 0.32})`; g.fillRect(0, 0, width, height);
            [[14, 0.18], [6, 0.4], [2.2, 1]].forEach(([size, alpha]) => {
                g.strokeStyle = `rgba(230,232,255,${flash * alpha})`;
                bolt.forEach((path, i) => {
                    g.lineWidth = i ? size * 0.5 : size;
                    g.beginPath(); path.forEach(p => g.lineTo(p[0], p[1])); g.stroke();
                });
            });
        }

        // where the tree stands: beside the headline first, then behind the page
        const box = stage && stage.getBoundingClientRect();
        let cx = width / 2, cyPos = height * 0.55, fade = 0.14, fit = Math.min(width / 760, height / 700);
        if (box) {
            const bottom = box.bottom + scrollY;
            const away = clamp((scrollY - Math.max(0, bottom - height)) / (height * 0.55), 0, 1);
            const homeX = box.left + box.width / 2;
            const homeY = Math.max(box.top + box.height / 2, height * 0.52);
            const homeFit = width >= 1024 ? Math.min(height / 660, width * 0.56 / 760) : Math.min(box.width / 640, box.height / 620);
            cx = homeX + (width / 2 - homeX) * away;
            cyPos = homeY + (height * 0.55 - homeY) * away;
            fit = homeFit + (fit - homeFit) * away;
            fade = 1 - away * (dark() ? 0.82 : 0.86);
        }
        const shake = reduced.matches ? 0 : power * 8 + quake * 16;
        g.setTransform(dpr * fit, 0, 0, dpr * fit,
            dpr * (cx - 450 * fit + Math.sin(t * 31) * shake),
            dpr * (cyPos - 390 * fit + Math.sin(t * 47) * shake * 0.6));
        const alpha = value => { g.globalAlpha = value * fade; };
        alpha(1);

        for (const p of grass) {
            if (p.x < 130 || p.x > 770 || p.y > GROUND + 50) continue;
            const sway = Math.sin(t * (1.3 + power * 5) + p.x * 0.018 + p.phase * 0.3) * (2 + power * 5) + power * 12;
            put(g, p.ch, season.grass[p.shade], p.x + sway, p.y, p.s);
        }

        const lean = y => power * Math.pow(clamp((GROUND - y) / 480, 0, 1), 2) * (78 + gust * 66);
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
            const bend = Math.sin(t * 1.2 + r.phase) * 0.09 + power * (1.15 + gust * 0.6 + Math.sin(t * 6 + r.phase * 3) * 0.3);
            const part = sprite.height / SLICES, size = r.size * k;
            let x = px + lean(r.y), y = py;
            alpha(clamp(0.9 - depth / 600, 0.5, 1));
            for (let i = 0; i < SLICES; i++) {
                const angle = bend * (0.4 + (i / SLICES) * 0.9);
                g.save(); g.translate(x, y); g.rotate(-angle);
                g.drawImage(sprite.image, 0, i * part * 2, 160, part * 2, -40 * size, 0, 80 * size, part * size + 1);
                g.restore();
                x += Math.sin(angle) * part * size; y += Math.cos(angle) * part * size;
            }
        }
        alpha(1);

        // petals, leaves or snow
        const active = Math.round((winter ? 0.6 : 0.18) * flyers.length + power * flyers.length * (winter ? 0.4 : 0.82));
        for (let i = 0; i < active; i++) {
            const p = flyers[i];
            p.a += dt * p.speed * (0.12 + power * (3.2 + gust * 1.6)) * (300 / (p.r + 120));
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
            g.globalAlpha = fade * glow * (0.4 + 0.6 * Math.sin(t * 3 + f.phase) ** 2);
            put(g, '•', '#ffe9a0', f.x + Math.sin(t * f.speed + f.phase) * 60, f.y + Math.cos(t * f.speed * 1.7 + f.phase) * 30, 14);
        }
        g.globalAlpha = 1;

        // driving rain (or blizzard) behind and in front of the page
        if (power > 0.05) {
            const layer = (ctx, from, to, color, thick, speed, stretch) => {
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = thick; ctx.beginPath();
                for (let i = from; i < to; i++) {
                    const d = rain[i];
                    d.y += d.v * dt * speed * (winter ? 0.35 : 1);
                    d.x += d.v * dt * speed * (0.55 + gust * 0.25) * (winter ? 0.8 : 1);
                    if (d.y > 1.05) d.y -= 1.1;
                    if (d.x > 1.05) d.x -= 1.1;
                    const x = d.x * width, y = d.y * height;
                    if (winter) { ctx.moveTo(x + thick * 2, y); ctx.arc(x, y, thick * 1.6, 0, 6.29); continue; }
                    ctx.moveTo(x, y);
                    ctx.lineTo(x + d.l * stretch * (0.55 + gust * 0.2), y + d.l * stretch);
                }
                if (winter) ctx.fill(); else ctx.stroke();
            };
            const split = (rain.length * 0.86) | 0;
            layer(g, 0, split, `rgba(160,185,255,${0.45 * power})`, 1, 1.5, 1);
            layer(f2, split, rain.length, `rgba(205,218,255,${0.28 * power})`, 1.8, 2.3, 1.7);
            for (let i = 0; i < (small ? 30 : 90); i++) {
                const p = flyers[i];
                const x = ((p.a * 260 + t * (420 + p.speed * 260)) % (width + 200)) - 100;
                const y = ((p.y / 720) * height + Math.sin(t * 3 + p.phase) * 60 + t * 40) % height;
                f2.globalAlpha = 0.65 * power;
                put(f2, winter ? '❄' : state.season === 'autumn' ? '♣' : '✿', season.fall[p.c % season.fall.length], x, y, p.s * 1.8);
            }
            f2.globalAlpha = 1;
            if (!reduced.matches) {
                g.setTransform(dpr * fit, 0, 0, dpr * fit, dpr * (cx - 450 * fit), dpr * (cyPos - 390 * fit));
                g.save(); g.globalCompositeOperation = 'source-over';
                const before = power; power *= fade; drawFunnel(t, dt); power = before;
                g.restore();
                drawGale(t, dt, gust, clamp((fade - 0.18) / 0.82, 0, 1));
            }
        }
    }

    requestAnimationFrame(frame);
}

function start() {
    // An older wisteria.blade.php may still be on the page: turn it into the empty stage.
    const old = document.querySelector('[data-wisteria]');
    if (old) {
        old.replaceChildren();
        old.removeAttribute('data-wisteria');
        old.className = 'wisteria-stage';
        old.setAttribute('data-wisteria-stage', '');
    }
    applyTheme();
    init(makeScene());
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
else start();