// Pure, GitHub-safe animated SVG generators for Mepher's Cyberpunk Pixel Studio profile.
// No external fonts, scripts, or images — renders identically on github.com and locally.

export function escapeXml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function truncate(str, max = 38) {
  const clean = String(str || "").replace(/\s+/g, " ").trim();
  return clean.length > max ? clean.slice(0, max - 1) + "…" : clean;
}

// Compact 5x5 pixel bitmap font for crisp retro signage & stat numerals
const PIXEL_FONT = {
  A: ["01110", "10001", "11111", "10001", "10001"],
  B: ["11110", "10001", "11110", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "11110", "10000", "11111"],
  F: ["11111", "10000", "11110", "10000", "10000"],
  G: ["01111", "10000", "10011", "10001", "01111"],
  H: ["10001", "10001", "11111", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "11100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001"],
  O: ["01110", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "11110", "10000", "10000"],
  Q: ["01110", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "11110", "10010", "10001"],
  S: ["01111", "10000", "01110", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10101", "11011", "10001"],
  X: ["10001", "01010", "00100", "01010", "10001"],
  Y: ["10001", "01010", "00100", "00100", "00100"],
  Z: ["11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10011", "10101", "11001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00110", "01000", "11111"],
  "3": ["11110", "00001", "01110", "00001", "11110"],
  "4": ["10010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "11110"],
  "6": ["01110", "10000", "11110", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "00100"],
  "8": ["01110", "10001", "01110", "10001", "01110"],
  "9": ["01110", "10001", "01111", "00001", "01110"],
  " ": ["000", "000", "000", "000", "000"],
  "+": ["000", "010", "111", "010", "000"],
  "-": ["000", "000", "111", "000", "000"],
  ".": ["0", "0", "0", "0", "1"],
  "K": ["10001", "10010", "11100", "10010", "10001"],
  "M": ["10001", "11011", "10101", "10001", "10001"],
};

function renderPixelText(text, x, y, pixelSize, color, gap = 1) {
  const upper = String(text).toUpperCase();
  let cursorX = x;
  const rects = [];
  for (const ch of upper) {
    const glyph = PIXEL_FONT[ch] || PIXEL_FONT[" "];
    const cols = glyph[0].length;
    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < cols; c++) {
        if (glyph[r][c] === "1") {
          rects.push(
            `<rect x="${cursorX + c * pixelSize}" y="${y + r * pixelSize}" width="${pixelSize}" height="${pixelSize}" fill="${color}"/>`
          );
        }
      }
    }
    cursorX += (cols + gap) * pixelSize;
  }
  return { svg: rects.join(""), width: Math.max(0, cursorX - x - gap * pixelSize) };
}

function measurePixelTextWidth(text, pixelSize, gap = 1) {
  const upper = String(text).toUpperCase();
  let w = 0;
  for (let i = 0; i < upper.length; i++) {
    const glyph = PIXEL_FONT[upper[i]] || PIXEL_FONT[" "];
    w += glyph[0].length * pixelSize;
    if (i < upper.length - 1) w += gap * pixelSize;
  }
  return w;
}

function getWeatherVisual(code = 0, isDay = 1) {
  const c = Number(code);
  if (c === 0) return { type: "clear", label: isDay ? "CLEAR" : "CLEAR NIGHT" };
  if (c === 1) return { type: "partly", label: "MOSTLY CLEAR" };
  if (c === 2) return { type: "cloudy", label: "PARTLY CLOUDY" };
  if (c === 3) return { type: "overcast", label: "OVERCAST" };
  if (c === 45 || c === 48) return { type: "fog", label: "FOGGY" };
  if (c >= 51 && c <= 57) return { type: "drizzle", label: "DRIZZLE" };
  if (c >= 61 && c <= 67) return { type: "rain", label: "RAIN" };
  if (c >= 80 && c <= 82) return { type: "rain", label: "SHOWERS" };
  if (c >= 71 && c <= 77) return { type: "rain", label: "CHILLY" };
  if (c >= 95 && c <= 99) return { type: "storm", label: "STORM" };
  return { type: "partly", label: "CLEAR" };
}

function getSkyPalette(hour, weatherType) {
  // Cyberpunk midnight-purple harmonious skies for dawn, day, sunset, night
  const stormy = weatherType === "rain" || weatherType === "storm" || weatherType === "overcast";
  if (hour >= 5 && hour < 7) {
    return { top: "#2e1065", mid: "#7e22ce", bot: "#f472b6", sun: true, stars: false, lampOpacity: 0.45, mode: "dawn" };
  }
  if (hour >= 7 && hour < 17) {
    if (stormy) {
      return { top: "#1e1b4b", mid: "#312e81", bot: "#475569", sun: false, stars: false, lampOpacity: 0.55, mode: "day-storm" };
    }
    return { top: "#1d4ed8", mid: "#38bdf8", bot: "#a5f3fc", sun: true, stars: false, lampOpacity: 0.22, mode: "day" };
  }
  if (hour >= 17 && hour < 19) {
    return { top: "#1e1b4b", mid: "#86198f", bot: "#fb7185", sun: true, stars: true, lampOpacity: 0.55, mode: "sunset" };
  }
  return { top: "#09061a", mid: "#151033", bot: "#2e1b5b", sun: false, stars: true, lampOpacity: 0.85, mode: "night" };
}

function renderBooks(books, t) {
  // Top shelf (y=158): up to 5 vertical books (room for Wi-Fi router at x=744..778)
  const shelf1 = books.slice(0, 5);
  let x = 624;
  const parts = [];
  shelf1.forEach((b, idx) => {
    const w = 15 + (idx % 2) * 3;
    const h = 32 + ((idx * 7) % 10);
    const y = 158 - h;
    const col = b.color || t.cyan;
    const delay = ((idx * 0.65) % 4).toFixed(2);
    parts.push(`<g class="book" style="animation-delay:${delay}s">`);
    parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${col}" opacity="0.92"/>`);
    parts.push(`<rect x="${x + 2}" y="${y + 5}" width="${w - 4}" height="3" fill="#0d0a1a" opacity="0.35"/>`);
    parts.push(`<rect x="${x + 2}" y="${158 - 7}" width="${w - 4}" height="2" fill="#f8fafc" opacity="0.45"/>`);
    parts.push(`<rect x="${x}" y="${y}" width="2" height="${h}" fill="#f8fafc" opacity="0.22"/>`);
    parts.push(`<rect class="book-glint" style="animation-delay:${delay}s" x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="1" fill="#f8fafc" opacity="0"/>`);
    parts.push(`</g>`);
    x += w + 4;
  });

  // Bottom shelf (y=218): full cozy mix of stacked books, mini succulent, retro trophy, polaroid & leaning books
  const row2 = `
    <!-- Horizontal stack of 3 notebooks -->
    <g transform="translate(626, 198)">
      <rect x="0" y="13" width="42" height="7" rx="1" fill="#a78bfa"/>
      <rect x="2" y="15" width="36" height="3" fill="#f8fafc" opacity="0.28"/>
      <rect x="3" y="6" width="38" height="7" rx="1" fill="${t.cyan}"/>
      <rect x="5" y="8" width="32" height="3" fill="#0d0a1a" opacity="0.28"/>
      <rect x="1" y="0" width="35" height="6" rx="1" fill="${t.magenta}"/>
      <rect x="3" y="2" width="29" height="2" fill="#f8fafc" opacity="0.32"/>
    </g>

    <!-- Glowing mini pixel lava lamp / orb -->
    <g transform="translate(680, 186)">
      <rect x="3" y="26" width="12" height="6" rx="1" fill="#475569"/>
      <rect x="4" y="6" width="10" height="20" rx="4" fill="#1e1b4b" stroke="${t.cyan}" stroke-width="0.9"/>
      <circle cx="9" cy="14" r="3" fill="${t.magenta}" class="pulse"/>
      <circle cx="9" cy="21" r="2.2" fill="${t.cyanBright}" class="pulse" style="animation-delay:0.8s"/>
      <rect x="5" y="2" width="8" height="4" rx="1" fill="#64748b"/>
    </g>

    <!-- Mini framed Polaroid photo -->
    <g transform="translate(708, 188)">
      <rect x="0" y="0" width="24" height="30" rx="1" fill="#e2e8f0" transform="rotate(-4 12 15)"/>
      <rect x="3" y="3" width="18" height="17" fill="#312e81" transform="rotate(-4 12 15)"/>
      <circle cx="15" cy="9" r="3" fill="#fbbf24" transform="rotate(-4 12 15)"/>
      <rect x="3" y="14" width="18" height="6" fill="#be185d" opacity="0.7" transform="rotate(-4 12 15)"/>
    </g>

    <!-- Pair of leaning books against right side -->
    <g transform="translate(740, 184)">
      <rect x="0" y="4" width="11" height="30" rx="1" fill="#fbbf24" transform="rotate(-10 5 34)"/>
      <rect x="2" y="10" width="7" height="2" fill="#0d0a1a" opacity="0.35" transform="rotate(-10 5 34)"/>
      <rect x="14" y="0" width="12" height="34" rx="1" fill="#4ade80"/>
      <rect x="16" y="6" width="8" height="3" fill="#0d0a1a" opacity="0.35"/>
      <rect x="16" y="26" width="8" height="2" fill="#f8fafc" opacity="0.45"/>
      <rect x="27" y="6" width="8" height="28" rx="1" fill="${t.cyan}"/>
      <rect x="29" y="11" width="4" height="2" fill="#0d0a1a" opacity="0.35"/>
    </g>
  `;

  return parts.join("") + row2;
}

