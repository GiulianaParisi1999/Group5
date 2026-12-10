# New condition for this round: global Internet blackout

Issued by the organisers on the last evening, verbatim:

> 🚨 BREAKING: GLOBAL INTERNET BLACKOUT 🚨
>
> As you may have seen in today's newspaper below, the global Internet has gone down. No cloud, no
> APIs, no streaming data, no remote servers.
>
> Your new brief: your solution must still work!
>
> In your pitch tomorrow, show (as part of your demo) or at least explain how your solution would
> keep running in a global Internet blackout. Think: what runs locally, what data you store, what
> you do when sensors or services go silent, what's client-side and who still gets helped.
>
> Everything else stays the same: same team, same element, same theme, same deadline.
>
> Good luck and hack calm!

## What this means for our current app (the starting point)

What already runs locally: the SvelteKit app builds to static files (`npm run build`); the plume
model, the smog triage, the source tracing and the lattice-Boltzmann wind solver all run in the
browser (JavaScript and Web Workers, WebGL for particles). The regional dataset and the January
2017 episode are files served with the app.

What breaks today without the Internet:

- the base map tiles (OpenFreeMap) and their fonts;
- the forecast mode (`/smog`, Open-Meteo fetched in the browser);
- the 3D city models and any other remote tile source (`/plume3d`, `city3d.js`);
- refreshing data: `scripts/plume-data.js`, `scripts/plume-episode.js` (KNMI, Luchtmeetnet,
  ERA5) only work online.
