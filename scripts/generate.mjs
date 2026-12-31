import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  escapeXml,
  renderStudioSvg,
  renderAboutSvg,
  renderStatsSvg,
  renderActivitySvg,
  renderStackSvg,
} from "./svg-components.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const ASSETS = path.join(ROOT, "assets");
const config = JSON.parse(fs.readFileSync(path.join(ROOT, "config.json"), "utf8"));

const LANG_COLORS = {
  JavaScript: "#fbbf24",
  TypeScript: "#38bdf8",
  Python: "#a78bfa",
  C: "#22d3ee",
  "C++": "#60a5fa",
  Java: "#f97316",
  HTML: "#e879f9",
  CSS: "#818cf8",
  Go: "#2dd4bf",
  Rust: "#fb7185",
  Shell: "#4ade80",
  Vue: "#34d399",
  Kotlin: "#c084fc",
  Dart: "#38bdf8",
  PHP: "#a5b4fc",
  Ruby: "#f43f5e",
};

function getLocalTimeParts(timezone = "Asia/Kolkata") {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return { hour, minute };
}

async function fetchWeather(weatherCfg) {
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${weatherCfg.latitude}` +
      `&longitude=${weatherCfg.longitude}` +
      `&current=temperature_2m,weather_code,is_day` +
      `&timezone=${encodeURIComponent(weatherCfg.timezone || "Asia/Kolkata")}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return {
      temp: json.current?.temperature_2m ?? null,
      code: json.current?.weather_code ?? 0,
      isDay: json.current?.is_day ?? 1,
    };
  } catch (err) {
    console.warn(`[weather] fallback used: ${err.message}`);
    const { hour } = getLocalTimeParts(weatherCfg.timezone);
    return { temp: 29, code: 1, isDay: hour >= 6 && hour < 18 ? 1 : 0 };
  }
}

function computeStreaks(days) {
  let best = 0;
  let cur = 0;
  for (const d of days) {
    const count = typeof d === "number" ? d : d.count || 0;
    if (count > 0) {
      cur++;
      if (cur > best) best = cur;
    } else {
      cur = 0;
    }
  }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    const count = typeof days[i] === "number" ? days[i] : days[i].count || 0;
    if (count > 0) current++;
    else if (i === days.length - 1) continue; // allow today to still be empty
    else break;
  }
  return { currentStreak: current, bestStreak: best };
}

async function fetchGitHubData(username) {
  const token = process.env.GH_STATS_TOKEN || process.env.GITHUB_TOKEN || "";
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "mepherxd-profile-readme",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const result = {
    stats: {
      followers: 0,
      repos: 0,
      stars: 0,
      commits: 0,
      pullRequests: 0,
      currentStreak: 0,
      bestStreak: 0,
      thisYear: 0,
    },
    contributions: [],
    recentCommits: [],
    languages: [],
  };

  // 1) Public profile & repos via REST
  try {
    const userRes = await fetch(`https://api.github.com/users/${username}`, {
      headers,
      signal: AbortSignal.timeout(7000),
    });
    if (userRes.ok) {
      const u = await userRes.json();
      result.stats.followers = u.followers ?? 0;
      result.stats.repos = u.public_repos ?? 0;
    }

    const reposRes = await fetch(
      `https://api.github.com/users/${username}/repos?per_page=100&sort=updated`,
      { headers, signal: AbortSignal.timeout(7000) }
    );
    if (reposRes.ok) {
      const repos = await reposRes.json();
      const langTotals = {};
      for (const r of repos) {
        if (r.fork) continue;
        result.stats.stars += r.stargazers_count ?? 0;
        if (r.language) {
          langTotals[r.language] = (langTotals[r.language] || 0) + Math.max(1, r.size || 1);
        }
      }
      const total = Object.values(langTotals).reduce((a, b) => a + b, 0);
      if (total > 0) {
        result.languages = Object.entries(langTotals)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([name, val]) => ({
            name,
            percent: (val / total) * 100,
            color: LANG_COLORS[name] || config.theme.cyan,
          }));
      }
    }

    // Recent public push commits (never leaks private repos/messages)
    const eventsRes = await fetch(
      `https://api.github.com/users/${username}/events/public?per_page=20`,
      { headers, signal: AbortSignal.timeout(7000) }
    );
    if (eventsRes.ok) {
      const events = await eventsRes.json();
      for (const ev of events) {
        if (ev.type === "PushEvent" && Array.isArray(ev.payload?.commits)) {
          for (const c of ev.payload.commits.slice().reverse()) {
            if (result.recentCommits.length >= 3) break;
            result.recentCommits.push({
              sha: String(c.sha || "").slice(0, 7),
              msg: String(c.message || "").split("\n")[0],
            });
          }
        }
        if (result.recentCommits.length >= 3) break;
      }
    }
  } catch (err) {
    console.warn(`[github-rest] fallback used: ${err.message}`);
  }

  // 2) Full contribution calendar (includes private counts safely when GH_STATS_TOKEN is set!)
  if (token) {
    try {
      const query = `query($login: String!) {
        user(login: $login) {
          contributionsCollection {
            totalCommitContributions
            totalPullRequestContributions
            restrictedContributionsCount
            contributionCalendar {
              totalContributions
              weeks {
                contributionDays { date contributionCount }
              }
            }
          }
        }
      }`;
      const gqlRes = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { login: username } }),
        signal: AbortSignal.timeout(8000),
      });
      if (gqlRes.ok) {
        const json = await gqlRes.json();
        const cc = json.data?.user?.contributionsCollection;
        if (cc) {
          const days = (cc.contributionCalendar?.weeks || []).flatMap((w) =>
            (w.contributionDays || []).map((d) => ({
              date: d.date,
              count: d.contributionCount || 0,
            }))
          );
          const { currentStreak, bestStreak } = computeStreaks(days);
          result.contributions = days;
          result.stats.commits =
            (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0);
          result.stats.pullRequests = cc.totalPullRequestContributions || 0;
          result.stats.thisYear = cc.contributionCalendar?.totalContributions || 0;
          result.stats.currentStreak = currentStreak;
          result.stats.bestStreak = bestStreak;
        }
      }
    } catch (err) {
      console.warn(`[github-gql] fallback used: ${err.message}`);
    }
  }

  // Allow manual override of tech stack in config.json
  if (Array.isArray(config.techStackOverride) && config.techStackOverride.length > 0) {
    result.languages = config.techStackOverride.map((item) => ({
      name: item.name,
      percent: item.percent ?? 100 / config.techStackOverride.length,
      color: item.color || LANG_COLORS[item.name] || config.theme.cyan,
    }));
  }

  return result;
}