export function renderStudioSvg(config, data) {
  const t = config.theme;
  const { hour, minute } = data.localTime;
  const weather = getWeatherVisual(data.weather.code, data.weather.isDay);
  const sky = getSkyPalette(hour, weather.type);
  const tempText = data.weather.temp != null ? `${Math.round(data.weather.temp)}°C` : "--°C";
  const cityShort = (config.weather.shortLabel || config.weather.city || "LOCAL").toUpperCase();

  // Clock hand angles
  const minuteAngle = minute * 6;
  const hourAngle = ((hour % 12) + minute / 60) * 30;

  // Nameplate pixel text centered in plaque
  const plateText = config.headline || config.name.toUpperCase();
  const pxSize = plateText.length > 16 ? 3 : 4;
  const textW = measurePixelTextWidth(plateText, pxSize, 1);
  const plateW = Math.max(250, textW + 44);
  const plateX = Math.round(420 - plateW / 2);
  const plateY = 34;
  const namePixel = renderPixelText(
    plateText,
    Math.round(plateX + (plateW - textW) / 2),
    plateY + 12,
    pxSize,
    t.cyanBright,
    1
  );

  // Monitor terminal lines
  const commitLines = (data.recentCommits || []).slice(0, 3);
  const terminalLines =
    commitLines.length > 0
      ? commitLines.map((c) => truncate(`${c.sha} ${c.msg}`, 34))
      : ["status: fy cse // learning", "focus: building cool stuff", "no recent public commits"];

  // Weather elements inside window clip (x:62..218, y:62..210)
  const starsSvg = sky.stars
    ? [
        [78, 82], [102, 74], [128, 96], [156, 78], [184, 88], [204, 74],
        [88, 118], [144, 114], [176, 122], [198, 108],
      ]
        .map(
          ([sx, sy], i) =>
            `<rect class="twinkle twinkle-${i % 3}" x="${sx}" y="${sy}" width="3" height="3" fill="${i % 2 === 0 ? "#f8fafc" : t.cyanBright}"/>`
        )
        .join("")
    : "";

  const celestialSvg = sky.sun
    ? sky.mode === "sunset"
      ? `<g>
           <rect x="166" y="138" width="28" height="28" fill="#fb7185" opacity="0.35"/>
           <rect x="170" y="142" width="20" height="20" fill="#fbbf24"/>
         </g>`
      : `<g>
           <rect x="172" y="76" width="26" height="26" fill="${t.amber}" opacity="0.28"/>
           <rect x="176" y="80" width="18" height="18" fill="${t.amber}"/>
         </g>`
    : `<g>
         <rect x="174" y="80" width="18" height="18" fill="#e2e8f0"/>
         <rect x="180" y="78" width="14" height="14" fill="${sky.top}"/>
       </g>`;

  const showClouds =
    weather.type === "partly" ||
    weather.type === "cloudy" ||
    weather.type === "overcast" ||
    weather.type === "drizzle" ||
    weather.type === "rain" ||
    weather.type === "storm";

  const cloudColor =
    weather.type === "storm"
      ? "#334155"
      : weather.type === "rain" || weather.type === "overcast"
      ? "#475569"
      : "#cbd5e1";

  const cloudsSvg = showClouds
    ? `<g class="cloud-drift">
         <rect x="74" y="88" width="44" height="10" fill="${cloudColor}"/>
         <rect x="82" y="80" width="26" height="10" fill="${cloudColor}"/>
         <rect x="148" y="106" width="52" height="10" fill="${cloudColor}" opacity="0.88"/>
         <rect x="158" y="98" width="30" height="10" fill="${cloudColor}" opacity="0.88"/>
       </g>`
    : "";

  const fogSvg =
    weather.type === "fog"
      ? `<g class="fog-drift" opacity="0.45">
           <rect x="64" y="110" width="150" height="8" fill="#94a3b8"/>
           <rect x="64" y="138" width="150" height="10" fill="#cbd5e1"/>
           <rect x="64" y="168" width="150" height="8" fill="#94a3b8"/>
         </g>`
      : "";

  const isRaining = weather.type === "drizzle" || weather.type === "rain" || weather.type === "storm";
  const rainDrops = isRaining
    ? Array.from({ length: weather.type === "drizzle" ? 10 : 18 }, (_, i) => {
        const rx = 68 + ((i * 19) % 146);
        const ry = 60 + ((i * 29) % 120);
        const h = weather.type === "drizzle" ? 8 : 13;
        return `<rect class="rain rain-${i % 3}" x="${rx}" y="${ry}" width="2" height="${h}" fill="${t.cyanBright}" opacity="0.75"/>`;
      }).join("")
    : "";

  const lightningSvg =
    weather.type === "storm"
      ? `<rect class="lightning" x="62" y="62" width="156" height="148" fill="#e0f2fe" opacity="0"/>`
      : "";

  const rainSplashes = isRaining
    ? [78, 104, 130, 162, 188, 206]
        .map(
          (sx, i) =>
            `<g class="splash splash-${i % 3}">
               <rect x="${sx - 2}" y="207" width="2" height="2" fill="${t.cyanBright}"/>
               <rect x="${sx + 2}" y="206" width="2" height="2" fill="${t.cyanBright}"/>
             </g>`
        )
        .join("")
    : "";

  // Merge real repo languages with starter books so the shelf is always full & lively
  const seenBooks = new Set();
  const shelfBooks = [...(data.languages || []), ...(config.starterBooks || [])].filter((b) => {
    const key = String(b.name || "").toLowerCase();
    if (!key || seenBooks.has(key)) return false;
    seenBooks.add(key);
    return true;
  });

  // Vertical wallpaper stripes
  const stripes = Array.from(
    { length: 28 },
    (_, i) => `<rect x="${i * 30}" y="0" width="15" height="316" fill="${t.wallStripe}" opacity="0.55"/>`
  ).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="396" viewBox="0 0 840 396" role="img" aria-label="${escapeXml(config.name)} Cyberpunk Pixel Studio">
  <defs>
    <clipPath id="card-clip">
      <rect width="840" height="396" rx="16"/>
    </clipPath>
    <clipPath id="win-clip">
      <rect x="64" y="64" width="152" height="142"/>
    </clipPath>
    <linearGradient id="sky-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${sky.top}"/>
      <stop offset="55%" stop-color="${sky.mid}"/>
      <stop offset="100%" stop-color="${sky.bot}"/>
    </linearGradient>
    <linearGradient id="lamp-glow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${t.magenta}" stop-opacity="${sky.lampOpacity * 0.55}"/>
      <stop offset="100%" stop-color="${t.cyan}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="screen-glow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#171230"/>
    </linearGradient>
    <radialGradient id="monitor-halo" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="${t.cyan}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${t.cyan}" stop-opacity="0"/>
    </radialGradient>
    <style>
      .cursor { animation: blink 1.1s steps(1, end) infinite; }
      @keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }

      .steam-1 { animation: steamUp 2.8s ease-in-out infinite; }
      .steam-2 { animation: steamUp 2.8s ease-in-out infinite 0.9s; }
      .steam-3 { animation: steamUp 2.8s ease-in-out infinite 1.8s; }
      @keyframes steamUp {
        0% { transform: translateY(0px); opacity: 0; }
        25% { opacity: 0.65; }
        100% { transform: translateY(-18px); opacity: 0; }
      }

      .zzz-1 { animation: floatZ 3.2s ease-in-out infinite; }
      .zzz-2 { animation: floatZ 3.2s ease-in-out infinite 1.0s; }
      .zzz-3 { animation: floatZ 3.2s ease-in-out infinite 2.0s; }
      @keyframes floatZ {
        0% { transform: translate(0, 0); opacity: 0; }
        20% { opacity: 0.9; }
        100% { transform: translate(10px, -22px); opacity: 0; }
      }

      .twinkle { animation: twk 2.6s ease-in-out infinite; }
      .twinkle-1 { animation-delay: 0.8s; }
      .twinkle-2 { animation-delay: 1.6s; }
      @keyframes twk { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }

      .cloud-drift { animation: drift 12s ease-in-out infinite alternate; }
      @keyframes drift { from { transform: translateX(-8px); } to { transform: translateX(10px); } }

      .fog-drift { animation: fogMove 9s ease-in-out infinite alternate; }
      @keyframes fogMove { from { transform: translateX(-6px); } to { transform: translateX(6px); } }

      .rain { animation: rainFall 0.9s linear infinite; }
      .rain-1 { animation-delay: 0.3s; animation-duration: 0.78s; }
      .rain-2 { animation-delay: 0.55s; animation-duration: 1.05s; }
      @keyframes rainFall {
        0% { transform: translateY(-20px); opacity: 0; }
        20% { opacity: 0.8; }
        100% { transform: translateY(80px); opacity: 0; }
      }

      .lightning { animation: flash 5.5s infinite; }
      @keyframes flash {
        0%, 88%, 92%, 100% { opacity: 0; }
        89% { opacity: 0.5; }
        91% { opacity: 0.25; }
      }

      .pulse { animation: pulseDot 2s ease-in-out infinite; }
      @keyframes pulseDot { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }

      .rgb-strip { animation: rgbCycle 6s ease-in-out infinite; }
      @keyframes rgbCycle {
        0%, 100% { opacity: 0.72; }
        50% { opacity: 1; }
      }

      .splash { animation: splashPop 0.9s ease-out infinite; }
      .splash-1 { animation-delay: 0.3s; }
      .splash-2 { animation-delay: 0.6s; }
      @keyframes splashPop {
        0% { transform: translateY(0); opacity: 0; }
        30% { transform: translateY(-4px); opacity: 0.95; }
        100% { transform: translateY(1px); opacity: 0; }
      }

      .book-glint { animation: bookShimmer 4.5s ease-in-out infinite; }
      @keyframes bookShimmer {
        0%, 72%, 100% { opacity: 0; }
        82% { opacity: 0.28; }
      }

      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    </style>
  </defs>

  <g clip-path="url(#card-clip)">
    <!-- Wall -->
    <rect width="840" height="316" fill="${t.wall}"/>
    ${stripes}

    <!-- Subtle neon horizon trim -->
    <rect x="0" y="314" width="840" height="2" fill="${t.magenta}" opacity="0.4"/>

    <!-- Floor -->
    <rect x="0" y="316" width="840" height="80" fill="${t.floor}"/>
    <rect x="0" y="336" width="840" height="2" fill="${t.floorLine}"/>
    <rect x="0" y="362" width="840" height="2" fill="${t.floorLine}"/>
    <rect x="110" y="316" width="120" height="20" fill="${t.floorPlank}" opacity="0.5"/>
    <rect x="420" y="338" width="160" height="24" fill="${t.floorPlank}" opacity="0.5"/>
    <rect x="200" y="364" width="140" height="32" fill="${t.floorPlank}" opacity="0.4"/>
    <rect x="640" y="338" width="140" height="24" fill="${t.floorPlank}" opacity="0.4"/>

    <!-- Cyberpunk Floor Rug under Desk & Chair -->
    <g transform="translate(290, 322)">
      <rect x="0" y="0" width="272" height="52" rx="4" fill="#1b1236" stroke="${t.magenta}" stroke-width="1.5" opacity="0.9"/>
      <rect x="8" y="6" width="256" height="40" rx="2" fill="none" stroke="${t.cyan}" stroke-width="1" stroke-dasharray="6 4" opacity="0.45"/>
      <polygon points="136,12 162,26 136,40 110,26" fill="none" stroke="${t.magenta}" stroke-width="1" opacity="0.45"/>
      <rect x="-4" y="8" width="4" height="36" fill="${t.cyan}" opacity="0.35"/>
      <rect x="272" y="8" width="4" height="36" fill="${t.cyan}" opacity="0.35"/>
    </g>

    <!-- Window with live Margao weather & IST sky -->
    <rect x="56" y="56" width="168" height="158" fill="#0d0a1a" rx="2"/>
    <g clip-path="url(#win-clip)">
      <rect x="64" y="64" width="152" height="142" fill="url(#sky-grad)"/>
      ${starsSvg}
      ${celestialSvg}
      ${cloudsSvg}
      ${fogSvg}
      ${rainDrops}
      ${lightningSvg}
      <!-- Distant pixel skyline silhouette -->
      <rect x="64" y="182" width="22" height="24" fill="#120d26" opacity="0.65"/>
      <rect x="86" y="172" width="18" height="34" fill="#120d26" opacity="0.72"/>
      <rect x="114" y="188" width="26" height="18" fill="#120d26" opacity="0.6"/>
      <rect x="150" y="176" width="20" height="30" fill="#120d26" opacity="0.7"/>
      <rect x="182" y="184" width="34" height="22" fill="#120d26" opacity="0.65"/>
      <!-- Goa coconut palm silhouette -->
      <g fill="#0c081d" opacity="0.82">
        <rect x="80" y="148" width="4" height="58"/>
        <rect x="78" y="144" width="4" height="6"/>
        <rect x="76" y="140" width="14" height="4"/>
        <rect x="66" y="138" width="12" height="4"/>
        <rect x="62" y="142" width="8" height="3"/>
        <rect x="86" y="136" width="14" height="4"/>
        <rect x="96" y="140" width="8" height="3"/>
        <rect x="72" y="134" width="10" height="4"/>
      </g>
    </g>
    <!-- Window mullions & neon rim -->
    <rect x="137" y="64" width="6" height="142" fill="#0d0a1a"/>
    <rect x="64" y="132" width="152" height="6" fill="#0d0a1a"/>
    <rect x="64" y="64" width="152" height="142" fill="none" stroke="${t.cyan}" stroke-width="1" opacity="0.35"/>
    <!-- Window sill -->
    <rect x="48" y="210" width="184" height="10" rx="2" fill="#312456"/>
    <rect x="48" y="210" width="184" height="2" fill="${t.magenta}" opacity="0.45"/>
    ${rainSplashes}
    <!-- Rubik's cube on left sill -->
    <g transform="translate(68, 194)">
      <rect x="0" y="0" width="16" height="16" rx="1" fill="#0d0a1a"/>
      <rect x="1" y="1" width="4" height="4" fill="#ef4444"/>
      <rect x="6" y="1" width="4" height="4" fill="#facc15"/>
      <rect x="11" y="1" width="4" height="4" fill="#22d3ee"/>
      <rect x="1" y="6" width="4" height="4" fill="#4ade80"/>
      <rect x="6" y="6" width="4" height="4" fill="#f8fafc"/>
      <rect x="11" y="6" width="4" height="4" fill="#e879f9"/>
      <rect x="1" y="11" width="4" height="4" fill="#3b82f6"/>
      <rect x="6" y="11" width="4" height="4" fill="#fb923c"/>
      <rect x="11" y="11" width="4" height="4" fill="#ef4444"/>
    </g>
    <!-- Tiny pixel cactus on right sill -->
    <g transform="translate(196, 188)">
      <rect x="6" y="4" width="5" height="10" rx="1" fill="#10b981"/>
      <rect x="2" y="7" width="4" height="4" fill="#34d399"/>
      <rect x="11" y="6" width="4" height="4" fill="#34d399"/>
      <rect x="3" y="14" width="11" height="8" fill="#9d174d"/>
      <rect x="2" y="14" width="13" height="2" fill="#e879f9" opacity="0.55"/>
    </g>
    <!-- Tiny Weather HUD pill -->
    <rect x="56" y="224" width="168" height="18" rx="4" fill="#0d0a1a" stroke="${t.border}" stroke-width="1"/>
    <text x="140" y="236" text-anchor="middle" font-size="9" fill="${t.cyanBright}" class="mono" letter-spacing="0.6">${escapeXml(cityShort)} · ${escapeXml(tempText)} · ${escapeXml(weather.label)}</text>

    <!-- Nameplate Plaque -->
    <rect x="${plateX - 4}" y="${plateY - 4}" width="${plateW + 8}" height="52" rx="4" fill="#0d0a1a" stroke="${t.magenta}" stroke-width="2"/>
    <rect x="${plateX}" y="${plateY}" width="${plateW}" height="44" rx="2" fill="#171130" stroke="${t.cyan}" stroke-width="1" opacity="0.9"/>
    ${namePixel.svg}

    <!-- Glowing <> Neon Sign on Wall -->
    <g transform="translate(596, 54)">
      <rect x="0" y="0" width="56" height="30" rx="6" fill="#0d0a1a" stroke="${t.border}" stroke-width="1"/>
      <text x="28" y="21" text-anchor="middle" font-size="16" font-weight="bold" fill="${t.magenta}" class="mono pulse">&lt;/&gt;</text>
    </g>

    <!-- Framed Goa Sunset Palm Poster -->
    <g transform="translate(236, 82)">
      <rect x="0" y="0" width="48" height="54" rx="2" fill="#0d0a1a" stroke="${t.purple}" stroke-width="1.5"/>
      <rect x="4" y="4" width="40" height="46" fill="#3b0764"/>
      <rect x="4" y="18" width="40" height="14" fill="#be185d"/>
      <rect x="4" y="32" width="40" height="18" fill="#1e1b4b"/>
      <circle cx="24" cy="28" r="8" fill="#fbbf24"/>
      <rect x="14" y="16" width="3" height="26" fill="#0d0a1a"/>
      <rect x="10" y="14" width="12" height="3" fill="#0d0a1a"/>
      <rect x="7" y="17" width="6" height="2" fill="#0d0a1a"/>
      <rect x="18" y="16" width="6" height="2" fill="#0d0a1a"/>
      <rect x="4" y="36" width="40" height="2" fill="${t.cyan}" opacity="0.5"/>
    </g>

    <!-- CS-101 Sticky-Note Corkboard -->
    <g transform="translate(544, 92)">
      <rect x="0" y="0" width="48" height="46" rx="2" fill="#3b2618" stroke="#6b4423" stroke-width="1.5"/>
      <rect x="5" y="6" width="16" height="14" fill="#fde047"/>
      <rect x="12" y="5" width="2" height="2" fill="#ef4444"/>
      <rect x="25" y="8" width="17" height="14" fill="${t.cyanBright}"/>
      <rect x="32" y="7" width="2" height="2" fill="#e879f9"/>
      <rect x="8" y="25" width="18" height="15" fill="${t.magenta}"/>
      <rect x="29" y="26" width="14" height="12" fill="#a7f3d0"/>
      <text x="13" y="15" text-anchor="middle" font-size="4.5" fill="#1e1b4b" class="mono">CS101</text>
    </g>

    <!-- Wall Clock (Live IST) -->
    <g transform="translate(716, 78)">
      <circle cx="0" cy="0" r="24" fill="#0d0a1a" stroke="${t.magenta}" stroke-width="2"/>
      <circle cx="0" cy="0" r="20" fill="#1a1433"/>
      <rect x="-1" y="-17" width="2" height="4" fill="${t.cyan}"/>
      <rect x="-1" y="13" width="2" height="4" fill="${t.cyan}"/>
      <rect x="-17" y="-1" width="4" height="2" fill="${t.cyan}"/>
      <rect x="13" y="-1" width="4" height="2" fill="${t.cyan}"/>
      <line x1="0" y1="0" x2="0" y2="-11" stroke="${t.text}" stroke-width="2.5" stroke-linecap="round" transform="rotate(${hourAngle})"/>
      <line x1="0" y1="0" x2="0" y2="-15" stroke="${t.cyanBright}" stroke-width="1.8" stroke-linecap="round" transform="rotate(${minuteAngle})"/>
      <circle cx="0" cy="0" r="2.5" fill="${t.magenta}" class="pulse"/>
      <text x="0" y="36" text-anchor="middle" font-size="8" fill="${t.textMuted}" class="mono" letter-spacing="1">${escapeXml(config.timezoneLabel || "IST")}</text>
    </g>

    <!-- Monitor Halo -->
    <ellipse cx="420" cy="195" rx="160" ry="90" fill="url(#monitor-halo)"/>

    <!-- Bookshelves -->
    <rect x="616" y="158" width="166" height="8" rx="1" fill="#312456"/>
    <rect x="616" y="158" width="166" height="2" fill="${t.purple}" opacity="0.45"/>
    <rect x="616" y="218" width="166" height="8" rx="1" fill="#312456"/>
    <rect x="616" y="218" width="166" height="2" fill="${t.purple}" opacity="0.45"/>
    ${renderBooks(shelfBooks, t)}

    <!-- Mini Wi-Fi Router on top shelf -->
    <g transform="translate(744, 146)">
      <rect x="4" y="-12" width="2" height="14" fill="#64748b"/>
      <rect x="24" y="-12" width="2" height="14" fill="#64748b"/>
      <rect x="0" y="2" width="30" height="10" rx="2" fill="#1e1b4b" stroke="#475569" stroke-width="0.8"/>
      <rect x="4" y="6" width="3" height="2" fill="${t.green}" class="pulse"/>
      <rect x="10" y="6" width="3" height="2" fill="${t.cyanBright}" class="pulse" style="animation-delay:0.4s"/>
      <rect x="16" y="6" width="3" height="2" fill="${t.green}" class="pulse" style="animation-delay:0.9s"/>
    </g>

    <!-- Wall Outlet + Surge Protector -->
    <g transform="translate(108, 282)">
      <rect x="10" y="0" width="18" height="20" rx="2" fill="#cbd5e1" stroke="#475569" stroke-width="0.8"/>
      <rect x="14" y="4" width="3" height="4" fill="#1e293b"/>
      <rect x="21" y="4" width="3" height="4" fill="#1e293b"/>
      <rect x="14" y="12" width="3" height="4" fill="#1e293b"/>
      <rect x="21" y="12" width="3" height="4" fill="#1e293b"/>
      <!-- Plug cord down to surge strip -->
      <path d="M 19 16 L 19 28" stroke="#1e1b4b" stroke-width="2.5"/>
      <!-- Surge protector strip on floor -->
      <rect x="0" y="28" width="38" height="6" rx="2" fill="#1e1b4b" stroke="#475569" stroke-width="0.8"/>
      <rect x="4" y="30" width="3" height="2" fill="${t.green}" class="pulse"/>
      <rect x="12" y="29" width="4" height="3" fill="#0d0a1a"/>
      <rect x="20" y="29" width="4" height="3" fill="#0d0a1a"/>
      <rect x="28" y="29" width="4" height="3" fill="#0d0a1a"/>
    </g>

    <!-- Potted Pixel Plant -->
    <g transform="translate(154, 246)">
      <!-- Leaves -->
      <rect x="16" y="0" width="8" height="32" fill="#10b981"/>
      <rect x="2" y="8" width="14" height="8" fill="#34d399"/>
      <rect x="24" y="14" width="14" height="8" fill="#22d3ee"/>
      <rect x="4" y="22" width="12" height="8" fill="#22d3ee"/>
      <rect x="24" y="4" width="10" height="6" fill="#34d399"/>
      <!-- Pot -->
      <rect x="2" y="32" width="36" height="8" fill="#9d174d"/>
      <rect x="6" y="40" width="28" height="28" fill="#701a75"/>
      <rect x="6" y="40" width="28" height="2" fill="${t.magenta}" opacity="0.5"/>
    </g>

    <!-- Desk Lamp + Glow Cone -->
    <polygon points="274,154 294,154 328,258 240,258" fill="url(#lamp-glow)"/>
    <rect x="268" y="142" width="32" height="12" rx="2" fill="${t.magenta}"/>
    <rect x="272" y="152" width="24" height="3" fill="${t.amber}"/>
    <rect x="282" y="154" width="4" height="104" fill="#475569"/>

    <!-- Routed Cables (PC <-> Monitor, Keyboard, Mouse, Power) -->
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <!-- Wall power cable from PC into surge protector -->
      <path d="M 206 300 C 194 300, 194 313, 146 313" stroke="#1e1b4b" stroke-width="2.5"/>
      <!-- DisplayPort / HDMI cable: monitor back down to PC back -->
      <path d="M 420 250 L 420 278 C 420 288, 260 288, 244 274" stroke="#334155" stroke-width="3"/>
      <path d="M 420 250 L 420 278 C 420 288, 260 288, 244 274" stroke="${t.cyan}" stroke-width="0.8" opacity="0.45"/>
      <!-- Keyboard cable: desk back down to PC -->
      <path d="M 382 252 C 378 266, 360 274, 244 268" stroke="#475569" stroke-width="2"/>
      <!-- Mouse cable: desk back down to PC -->
      <path d="M 466 252 C 466 270, 444 282, 244 278" stroke="#475569" stroke-width="1.8" opacity="0.9"/>
    </g>

    <!-- Desk Surface, RGB LED Strip & Legs -->
    <rect x="252" y="253" width="328" height="4" rx="1" fill="${t.magenta}" opacity="0.35" class="rgb-strip"/>
    <rect x="252" y="256" width="328" height="14" rx="2" fill="#312456"/>
    <rect x="252" y="256" width="328" height="2" fill="${t.cyan}" opacity="0.85" class="rgb-strip"/>
    <rect x="272" y="270" width="14" height="46" fill="#231942"/>
    <rect x="546" y="270" width="14" height="46" fill="#231942"/>

    <!-- Cyberpunk RGB PC Tower (beside desk) -->
    <g transform="translate(206, 248)">
      <!-- Subtle RGB floor glow -->
      <ellipse cx="19" cy="68" rx="22" ry="4" fill="${t.cyan}" opacity="0.22"/>
      <!-- Chassis -->
      <rect x="0" y="0" width="38" height="68" rx="3" fill="#181230" stroke="${t.border}" stroke-width="1.5"/>
      <!-- Top cyan accent & power button -->
      <rect x="4" y="2" width="30" height="2" fill="${t.cyan}" opacity="0.6"/>
      <rect x="6" y="7" width="4" height="4" rx="1" fill="${t.magenta}" class="pulse"/>
      <rect x="14" y="8" width="6" height="2" fill="#475569"/>
      <rect x="23" y="8" width="6" height="2" fill="#475569"/>
      <!-- Front tempered glass / RGB fan stack -->
      <rect x="5" y="16" width="28" height="46" rx="2" fill="#0d0a1a" stroke="#2d224f" stroke-width="1"/>
      <!-- Top RGB Fan (Cyan) -->
      <circle cx="19" cy="29" r="9" fill="none" stroke="${t.cyanBright}" stroke-width="2" class="pulse"/>
      <circle cx="19" cy="29" r="3" fill="${t.cyan}" opacity="0.85"/>
      <!-- Bottom RGB Fan (Magenta) -->
      <circle cx="19" cy="50" r="9" fill="none" stroke="${t.magenta}" stroke-width="2" class="pulse" style="animation-delay:0.8s"/>
      <circle cx="19" cy="50" r="3" fill="${t.magenta}" opacity="0.85"/>
      <!-- Feet -->
      <rect x="3" y="66" width="7" height="3" fill="#0d0a1a"/>
      <rect x="28" y="66" width="7" height="3" fill="#0d0a1a"/>
    </g>

    <!-- Monitor -->
    <rect x="308" y="128" width="224" height="118" rx="4" fill="#241c45" stroke="${t.cyan}" stroke-width="1.5" opacity="0.95"/>
    <rect x="316" y="136" width="208" height="102" rx="2" fill="url(#screen-glow)"/>
    <rect x="386" y="246" width="68" height="10" fill="#334155"/>
    <rect x="366" y="252" width="108" height="4" fill="#475569"/>

    <!-- Terminal Content on Monitor -->
    <text x="326" y="154" font-size="10.5" fill="${t.magenta}" class="mono">$ git log --oneline</text>
    <text x="326" y="172" font-size="9.5" fill="${t.cyanBright}" class="mono">${escapeXml(terminalLines[0] || "")}</text>
    <text x="326" y="188" font-size="9.5" fill="${t.green}" class="mono">${escapeXml(terminalLines[1] || "")}</text>
    <text x="326" y="204" font-size="9.5" fill="${t.textMuted}" class="mono">${escapeXml(terminalLines[2] || "")}</text>
    <text x="326" y="224" font-size="10" fill="${t.magenta}" class="mono">&gt;_</text>
    <rect x="342" y="215" width="7" height="11" fill="${t.cyanBright}" class="cursor"/>

    <!-- Steaming Coffee Mug -->
    <g transform="translate(508, 228)">
      <rect x="0" y="6" width="20" height="22" rx="2" fill="#e2e8f0"/>
      <rect x="20" y="10" width="6" height="12" fill="none" stroke="#e2e8f0" stroke-width="3"/>
      <rect x="2" y="8" width="16" height="4" fill="#6b21a8"/>
      <rect class="steam-1" x="4" y="-4" width="3" height="6" fill="${t.cyanBright}"/>
      <rect class="steam-2" x="10" y="-8" width="3" height="6" fill="${t.magenta}"/>
      <rect class="steam-3" x="15" y="-4" width="3" height="6" fill="${t.cyanBright}"/>
    </g>

    <!-- Water Bottle -->
    <g transform="translate(490, 226)">
      <rect x="3" y="0" width="6" height="4" rx="1" fill="#e2e8f0"/>
      <rect x="1" y="4" width="10" height="26" rx="2" fill="#0891b2"/>
      <rect x="1" y="10" width="10" height="10" fill="${t.cyanBright}" opacity="0.35"/>
      <rect x="3" y="6" width="2" height="20" fill="#f8fafc" opacity="0.25"/>
    </g>

    <!-- Stack of Sticky Notes on monitor bezel -->
    <g transform="translate(310, 240)">
      <rect x="0" y="2" width="14" height="10" fill="${t.amber}"/>
      <rect x="2" y="0" width="14" height="10" fill="#fde047"/>
      <rect x="4" y="3" width="8" height="1.5" fill="#1e1b4b" opacity="0.45"/>
      <rect x="4" y="6" width="6" height="1.5" fill="#1e1b4b" opacity="0.45"/>
    </g>

    <!-- Vertical Dual Code Monitor (right edge of desk) -->
    <g transform="translate(540, 156)">
      <!-- Stand -->
      <rect x="17" y="78" width="4" height="22" fill="#334155"/>
      <rect x="8" y="96" width="22" height="4" rx="1" fill="#475569"/>
      <!-- Vertical bezel -->
      <rect x="0" y="0" width="38" height="78" rx="3" fill="#241c45" stroke="${t.magenta}" stroke-width="1.2"/>
      <rect x="4" y="4" width="30" height="70" rx="1.5" fill="#0b0816"/>
      <!-- Mini syntax-highlighted code lines -->
      <rect x="7" y="10" width="16" height="2.5" fill="${t.magenta}"/>
      <rect x="10" y="16" width="20" height="2.5" fill="${t.cyanBright}"/>
      <rect x="10" y="22" width="14" height="2.5" fill="${t.green}"/>
      <rect x="7" y="30" width="18" height="2.5" fill="${t.amber}"/>
      <rect x="10" y="36" width="12" height="2.5" fill="${t.textMuted}"/>
      <rect x="10" y="42" width="21" height="2.5" fill="${t.cyanBright}"/>
      <rect x="7" y="50" width="15" height="2.5" fill="${t.magenta}"/>
      <rect x="10" y="56" width="18" height="2.5" fill="${t.green}"/>
      <rect x="10" y="62" width="8" height="2.5" fill="${t.cyanBright}" class="cursor"/>
    </g>

    <!-- RGB Headset on Wall Hook -->
    <g transform="translate(588, 178)">
      <!-- Wall hook -->
      <rect x="8" y="0" width="6" height="4" fill="#64748b"/>
      <rect x="10" y="4" width="2" height="6" fill="#94a3b8"/>
      <!-- Headband -->
      <path d="M 3 16 A 8 8 0 0 1 19 16" fill="none" stroke="#334155" stroke-width="3"/>
      <path d="M 4 15 A 7 7 0 0 1 18 15" fill="none" stroke="${t.cyan}" stroke-width="1" opacity="0.65"/>
      <!-- Left & Right RGB Earcups -->
      <rect x="0" y="14" width="6" height="12" rx="2" fill="#1e1b4b" stroke="${t.magenta}" stroke-width="1" class="pulse"/>
      <rect x="16" y="14" width="6" height="12" rx="2" fill="#1e1b4b" stroke="${t.cyanBright}" stroke-width="1" class="pulse" style="animation-delay:0.6s"/>
      <!-- Mic boom -->
      <path d="M 3 24 L 8 29" stroke="#64748b" stroke-width="1.5" stroke-linecap="round"/>
    </g>

    <!-- Desk Mat + Mechanical Keyboard & Mouse (in front of monitor stand) -->
    <rect x="334" y="253" width="152" height="3" rx="1" fill="#171130"/>
    <!-- Mechanical RGB Keyboard -->
    <g transform="translate(344, 247)">
      <rect x="0" y="7" width="96" height="2" fill="${t.magenta}" opacity="0.7"/>
      <rect x="0" y="1" width="96" height="6" rx="1" fill="#1e1b4b" stroke="#475569" stroke-width="0.7"/>
      <rect x="3" y="2" width="6" height="2" fill="${t.cyanBright}" opacity="0.9"/>
      <rect x="11" y="2" width="6" height="2" fill="#94a3b8"/>
      <rect x="19" y="2" width="6" height="2" fill="#94a3b8"/>
      <rect x="27" y="2" width="6" height="2" fill="#94a3b8"/>
      <rect x="35" y="2" width="6" height="2" fill="#94a3b8"/>
      <rect x="43" y="2" width="6" height="2" fill="#94a3b8"/>
      <rect x="51" y="2" width="6" height="2" fill="#94a3b8"/>
      <rect x="59" y="2" width="6" height="2" fill="#94a3b8"/>
      <rect x="67" y="2" width="6" height="2" fill="#94a3b8"/>
      <rect x="75" y="2" width="6" height="2" fill="#94a3b8"/>
      <rect x="83" y="2" width="10" height="2" fill="${t.magenta}" opacity="0.9"/>
      <rect x="3" y="4.5" width="10" height="1.5" fill="#64748b"/>
      <rect x="16" y="4.5" width="44" height="1.5" fill="#cbd5e1"/>
      <rect x="63" y="4.5" width="14" height="1.5" fill="#64748b"/>
      <rect x="80" y="4.5" width="13" height="1.5" fill="${t.cyan}" opacity="0.8"/>
    </g>
    <!-- Pixel Gaming Mouse -->
    <g transform="translate(456, 248)">
      <rect x="0" y="1" width="18" height="7" rx="3" fill="#1e1b4b" stroke="#64748b" stroke-width="0.7"/>
      <rect x="8" y="2" width="2" height="3" rx="0.5" fill="${t.magenta}" class="pulse"/>
      <rect x="2" y="6.5" width="14" height="1.5" fill="${t.cyan}" opacity="0.7"/>
    </g>

    <!-- Minimalist Chair Silhouette -->
    <rect x="444" y="226" width="8" height="48" fill="#1e1b4b"/>
    <rect x="404" y="274" width="48" height="8" fill="#1e1b4b"/>
    <rect x="424" y="282" width="8" height="34" fill="#1e1b4b"/>

    <!-- Woven Pixel Basket + Sleeping Orange Cat -->
    <g transform="translate(612, 276)">
      <!-- Basket back rim & cozy cushion -->
      <rect x="6" y="22" width="110" height="20" rx="2" fill="#581c87"/>
      <rect x="10" y="20" width="102" height="8" rx="2" fill="#a21caf"/>
      <rect x="14" y="22" width="94" height="4" fill="#e879f9" opacity="0.55"/>

      <!-- Cat tucked inside -->
      <g transform="translate(22, -2)">
        <!-- Curled tail over basket rim -->
        <rect x="-10" y="24" width="14" height="6" fill="#ea580c"/>
        <rect x="-14" y="26" width="6" height="6" fill="#c2410c"/>
        <!-- Body -->
        <rect x="0" y="14" width="56" height="20" fill="#fb923c"/>
        <rect x="8" y="14" width="6" height="9" fill="#c2410c"/>
        <rect x="24" y="14" width="6" height="9" fill="#c2410c"/>
        <!-- Head & Ears -->
        <rect x="46" y="6" width="22" height="20" fill="#fb923c"/>
        <rect x="46" y="0" width="6" height="6" fill="#fb923c"/>
        <rect x="62" y="0" width="6" height="6" fill="#fb923c"/>
        <rect x="48" y="2" width="3" height="3" fill="#fbcfe8" opacity="0.7"/>
        <rect x="63" y="2" width="3" height="3" fill="#fbcfe8" opacity="0.7"/>
        <!-- Closed sleepy eye -->
        <rect x="58" y="14" width="6" height="2" fill="#1e1b4b"/>
        <!-- Animated Zzz -->
        <text x="68" y="2" font-size="11" font-weight="bold" fill="${t.cyanBright}" class="mono zzz-1">z</text>
        <text x="78" y="-8" font-size="13" font-weight="bold" fill="${t.magenta}" class="mono zzz-2">Z</text>
        <text x="90" y="-18" font-size="15" font-weight="bold" fill="${t.cyanBright}" class="mono zzz-3">Z</text>
      </g>

      <!-- Basket front wall (pixel weave) -->
      <rect x="2" y="28" width="118" height="22" rx="3" fill="#6b4423"/>
      <rect x="0" y="26" width="122" height="6" rx="2" fill="#8b5a2b"/>
      <rect x="0" y="26" width="122" height="2" fill="#c08457" opacity="0.65"/>
      <!-- Weave stripes -->
      <rect x="8" y="34" width="16" height="4" fill="#4a2e16"/>
      <rect x="32" y="34" width="16" height="4" fill="#4a2e16"/>
      <rect x="56" y="34" width="16" height="4" fill="#4a2e16"/>
      <rect x="80" y="34" width="16" height="4" fill="#4a2e16"/>
      <rect x="104" y="34" width="12" height="4" fill="#4a2e16"/>
      <rect x="20" y="42" width="16" height="4" fill="#4a2e16"/>
      <rect x="44" y="42" width="16" height="4" fill="#4a2e16"/>
      <rect x="68" y="42" width="16" height="4" fill="#4a2e16"/>
      <rect x="92" y="42" width="16" height="4" fill="#4a2e16"/>
      <!-- Subtle cyan bottom rim shadow -->
      <rect x="4" y="49" width="114" height="2" fill="#0d0a1a" opacity="0.55"/>
    </g>

    <!-- Subtle corner label (watermark-free) -->
    <text x="820" y="382" text-anchor="end" font-size="9" fill="${t.textDim}" class="mono">${escapeXml((config.weather.city || "").toLowerCase())} · ${escapeXml((config.timezoneLabel || "IST").toLowerCase())}</text>
  </g>

  <!-- Outer Card Border -->
  <rect x="0.75" y="0.75" width="838.5" height="394.5" rx="15.5" fill="none" stroke="${t.border}" stroke-width="1.5"/>
