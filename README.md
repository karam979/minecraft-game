# Minecraft JS

A small 2D version of Minecraft built with plain HTML, CSS and JavaScript — no
libraries, no build step. Pick a tool, break the matching tiles, collect them in
your inventory, and place them back wherever you want.

**[Play it here](game.html)** (or open `index.html` for the rules first).

## Description

The world is a hardcoded 2D array of tiles (grass, dirt, rock, tree). Three tools
each clear one tile type:

| Tool | Removes |
| --- | --- |
| Axe | Tree |
| Pickaxe | Rock |
| Shovel | Dirt |

Removing a tile drops it into the inventory. Click an inventory slot and then an
empty space to put a block back down. There's a reset button that rebuilds the
original world from the array.

Files are split the usual way:

- `index.html` — landing page + tutorial
- `game.html` — the game itself
- `style.css` — everything visual (tile textures are pure CSS)
- `script.js` — all logic, wrapped in one `Game` object

## Running it

No server needed. Clone the repo and open `index.html` in a browser:

```bash
git clone <your-repo-url>
cd minecraft-js
open index.html   # or just double-click it
```

## Extra features I added

- Full inventory with counts (not just the last tile)
- Place blocks back into any empty space
- Pop in / pop out animation when tiles change
- Keyboard shortcuts — `1` `2` `3` switch tools
- Responsive layout down to phone width
- Status line that tells you what's happening (and warns on the wrong tool)

## What I found hard
 the trickiest part was deciding what a
removed tile should turn into, and keeping the toolbar/inventory selection states
from fighting each other (you're either mining or placing, never both).

## Known bugs

- Chopping a surface tree leaves an air gap instead of grass — by design, but it
  looks a little odd.
- inventory doesnt show rocks and sand color icon 

## Assignment review
this assignment was fun and learned alot from it