function buildReadme() {
  const profileUrl = `https://github.com/${config.username}`;
  const reposUrl = `${profileUrl}?tab=repositories`;
  const parts = [
    `<div align="center">`,
    ``,
    `<a href="${profileUrl}"><img src="./assets/studio.svg" width="840" alt="${config.name} — Cyberpunk Pixel Studio" /></a>`,
    ``,
    `<sub>The monitor scrolls my latest public commits · the shelf holds a book for each language · the window reflects live weather in ${config.weather.city}.</sub>`,
    ``,
  ];

  if (config.sections.about) {
    parts.push(`<a href="${profileUrl}"><img src="./assets/about.svg" width="840" alt="About ${config.name}" /></a>`, ``);
  }
  if (config.sections.stats) {
    parts.push(`<a href="${reposUrl}"><img src="./assets/stats.svg" width="840" alt="GitHub Stats" /></a>`, ``);
  }
  if (config.sections.activity) {
    parts.push(`<a href="${profileUrl}?tab=overview"><img src="./assets/activity.svg" width="840" alt="Contribution Activity" /></a>`, ``);
  }
  if (config.sections.stack) {
    parts.push(`<a href="${reposUrl}"><img src="./assets/stack.svg" width="840" alt="Tech Stack" /></a>`, ``);
  }

  parts.push(`</div>`, ``);

  if (config.sections.notebooks && Array.isArray(config.notebooks) && config.notebooks.length > 0) {
    parts.push(`### \`> NOTEBOOKS\` — click to open`, ``);
    for (const nb of config.notebooks) {
      const repoUrl = nb.repoLanguage
        ? `https://github.com/${config.username}?tab=repositories&language=${encodeURIComponent(nb.repoLanguage)}`
        : `https://github.com/${config.username}?tab=repositories`;
      parts.push(`<details>`);
      parts.push(`<summary><strong>${nb.icon || "📘"} ${nb.title}</strong> — <em>${nb.status}</em></summary>`, ``);
      for (const topic of nb.topics || []) {
        parts.push(`- ${topic}`);
      }
      if (nb.snippet) {
        parts.push(``, `\`\`\`${nb.snippetLang || ""}`, nb.snippet, `\`\`\``);
      }
      parts.push(``, `[View ${nb.repoLanguage ? `${nb.repoLanguage} ` : ""}repositories →](${repoUrl})`, ``, `</details>`, ``);
    }
  }

  parts.push(
    `<div align="center">`,
    `<sub><a href="https://github.com/${config.username}">@${config.username}</a> · Cyberpunk Pixel Studio · Auto-updated with GitHub Actions</sub>`,
    `</div>`,
    ``
  );

  return parts.join("\n");
}