</svg>`;
}

function renderCyberAvatar(x, y, size, t) {
  // Iconic blocky geometric pixel face restyled in cyberpunk cyan/magenta/indigo
  const u = size / 8;
  const pixels = [
    // crown/head
    [2, 1, t.cyan], [3, 1, t.cyan], [4, 1, t.cyan], [5, 1, t.cyan],
    [1, 2, t.cyan], [6, 2, t.cyan],
    // eyes
    [2, 3, t.magenta], [5, 3, t.magenta],
    // nose/cheek bridge
    [3, 4, t.cyanBright], [4, 4, t.cyanBright],
    // smile bar
    [2, 6, t.cyan], [3, 6, t.cyan], [4, 6, t.cyan], [5, 6, t.cyan],
  ];
  return `<g transform="translate(${x}, ${y})">
    <rect x="-4" y="-4" width="${size + 8}" height="${size + 8}" rx="8" fill="#0d0a1a" stroke="${t.magenta}" stroke-width="2"/>
    <rect x="0" y="0" width="${size}" height="${size}" rx="4" fill="#171130" stroke="${t.cyan}" stroke-width="1"/>
    ${pixels.map(([cx, cy, col]) => `<rect x="${cx * u}" y="${cy * u}" width="${u}" height="${u}" fill="${col}"/>`).join("")}
  </g>`;
}

export function renderAboutSvg(config, data) {
  const t = config.theme;
  const bioLines = Array.isArray(config.bio) ? config.bio : [String(config.bio || "")];
  const s = data.stats;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="196" viewBox="0 0 840 196" role="img" aria-label="About ${escapeXml(config.name)}">
  <defs>
    <style>
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    </style>
  </defs>
  <rect x="0.75" y="0.75" width="838.5" height="194.5" rx="15.5" fill="${t.bgCard}" stroke="${t.border}" stroke-width="1.5"/>
  <rect x="24" y="1" width="120" height="2" fill="${t.magenta}" opacity="0.75"/>

  <text x="34" y="42" font-size="13" fill="${t.cyan}" class="mono" letter-spacing="1.6">&gt; ABOUT</text>
  <text x="34" y="80" font-size="28" font-weight="800" fill="${t.text}" class="sans">${escapeXml(config.name)}</text>
  <text x="34" y="108" font-size="14" fill="${t.textMuted}" class="sans">${escapeXml(bioLines[0] || "")}</text>
  <text x="34" y="128" font-size="14" fill="${t.textMuted}" class="sans">${escapeXml(bioLines[1] || "")}</text>

  <text x="34" y="166" font-size="12" fill="${t.textDim}" class="mono">
    <tspan fill="${t.magenta}">@${escapeXml(config.username)}</tspan> · ${s.followers} followers · ${s.repos} repositories · ★ ${s.stars} stars · ${escapeXml(config.weather.city)}
  </text>

  ${renderCyberAvatar(696, 44, 104, t)}
</svg>`;
}

