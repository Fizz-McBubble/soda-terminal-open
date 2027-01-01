# Soda Terminal

**Zenless Zone Zero · Team and Drive Disc planner**

[Open in English](https://sodaterminal.com/?lang=en) · [简体中文](https://sodaterminal.com/?lang=zh-CN) · [Help & Privacy](https://sodaterminal.com/system/help?lang=en) · [Join Discord](https://discord.gg/mf6ys8gXRj)

## 导入工具国内下载 · Windows installers

官网打不开时，可直接从 CNB 下载。安装后回到「扫描与导入」，点击对应工具的「连接」。两个安装包均未签名。

If the website is unavailable, download the tools from CNB. Both installers are unsigned. After installation, open Scan & Import and select Connect.

| 工具 · Tool | 国内直连 · CNB | 发行说明 · Releases |
| --- | --- | --- |
| 资产快读 · Quick Read | [下载 · v1.3.3](https://cnb.cool/soda-terminal/tool-downloads/-/releases/download/asset-quick-read-v1.3.3/SodaTerminal-AssetReader-Setup-1.3.3.exe) | [CNB](https://cnb.cool/soda-terminal/tool-downloads/-/releases/tag/asset-quick-read-v1.3.3) |
| 画面扫描 · Screen Scan | [下载 · v1.5.3](https://cnb.cool/soda-terminal/tool-downloads/-/releases/download/scanner-installer-v1.5.3/Soda-Scanner-Setup.exe) | [CNB](https://cnb.cool/soda-terminal/tool-downloads/-/releases/tag/scanner-installer-v1.5.3) |

<details>
<summary>安装包校验值 · SHA-256</summary>

- Quick Read v1.3.3  `a03ef9eda7bab215a805a233c0c8f450632e87038592f32062ca4a7323b50f40`
- Screen Scan v1.5.3  `030ee48a4e05dc3cc1a0e8f0530c6ddb1c3af92b2951dc8a4caf30969f8f282c`

</details>

[全部版本 · All releases](https://cnb.cool/soda-terminal/tool-downloads/-/releases)

## Team planning

Build teams with the Agents and Drive Discs you own. Save a team, then select it under **Build Another Team** to keep its Agents and Discs out of the next recommendation.

[See two teams share one inventory](https://sodaterminal.com/en/two-teams/) · Explore all 36 slots in a worked example before you import anything.

[![Two teams, 36 Drive Discs and zero overlap in this sample](public/en/two-teams/preview.png)](https://sodaterminal.com/en/two-teams/)

Soda Terminal is a fan project. To try your own inventory, create a local account. Review a compatible JSON file before importing, or read the risk notice before using optional capture tools.

## Build from source

This source release carries forward Soda Terminal’s existing algorithm, UI, saved-account semantics, and release checks. The calculation carrier runs in the browser; this is not a new product implementation. Install with `pnpm install --frozen-lockfile`, then run `pnpm source:check`, `pnpm typecheck`, `pnpm test`, and `pnpm build`. The build checks every source pin before starting, verifies the approved media inventory, and emits an offline manifest.

The SOURCE-MANIFEST identity is the pinned source identity. A normal build uses that ID unchanged; explicit compatibility builds append `-compat32` or `-compat33`, and enabled usage-statistics builds append `-usage`. Dual recovery flags are rejected. Build mode IDs never change the source pin.

One canonical generated ranking input is transported as ordered, SHA-256-pinned byte chunks because the intact file exceeds the 25 MiB package-file limit. On first `pnpm source:check` or `pnpm build`, every chunk and recipe is verified, then the exact ignored target is created only if absent. A mismatched existing target is rejected without being overwritten. Materialization does not refresh any source pin.

After editing this public source release, review your diff and run the affected checks first. Then explicitly run `pnpm source:refresh` to refresh SOURCE-MANIFEST.json and derive a new source identity; build never refreshes it automatically. Name newly added or deliberately removed release files with `pnpm source:refresh --add src/path/to/new.ts --remove src/path/to/retired.ts`. Only public release paths are accepted, and a missing pinned file is an error until explicitly removed. To change the chunked ranking input, first materialize it with `pnpm source:check`, edit it, then run `node scripts/source-manifest.mjs --repack src/gameDataPacks/generated/team-system-ranking.v1.json`. A smaller chunk count needs a fresh private source export to retire the old parts. Review and commit the refreshed manifest together with your source changes, then run `pnpm source:check` and `pnpm build`. The identity is a content pin, not proof of maintainer review, media licensing, or correctness; media clearance must be updated separately when changing media.

`deploy/cloudflare/prepare.mjs` checks the built Static Assets candidate; the Scanner download manifest remains pinned and must be updated and verified for each Scanner release. Soda-owned code is MIT licensed (`LICENSE`); third-party terms are in `public/third-party-notices.txt` and `src/upstream/genshinOptimizer/NOTICE.md`.
