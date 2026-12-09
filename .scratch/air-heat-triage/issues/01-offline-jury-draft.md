# 01: Offline Rotterdam tree-triage draft

Status: in-progress

Draft branch: `draft/air-heat-triage`

**What to build:** A five-minute jury walkthrough where a planner compares 0, 10 and 20 proposed trees in one Rotterdam pilot, reads the evidence and checks one suggested site. The saved browser preview works offline; provide the spatial data and ranked points for the QGIS workflow.

**Blocked by:** None.

- [x] One documented study window, with independently checkable source coverage. [Sources and RD bounds](../../../data/pilot/sources.md)
- [x] Rankings reproduce byte-for-byte, honour known exclusions and spacing, and don't double count overlapping crown area. [Ranked pilot output](../../../data/pilot/proposed_trees.csv) and verification below.
- [x] The browseable 10- and 20-tree views agree with the ranked rows, show actual counts, and explain each site's limitations. [Briefing](../../../data/pilot/briefing.html)
- [x] Weather, NO₂, heat screening and carbon are clearly distinguished; a SimStadt result is attributed to its own scenario. [Sources](../../../data/pilot/sources.md) and [reference scenario](../../../data/pilot/scenario.md)
- [x] Offline browser walkthrough and static backup are usable on the local machine. [Baseline](../../../data/pilot/baseline.png) and [proposal](../../../data/pilot/proposal.png) captures.

## Comments

**Checks:** Verify geometry and repeatability on the public pilot, run the Python regression suite, and check the local browser flow with networking disabled. Report unsupported evidence and untested software in the handoff.

**Verify:** `uv run --offline --python 3.12 --no-project --with-requirements src/requirements.txt python -m pytest -q -p no:cacheprovider` passed 33 tests. Two pilot runs produced the same CSV SHA-256 (`49a61779bc4e4399b45d53d648451d17126c3d1cf66dd01e188de42fb077ded9`). An independent geometry check found all 20 stems inside mapped candidate ground, more than 2 m from known exclusions and at least 6 m apart. The union of crown buffers matched aggregate incremental area for each budget. The browser opened a separate copy of the demo with offline mode enabled; verified 0, 10 and 20 sites, 502 and 1,004 m², site details, four NO₂ map cells and no browser errors. GeoPackage layers were reopened and checked programmatically. Independent review confirmed the final missing-NO₂ handling and sensitive-use uncertainty. The local demo is ready for team review; a native QGIS project and a new SimStadt run were not tested.
