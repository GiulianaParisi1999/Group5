# 03: Street-level dispersion in the live wind model

Status: in-progress
Assignee: Ozgun Balaban (with Claude)
Blocked by: 01, 02

## What

Carry pollutants through the live street-level wind solver (`/windsim`, 5 m cells), so the
page shows how the regional industrial plume and local traffic spread through streets,
courtyards and across the square: at pedestrian height and in 3D.

## Acceptance criteria

- [ ] The GPU solver transports two passive pollutants with the resolved wind and a turbulent
      diffusivity from its eddy viscosity: the regional plume entering at the upwind boundary,
      and traffic from a street line source.
- [ ] Mass balance: in a test case with no buildings, uniform wind and one line source, the
      flux leaving the domain matches the source rate within 10% once settled.
- [ ] The regional inflow at each height comes from the regional plume model for the same wind,
      pollutant and sectors.
- [ ] The traffic source rate is stated with its assumptions (traffic volume, emission factor)
      and their sources.
- [ ] The page shows concentration at 1.75 m and colours particles by concentration in 3D, with
      the two contributions switchable.
- [ ] The page labels the result as coarse and not validated; where possible it is compared once
      with a Luchtmeetnet station.

## Comments