function buildPreviewHtml() {
  const notebooks = Array.isArray(config.notebooks) ? config.notebooks : [];
  const notebooksJson = JSON.stringify(notebooks).replace(/</g, "\\u003c");
  const safeUser = escapeXml(config.username);
  const safeCity = escapeXml(config.weather.city);
  const safeColor = (c) => (/^#[0-9a-fA-F]{3,8}$/.test(String(c || "")) ? c : "#22d3ee");
  const bookButtons = notebooks
    .map(
      (nb) =>
        `<button class="nb-btn" data-id="${escapeXml(nb.id)}" style="--nb-color:${safeColor(nb.color)}">
          <span class="nb-spine"></span>
          <span class="nb-icon">${escapeXml(nb.icon || "📘")}</span>
          <span class="nb-title">${escapeXml(nb.title)}</span>
          <span class="nb-status">${escapeXml(nb.status)}</span>
        </button>`
    )
    .join("\n      ");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeUser} / README.md — Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px 16px 48px;
      background: #0d1117;
      color: #c9d1d9;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .bar {
      width: 100%;
      max-width: 840px;
      font-size: 13px;
      color: #8b949e;
      display: flex;
      justify-content: space-between;
      border-bottom: 1px solid #30363d;
      padding-bottom: 10px;
      margin-bottom: 6px;
    }
    .bar strong { color: #f0f6fc; }
    .studio-wrap {
      position: relative;
      width: 100%;
      max-width: 840px;
    }
    .shelf-hotspot {
      position: absolute;
      left: 73.3%;
      top: 29.8%;
      width: 19.8%;
      height: 27%;
      background: transparent;
      border: 1px dashed transparent;
      border-radius: 6px;
      cursor: pointer;
      transition: border-color 0.2s, background 0.2s;
    }
    .shelf-hotspot:hover {
      border-color: rgba(34, 211, 238, 0.75);
      background: rgba(34, 211, 238, 0.08);
    }
    img { width: 100%; max-width: 840px; height: auto; display: block; }
    .caption { font-size: 12px; color: #8b949e; text-align: center; margin: 2px 0 8px; }
    a { color: #67e8f9; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .nb-card {
      width: 100%;
      max-width: 840px;
      background: #131024;
      border: 1.5px solid #2b214d;
      border-radius: 16px;
      padding: 20px 24px;
    }
    .nb-header {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13px;
      letter-spacing: 1.6px;
      color: #e879f9;
      margin: 0 0 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .nb-hint { font-size: 10px; color: #64748b; letter-spacing: 0.6px; }
    .nb-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 10px;
    }
    .nb-btn {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
      background: #1a1533;
      border: 1px solid #2f2556;
      border-radius: 10px;
      padding: 12px 14px 12px 18px;
      color: #f1f5f9;
      text-align: left;
      cursor: pointer;
      overflow: hidden;
      transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
    }
    .nb-btn:hover {
      transform: translateY(-2px);
      border-color: var(--nb-color);
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
    }
    .nb-spine {
      position: absolute;
      left: 0; top: 0; bottom: 0;
      width: 5px;
      background: var(--nb-color);
    }
    .nb-icon { font-size: 18px; }
    .nb-title { font-weight: 700; font-size: 14px; }
    .nb-status { font-size: 11px; color: #94a3b8; font-family: ui-monospace, monospace; }
    dialog.nb-modal {
      width: min(520px, 92vw);
      background: #131024;
      color: #f1f5f9;
      border: 1.5px solid #e879f9;
      border-radius: 16px;
      padding: 22px 24px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
    }
    dialog.nb-modal::backdrop { background: rgba(7, 5, 16, 0.72); backdrop-filter: blur(2px); }
    .modal-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .modal-title { font-size: 20px; font-weight: 800; margin: 0; }
    .close-btn {
      background: #1f193b; border: 1px solid #3c2f6e; color: #cbd5e1;
      border-radius: 8px; padding: 4px 10px; cursor: pointer; font-family: ui-monospace, monospace;
    }
    .modal-status { font-family: ui-monospace, monospace; font-size: 12px; color: #22d3ee; margin: 0 0 12px; }
    .modal-topics { margin: 0 0 14px; padding-left: 18px; color: #cbd5e1; font-size: 14px; line-height: 1.6; }
    .modal-code {
      background: #0b0816;
      border: 1px solid #2b214d;
      border-radius: 10px;
      padding: 12px 14px;
      overflow-x: auto;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12.5px;
      color: #67e8f9;
      margin: 0 0 16px;
    }
    .modal-link {
      display: inline-block;
      font-family: ui-monospace, monospace;
      font-size: 12.5px;
      color: #0d0a1a;
      background: #22d3ee;
      padding: 7px 14px;
      border-radius: 8px;
      font-weight: 700;
    }
    .modal-link:hover { background: #67e8f9; text-decoration: none; }
  </style>
</head>
<body>
  <div class="bar">
    <span><strong>${safeUser}</strong> / README.md</span>
    <span>Interactive Local Preview (GitHub Dark)</span>
  </div>
  <div class="studio-wrap">
    <img src="./assets/studio.svg" alt="Pixel Studio" />
    <button class="shelf-hotspot" id="shelf-btn" title="Click to open interactive notebooks"></button>
  </div>
  <div class="caption">The monitor scrolls my latest public commits · the shelf holds a book for each language · the window reflects live weather in ${safeCity}.</div>
  <img src="./assets/about.svg" alt="About" />
  <img src="./assets/stats.svg" alt="Stats" />
  <img src="./assets/activity.svg" alt="Activity" />
  <img src="./assets/stack.svg" alt="Tech Stack" />

  <section class="nb-card" id="notebooks">
    <div class="nb-header">
      <span>&gt; NOTEBOOKS</span>
      <span class="nb-hint">CLICK A BOOK OR THE SHELF TO OPEN</span>
    </div>
    <div class="nb-grid">
      ${bookButtons}
    </div>
  </section>

  <div class="caption"><a href="https://github.com/${encodeURIComponent(config.username)}">@${safeUser}</a> · Cyberpunk Pixel Studio · Auto-updated with GitHub Actions</div>

  <dialog class="nb-modal" id="nb-modal">
    <div class="modal-top">
      <h2 class="modal-title" id="m-title"></h2>
      <button class="close-btn" id="m-close">ESC ✕</button>
    </div>
    <p class="modal-status" id="m-status"></p>
    <ul class="modal-topics" id="m-topics"></ul>
    <pre class="modal-code" id="m-code"></pre>
    <a class="modal-link" id="m-link" target="_blank" rel="noreferrer">View repositories →</a>
  </dialog>

  <script>
    const NOTEBOOKS = ${notebooksJson};
    const USERNAME = ${JSON.stringify(config.username)};
    const modal = document.getElementById("nb-modal");
    const openNotebook = (nb) => {
      if (!nb) return;
      document.getElementById("m-title").textContent = (nb.icon || "📘") + " " + nb.title;
      document.getElementById("m-status").textContent = "STATUS // " + (nb.status || "");
      const ul = document.getElementById("m-topics");
      ul.innerHTML = "";
      (nb.topics || []).forEach((t) => {
        const li = document.createElement("li");
        li.textContent = t;
        ul.appendChild(li);
      });
      document.getElementById("m-code").textContent = nb.snippet || "";
      const url = nb.repoLanguage
        ? "https://github.com/" + USERNAME + "?tab=repositories&language=" + encodeURIComponent(nb.repoLanguage)
        : "https://github.com/" + USERNAME + "?tab=repositories";
      document.getElementById("m-link").href = url;
      modal.style.borderColor = nb.color || "#e879f9";
      modal.showModal();
    };
    document.querySelectorAll(".nb-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        openNotebook(NOTEBOOKS.find((n) => n.id === btn.dataset.id));
      });
    });
    document.getElementById("shelf-btn").addEventListener("click", () => {
      document.getElementById("notebooks").scrollIntoView({ behavior: "smooth", block: "center" });
    });
    document.getElementById("m-close").addEventListener("click", () => modal.close());
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });
  </script>
</body>
</html>
`;
}

async function main() {
  fs.mkdirSync(ASSETS, { recursive: true });
  const localTime = getLocalTimeParts(config.weather.timezone);
  const [weather, gh] = await Promise.all([
    fetchWeather(config.weather),
    fetchGitHubData(config.username),
  ]);

  const data = { ...gh, weather, localTime };

  fs.writeFileSync(path.join(ASSETS, "studio.svg"), renderStudioSvg(config, data), "utf8");
  fs.writeFileSync(path.join(ASSETS, "about.svg"), renderAboutSvg(config, data), "utf8");
  fs.writeFileSync(path.join(ASSETS, "stats.svg"), renderStatsSvg(config, data), "utf8");
  fs.writeFileSync(path.join(ASSETS, "activity.svg"), renderActivitySvg(config, data), "utf8");
  fs.writeFileSync(path.join(ASSETS, "stack.svg"), renderStackSvg(config, data), "utf8");
  fs.writeFileSync(path.join(ROOT, "README.md"), buildReadme(), "utf8");
  fs.writeFileSync(path.join(ROOT, "preview.html"), buildPreviewHtml(), "utf8");

  console.log(
    `[done] Generated 5 SVGs + README.md + preview.html (weather: ${weather.temp}°C code=${weather.code}, IST ${String(localTime.hour).padStart(2, "0")}:${String(localTime.minute).padStart(2, "0")})`
  );
}

main();
