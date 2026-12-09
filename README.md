# Citywide Air and Tree Triage

Start at the [project context](docs/index.md) for the Rotterdam and Amsterdam specification, implementation plan, and diagrams. The citywide workflow is planned. The launch and rebuild instructions below are for the existing offline Afrikaanderplein demo.

**Open [the offline 3D city viewer](data/pilot/viewer.html)** in a current browser. The viewer uses [CityJSON Ninja’s rendering library](https://github.com/cityjson/cityjson-threejs-loader) and real 3DBAG geometry for the 500 × 500 m Afrikaanderwijk pilot. Drag to orbit, scroll to zoom, and use **Objects** to search, expand buildings into parts, or inspect the detailed **LoD2.2** roofs. Switch to **Planting sites** or **Evidence** to show the ground map with the scenarios or evidence layers.

The [offline 2D briefing](data/pilot/briefing.html) has the same budgets, ranked sites and ground evidence. Backup: [baseline snapshot](data/pilot/baseline.png) and [20-tree snapshot](data/pilot/proposal.png).

### Five-minute walkthrough

1. **0:00–1:15:** Orbit the 3D model, then open **Planting sites** on **Baseline** to point out Afrikaanderplein on the ground map. Open **Evidence** and switch from low green cover to annual NO₂. The KNMI air temperature is a single station observation; the NO₂ layer is modelled annual background on 1 km cells.
2. **1:15–2:45:** Open **Planting sites**, switch from 10 to 20 trees, and select one site from the list or map. Show how exclusions and spacing narrow the field. The area metric is illustrated crown coverage, with existing canopy unassessed.
3. **2:45–3:45:** Show the [SimStadt reference case](data/pilot/scenario.md). It found lower cooling and higher heating demand for its own planting scenario, separately from this recommendation map.
4. **3:45–4:30:** Explain what the planner would check next: utilities, soil, permission and roadside ventilation. Hold the final 30 seconds for questions.

See the [pilot sources](data/pilot/sources.md), [original pilot specification](Specs.md) and [first-build plan](.scratch/air-heat-triage/plan.md).

The automated ranking is a transparent search: it favours each tree's additional crown area and locations with low surrounding green cover, subject to known exclusions and minimum spacing. You can trace every recommendation to a score and the remaining field checks.

### Regenerate the demo

From the project directory with Python 3.12 and `uv` available in PowerShell:

```powershell
uv run --python 3.12 --no-project --with-requirements src/requirements.txt python src/rank_trees.py --input data/pilot/pilot.gpkg --output data/pilot/proposed_trees.csv
uv run --python 3.12 --no-project --with-requirements src/requirements.txt python src/render_demo.py --input data/pilot/pilot.gpkg --sites data/pilot/proposed_trees.csv --evidence data/pilot/evidence.json --output data/pilot/briefing.html --link-viewer
```

To regenerate the 3D viewer from the checked-in model, also install Node.js 18 or later and npm. The three commands below are for rebuilding; presenting only requires opening `data/pilot/viewer.html` in a WebGL 2 browser.

```powershell
npm.cmd --prefix src/viewer ci
npm.cmd --prefix src/viewer run build
uv run --python 3.12 --no-project --with-requirements src/requirements.txt python -m src.render_viewer --input data/pilot/pilot.gpkg --sites data/pilot/proposed_trees.csv --evidence data/pilot/evidence.json --model data/pilot/buildings.city.json.gz --output data/pilot/viewer.html
```

In QGIS, add the GeoPackage layers from `data/pilot/pilot.gpkg`. Import `proposed_trees.csv` as delimited text, with X `x_rd`, Y `y_rd` and geometry CRS `EPSG:28992`. Use the numeric `rank` field to filter the first ten rows. `data/pilot/no2.tif` retains the 1 km source grid. A native QGIS project and a new SimStadt run are not part of this preview.

---

## Hackathon template

A starting point for a team hackathon project with people and coding agents, with the [agent-harness](https://github.com/luca-bettermann/agent-harness) skills installed and set up. hello

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/environment-dark.svg">
  <img alt="Instructions sit above Knowledge, Tasks and Code and instruct each of them; retro loops on Instructions. Knowledge and Tasks connect by scope and promote, Tasks and Code by implement and close; verify loops on Code." src=".github/environment-light.svg">
</picture>

Each arrow is a skill you call in your agent:

| Call | What it does |
| --- | --- |
| `/scope` | grills you on an idea, then cuts it into issues with acceptance criteria |
| `/implement` | works one issue on its own branch |
| `/verify` | checks the work against every criterion |
| `/close` | ticks the criteria, writes the outcome, merges |
| `/promote` | moves what lasts into `docs/` |
| `/retro` | proposes changes to `AGENTS.md` and the skills |

`AGENTS.md` says where code, data, knowledge and tasks go. The [agent-harness README](https://github.com/luca-bettermann/agent-harness#readme) explains the concept.

## Start

1. Click **Use this template**, clone your new repository and run `git config pull.rebase true` in it once.
2. Write your mission at the top of `docs/index.md`. The `docs/` folder opens as an [Obsidian](https://obsidian.md) vault.
3. Pick your task manager. By default, tasks are local Markdown files in `.scratch/`. For Linear, connect its MCP server (Claude Code: `claude mcp add --transport http linear-server https://mcp.linear.app/mcp`, then sign in through `/mcp`) and tell your agent: "We use Linear, team ABC."
4. Run `/scope`.

<details>
<summary><strong>Windows: Claude Code doesn't list the skills</strong></summary>

Git on Windows checks out the links in `.claude/skills/` as plain text files unless symbolic links are enabled. Turn on Developer Mode and clone with `git clone -c core.symlinks=true …`, or replace the folder with a junction from the repository root:

```bat
rmdir /s /q .claude\skills
mklink /J .claude\skills .agents\skills
```

</details>

## Beyond the hackathon

The skills are [agent-harness](https://github.com/luca-bettermann/agent-harness) v1.0.0, built from [Matt Pocock's skills](https://github.com/mattpocock/skills). For your own projects, install them with `npx skills add luca-bettermann/agent-harness -g` and run `/setup-agent-harness` in each project.

## License

MIT, see [LICENSE](LICENSE). The skills carry Matt Pocock's MIT license in each folder they are built from.
