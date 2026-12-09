# 03: Street-level dispersion in the live wind model

Status: in-progress
Assignee: Ozgun Balaban (with Claude)
Blocked by: 01, 02

## What

Carry pollutants through the live street-level wind solver (`/windsim`, 5 m cells), so the
page shows how the regional industrial plume and local traffic spread through streets,
courtyards and across the square: at pedestrian height and in 3D.

## Acceptance criteria

- [x] The GPU solver transports two passive pollutants with the resolved wind and a turbulent
      diffusivity from its eddy viscosity: the regional plume entering at the upwind boundary,
      and traffic from a street line source.
- [x] Mass balance: in a test case with no buildings, uniform wind and one line source, the
      flux leaving the domain matches the source rate within 10% once settled.
- [x] The regional inflow at each height comes from the regional plume model for the same wind,
      pollutant and sectors.
- [x] The traffic source rate is stated with its assumptions (traffic volume, emission factor)
      and their sources.
- [x] The page shows concentration at 1.75 m and colours particles by concentration in 3D, with
      the two contributions switchable.
- [ ] The page labels the result as coarse and not validated; where possible it is compared once
      with a Luchtmeetnet station.

## Comments

**Checks** (Claude, branch regional-plume-03)

- Transport: D3Q7 advection–diffusion for two pollutants in `lbm.js`, diffusivity from a
  base value plus the LES eddy viscosity (Sc_t 0.7). Seen in the browser pane: the street
  plume follows the canyon downwind.
- Mass balance: `verify/regional-plume-03/mass-balance.js` gives exact link fluxes of
  1.008, 1.005, 1.004, 1.016 and 1.027 of the source at planes 13–62 (criterion: within 10%).
  Before the side-boundary fix it was 0.955 to 0.821, so the check fails when the boundary is
  wrong.
- Regional inflow: `pollution.test.js` checks one stack straight upwind against the Gaussian
  formula at the layer heights and the top, nothing from a downwind stack, and nothing with
  the sector off. In the page, from 255° at 5 m/s: 4.0 µg/m³ at the upwind side.
- Traffic: 10,000 vehicles a day × 0.29 g/km NOx = 33.6 µg/s per metre (tested), stated in
  the panel with its basis and the TNO report to replace it with.
- Display: 1.75 m map (lowest cell) and 3D particles coloured by NOx, with industry and traffic
  switchable. From 255°: mean 4.3 and highest 8.1 µg/m³; traffic alone highest 4.1.
- Open: the Luchtmeetnet comparison (criterion 6) is not done; the labels are.
