# Publishing `mepherxd` Profile README

1. **Preview locally:** Open [`preview.html`](./preview.html) in your browser.
2. **Customize anything:** Edit [`config.json`](./config.json) (bio, weather city/coords, colors, `starterBooks`, or `techStackOverride`), then run:
   ```bash
   node scripts/generate.mjs
   ```
3. **Publish to GitHub:**
   - Create a **public** repository named **`mepherxd`** under your GitHub account (`github.com/mepherxd/mepherxd`).
   - Push this folder to the `main` branch.
   - GitHub automatically displays `README.md` at the top of your profile.
4. **Auto-updates (already configured):**
   - The workflow [`.github/workflows/update-readme.yml`](./.github/workflows/update-readme.yml) runs **every hour** (and can be triggered manually from the **Actions** tab).
   - It updates Margao, Goa live weather, the IST sky & clock, public commits, language books, and stats.
5. **Optional — count private contributions safely:**
   - Create a fine-grained GitHub Personal Access Token (or classic token with `read:user`) and add it under **Settings → Secrets and variables → Actions → New repository secret** as **`GH_STATS_TOKEN`**.
   - Only contribution **counts** are pulled—private repo names and commit messages are never displayed.