export function renderStatsSvg(config, data) {
  const t = config.theme;
  const s = data.stats;
  const items = [
    { value: String(s.commits), label: "COMMITS", color: t.cyanBright },
    { value: String(s.pullRequests), label: "PULL REQS", color: t.magenta },
    { value: String(s.stars), label: "STARS", color: t.amber },
    { value: `${s.bestStreak}D`, label: "BEST STREAK", color: t.green },
  ];

  const colW = 200;
  const cells = items
    .map((item, idx) => {
      const baseX = 34 + idx * colW;
      const numSvg = renderPixelText(item.value, baseX, 24, 4, item.color, 1).svg;
      const divider =
        idx < items.length - 1
          ? `<line x1="${baseX + colW - 22}" y1="22" x2="${baseX + colW - 22}" y2="74" stroke="${t.border}" stroke-width="1"/>`
          : "";
      return `${numSvg}<text x="${baseX}" y="68" font-size="11.5" fill="${t.textMuted}" class="mono" letter-spacing="1.4">${item.label}</text>${divider}`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="94" viewBox="0 0 840 94" role="img" aria-label="GitHub Stats">
  <defs>
    <style>
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    </style>
  </defs>
  <rect x="0.75" y="0.75" width="838.5" height="92.5" rx="15.5" fill="${t.bgCard}" stroke="${t.border}" stroke-width="1.5"/>
  ${cells}
</svg>`;
}

function getTodayKeyInTz(timezone = "Asia/Kolkata") {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = Number(parts.find((p) => p.type === "year")?.value);
  const m = Number(parts.find((p) => p.type === "month")?.value);
  const d = Number(parts.find((p) => p.type === "day")?.value);
  return { y, m, d };
}

function toIsoDate(dt) {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function renderActivitySvg(config, data) {
  const t = config.theme;
  const s = data.stats;

  // Map YYYY-MM-DD -> count
  const countMap = new Map();
  for (const item of data.contributions || []) {
    if (item && typeof item === "object" && item.date) {
      countMap.set(item.date, item.count || 0);
    }
  }

  // Exact 365-day window ending today in the user's configured timezone (inclusive)
  const { y: ty, m: tm, d: td } = getTodayKeyInTz(config.weather?.timezone || "Asia/Kolkata");
  const todayUtc = new Date(Date.UTC(ty, tm - 1, td));
  const todayTime = todayUtc.getTime();
  const rangeStartUtc = new Date(todayTime - 364 * 86400000);
  const rangeStartTime = rangeStartUtc.getTime();

  // Align grid columns to real Sun..Sat weeks spanning the exact 365 days
  const gridStart = new Date(rangeStartTime - rangeStartUtc.getUTCDay() * 86400000);
  const todayDow = todayUtc.getUTCDay();
  const currentWeekSun = new Date(todayTime - todayDow * 86400000);
  const weeks = Math.round((currentWeekSun.getTime() - gridStart.getTime()) / (7 * 86400000)) + 1;

  const cell = 11;
  const gap = 3;
  const step = cell + gap;
  const gridWidth = weeks * step - gap;
  const startX = Math.round(420 - gridWidth / 2) + 12; // balanced with left weekday gutter
  const startY = 72;

  // Cohesive, high-craft 5-step ramp: obsidian -> indigo -> violet -> deep cyan -> ice cyan
  const levels = [
    { fill: "#171426", stroke: "#25203d" },
    { fill: "#322666", stroke: "#3f3080" },
    { fill: "#5b3fd6", stroke: "#6f52e8" },
    { fill: "#0e8ca8", stroke: "#18a4c4" },
    { fill: "#67e8f9", stroke: "#a5f3fc" },
  ];
  const levelIdx = (count) => {
    if (count <= 0) return 0;
    if (count <= 2) return 1;
    if (count <= 5) return 2;
    if (count <= 9) return 3;
    return 4;
  };

  // Accurate month headers: place each month on the exact week column containing its 1st day (within the 365-day window)
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthLabels = [];
  for (let w = 0; w < weeks; w++) {
    const colStartTime = gridStart.getTime() + w * 7 * 86400000;
    let labelMonth = null;
    for (let d = 0; d < 7; d++) {
      const dt = new Date(colStartTime + d * 86400000);
      const tMs = dt.getTime();
      if (tMs < rangeStartTime || tMs > todayTime) continue;
      if (w === 0 && labelMonth === null) {
        labelMonth = dt.getUTCMonth();
      } else if (dt.getUTCDate() === 1) {
        labelMonth = dt.getUTCMonth();
        break;
      }
    }
    if (labelMonth !== null) {
      const prev = monthLabels[monthLabels.length - 1];
      if (!prev || (w - prev.w >= 2 && prev.label !== monthNames[labelMonth])) {
        monthLabels.push({ w, label: monthNames[labelMonth] });
      }
    }
  }
  const monthsSvg = monthLabels
    .map(
      (m) =>
        `<text x="${startX + m.w * step}" y="${startY - 10}" font-size="9.5" fill="#9a95b0" class="sans">${m.label}</text>`
    )
    .join("");

  const dayLabelsSvg = [
    { row: 1, label: "Mon" },
    { row: 3, label: "Wed" },
    { row: 5, label: "Fri" },
  ]
    .map(
      (dl) =>
        `<text x="${startX - 8}" y="${startY + dl.row * step + 8.5}" text-anchor="end" font-size="9" fill="#8b86a3" class="sans">${dl.label}</text>`
    )
    .join("");

  const rects = [];
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(gridStart.getTime() + (w * 7 + d) * 86400000);
      const cellTime = cellDate.getTime();
      if (cellTime < rangeStartTime || cellTime > todayTime) continue; // literally 365 days exact
      const key = toIsoDate(cellDate);
      const val = countMap.get(key) || 0;
      const lv = levels[levelIdx(val)];
      const cx = startX + w * step;
      const cy = startY + d * step;
      rects.push(
        `<rect x="${cx}" y="${cy}" width="${cell}" height="${cell}" rx="2.5" fill="${lv.fill}" stroke="${lv.stroke}" stroke-width="0.6"><title>${key}: ${val}</title></rect>`
      );
    }
  }

  const startLabel = `${monthNames[rangeStartUtc.getUTCMonth()]} ${rangeStartUtc.getUTCDate()}, ${rangeStartUtc.getUTCFullYear()}`;
  const endLabel = `${monthNames[todayUtc.getUTCMonth()]} ${todayUtc.getUTCDate()}, ${todayUtc.getUTCFullYear()}`;
  const legendRight = startX + gridWidth;
  const legendSwatches = levels
    .map(
      (lv, i) =>
        `<rect x="${legendRight - 36 - (4 - i) * 13}" y="29" width="9" height="9" rx="2" fill="${lv.fill}" stroke="${lv.stroke}" stroke-width="0.6"/>`
    )
    .join("");

  const fmtNum = (n) => Number(n || 0).toLocaleString("en-US");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="258" viewBox="0 0 840 258" role="img" aria-label="365-Day Contribution Activity">
  <defs>
    <linearGradient id="act-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#141126"/>
      <stop offset="100%" stop-color="#0f0c1d"/>
    </linearGradient>
    <style>
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    </style>
  </defs>

  <rect x="0.75" y="0.75" width="838.5" height="256.5" rx="14" fill="url(#act-bg)" stroke="#241e3b" stroke-width="1.2"/>

  <!-- Header -->
  <circle cx="34" cy="33.5" r="3" fill="${t.cyan}"/>
  <text x="45" y="37.5" font-size="11.5" font-weight="600" fill="#f1f5f9" class="mono" letter-spacing="1.4">ACTIVITY</text>
  <text x="118" y="37.5" font-size="10.5" fill="#9a95b0" class="sans">· 365 days (${escapeXml(startLabel)} – ${escapeXml(endLabel)})</text>

  <!-- Subtle Legend -->
  <text x="${legendRight - 96}" y="37" text-anchor="end" font-size="9.5" fill="#9a95b0" class="sans">Less</text>
  ${legendSwatches}
  <text x="${legendRight - 19}" y="37" font-size="9.5" fill="#9a95b0" class="sans">More</text>

  <!-- Full-Year 365-Day Grid -->
  ${monthsSvg}
  ${dayLabelsSvg}
  ${rects.join("")}

  <!-- Hairline Divider -->
  <line x1="34" y1="186" x2="806" y2="186" stroke="#221c38" stroke-width="1"/>

  <!-- Sleek 3-Column KPI Strip -->
  <g transform="translate(46, 208)">
    <text x="0" y="0" font-size="10" font-weight="500" fill="#8b86a3" class="mono" letter-spacing="1.2">THIS YEAR</text>
    <text x="0" y="25" font-size="21" font-weight="700" fill="#f8fafc" class="sans">${fmtNum(s.thisYear)} <tspan font-size="11.5" font-weight="400" fill="#8b86a3">contributions</tspan></text>
  </g>

  <line x1="296" y1="198" x2="296" y2="238" stroke="#221c38" stroke-width="1"/>

  <g transform="translate(322, 208)">
    <circle cx="3" cy="-3.5" r="2.5" fill="${t.cyanBright}"/>
    <text x="12" y="0" font-size="10" font-weight="500" fill="#8b86a3" class="mono" letter-spacing="1.2">CURRENT STREAK</text>
    <text x="0" y="25" font-size="21" font-weight="700" fill="#f8fafc" class="sans">${s.currentStreak} <tspan font-size="11.5" font-weight="400" fill="#8b86a3">${s.currentStreak === 1 ? "day" : "days"}</tspan></text>
  </g>

  <line x1="560" y1="198" x2="560" y2="238" stroke="#221c38" stroke-width="1"/>

  <g transform="translate(586, 208)">
    <circle cx="3" cy="-3.5" r="2.5" fill="#8b5cf6"/>
    <text x="12" y="0" font-size="10" font-weight="500" fill="#8b86a3" class="mono" letter-spacing="1.2">LONGEST STREAK</text>
    <text x="0" y="25" font-size="21" font-weight="700" fill="#f8fafc" class="sans">${s.bestStreak} <tspan font-size="11.5" font-weight="400" fill="#8b86a3">${s.bestStreak === 1 ? "day" : "days"}</tspan></text>
    <text x="220" y="25" text-anchor="end" font-size="9.5" fill="#8b86a3" class="mono">TZ ${escapeXml(config.timezoneLabel || "IST")}</text>
  </g>
</svg>`;
}

export function renderStackSvg(config, data) {
  const t = config.theme;
  const usingAuto = data.languages.length > 0;
  const items = usingAuto ? data.languages.slice(0, 6) : config.starterBooks.slice(0, 6);
  const subtitle = usingAuto
    ? "AUTO-DETECTED FROM PUBLIC REPOS"
    : "STARTER BOOKSHELF · UPDATES AS YOU PUSH CODE";

  const rows = items
    .map((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 34 + col * 392;
      const by = 72 + row * 32;
      const pct = usingAuto ? Math.max(4, Math.round(item.percent || 0)) : null;
      const barW = 200;
      const fillW = pct != null ? Math.round((barW * pct) / 100) : 110;
      return `<g transform="translate(${bx}, ${by})">
        <rect x="0" y="0" width="8" height="16" rx="1" fill="${item.color || t.cyan}"/>
        <text x="18" y="12" font-size="12.5" fill="${t.text}" class="mono">${escapeXml(item.name)}</text>
        <rect x="132" y="4" width="${barW}" height="8" rx="4" fill="#1e1738"/>
        <rect x="132" y="4" width="${fillW}" height="8" rx="4" fill="${item.color || t.cyan}" opacity="${usingAuto ? 0.95 : 0.45}"/>
        <text x="344" y="12" font-size="11" fill="${t.textMuted}" class="mono">${pct != null ? `${pct}%` : "learning"}</text>
      </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="178" viewBox="0 0 840 178" role="img" aria-label="Tech Stack">
  <defs>
    <style>
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    </style>
  </defs>
  <rect x="0.75" y="0.75" width="838.5" height="176.5" rx="15.5" fill="${t.bgCard}" stroke="${t.border}" stroke-width="1.5"/>
  <rect x="24" y="1" width="120" height="2" fill="${t.magenta}" opacity="0.75"/>

  <text x="34" y="42" font-size="13" fill="${t.cyan}" class="mono" letter-spacing="1.6">&gt; TECH STACK</text>
  <text x="806" y="42" text-anchor="end" font-size="10" fill="${t.textDim}" class="mono" letter-spacing="0.8">${escapeXml(subtitle)}</text>
  ${rows}
</svg>`;
}
