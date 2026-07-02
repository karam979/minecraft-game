/* ------------------------------------------------------------------
   Minecraft JS — game logic
   Everything lives on one Game object so we don't leak globals.
------------------------------------------------------------------ */

// The starting map. Row 0 is the surface (grass + a few trees),
// then dirt, then rock going down. Chopped/mined tiles turn to "empty".
const INITIAL_WORLD = [
  ["grass", "grass", "tree", "grass", "grass", "tree", "grass", "grass", "grass", "tree", "grass", "grass"],
  ["dirt",  "dirt",  "dirt", "dirt",  "dirt",  "dirt", "dirt",  "dirt",  "dirt",  "dirt", "dirt",  "dirt"],
  ["dirt",  "dirt",  "dirt", "rock",  "dirt",  "dirt", "dirt",  "dirt",  "rock",  "dirt", "dirt",  "dirt"],
  ["dirt",  "rock",  "dirt", "rock",  "dirt",  "dirt", "rock",  "dirt",  "rock",  "dirt", "rock",  "dirt"],
  ["rock",  "rock",  "rock", "rock",  "dirt",  "rock", "rock",  "rock",  "rock",  "rock", "rock",  "rock"],
  ["rock",  "rock",  "rock", "rock",  "rock",  "rock", "rock",  "rock",  "rock",  "rock", "rock",  "rock"],
];

// Which tool clears which tile.
const TOOL_TARGET = { axe: "tree", pickaxe: "rock", shovel: "dirt" };
const KEY_TO_TOOL = { "1": "axe", "2": "pickaxe", "3": "shovel" };

const Game = {
  world: [],
  inventory: {},          // { tree: 2, rock: 5, ... }
  selection: null,        // { kind: "tool", tool } or { kind: "place", tile }

  // element refs
  worldEl: null,
  toolbarEl: null,
  inventoryEl: null,
  statusEl: null,

  init() {
    this.worldEl = document.getElementById("world");
    this.toolbarEl = document.getElementById("toolbar");
    this.inventoryEl = document.getElementById("inventory");
    this.statusEl = document.getElementById("status");

    this.worldEl.style.setProperty("--cols", INITIAL_WORLD[0].length);
    this.resetWorld();

    this.toolbarEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".tool");
      if (btn) this.selectTool(btn.dataset.tool);
    });

    this.worldEl.addEventListener("click", (e) => {
      const tile = e.target.closest(".tile");
      if (tile) this.clickTile(Number(tile.dataset.row), Number(tile.dataset.col));
    });

    this.inventoryEl.addEventListener("click", (e) => {
      const slot = e.target.closest(".inv-slot");
      if (slot) this.selectInventory(slot.dataset.tile);
    });

    document.getElementById("resetBtn").addEventListener("click", () => this.resetWorld());

    document.addEventListener("keydown", (e) => {
      if (KEY_TO_TOOL[e.key]) this.selectTool(KEY_TO_TOOL[e.key]);
    });
  },

  // --- state helpers ---------------------------------------------

  setStatus(msg, warn = false) {
    this.statusEl.textContent = msg;
    this.statusEl.classList.toggle("warn", warn);
  },

  // --- selection -------------------------------------------------

  selectTool(tool) {
    this.selection = { kind: "tool", tool };
    this.renderInventory();      // clears any placing highlight
    [...this.toolbarEl.querySelectorAll(".tool")].forEach((btn) =>
      btn.classList.toggle("selected", btn.dataset.tool === tool)
    );
    this.setStatus(`${cap(tool)} selected — click a ${TOOL_TARGET[tool]} tile.`);
  },

  selectInventory(tile) {
    if (!this.inventory[tile]) return;
    this.selection = { kind: "place", tile };
    [...this.toolbarEl.querySelectorAll(".tool")].forEach((b) => b.classList.remove("selected"));
    this.renderInventory();
    this.setStatus(`Holding ${tile} — click an empty space to place it.`);
  },

  // --- clicking the world ----------------------------------------

  clickTile(row, col) {
    const type = this.world[row][col];

    if (!this.selection) {
      this.setStatus("Pick a tool or an inventory block first.", true);
      return;
    }

    if (this.selection.kind === "tool") {
      const target = TOOL_TARGET[this.selection.tool];
      if (type === target) {
        this.removeTile(row, col);
      } else if (type === "empty") {
        this.setStatus("Nothing here to remove.", true);
      } else {
        this.setStatus(`The ${cap(this.selection.tool)} can't remove ${type}. Try the right tool.`, true);
      }
      return;
    }

    // placing from inventory
    if (this.selection.kind === "place") {
      if (type === "empty") {
        this.placeFromInventory(row, col, this.selection.tile);
      } else {
        this.setStatus("That space is already taken.", true);
      }
    }
  },

  removeTile(row, col) {
    const type = this.world[row][col];
    this.world[row][col] = "empty";
    this.addToInventory(type);
    this.renderTile(row, col, "breaking");
    this.setStatus(`Collected 1 ${type}.`);
  },

  placeFromInventory(row, col, tile) {
    this.world[row][col] = tile;
    this.inventory[tile]--;
    if (this.inventory[tile] <= 0) {
      delete this.inventory[tile];
      this.selection = null;
      this.setStatus(`Placed the last ${tile}.`);
    } else {
      this.setStatus(`Placed 1 ${tile}. ${this.inventory[tile]} left.`);
    }
    this.renderTile(row, col, "placing");
    this.renderInventory();
  },

  addToInventory(tile) {
    this.inventory[tile] = (this.inventory[tile] || 0) + 1;
    this.renderInventory();
  },

  // --- reset -----------------------------------------------------

  resetWorld() {
    this.world = INITIAL_WORLD.map((row) => [...row]);   // fresh deep copy
    this.inventory = {};
    this.selection = null;
    [...this.toolbarEl.querySelectorAll(".tool")].forEach((b) => b.classList.remove("selected"));
    this.renderWorld();
    this.renderInventory();
    this.setStatus("World reset. Pick a tool to get started.");
  },

  // --- rendering -------------------------------------------------

  renderWorld() {
    this.worldEl.innerHTML = "";
    for (let r = 0; r < this.world.length; r++) {
      for (let c = 0; c < this.world[r].length; c++) {
        const tile = document.createElement("button");
        tile.type = "button";
        tile.dataset.row = r;
        tile.dataset.col = c;
        tile.className = `tile tile-${this.world[r][c]}`;
        tile.setAttribute("aria-label", `${this.world[r][c]} at row ${r + 1}, column ${c + 1}`);
        this.worldEl.appendChild(tile);
      }
    }
  },

  // Repaint a single tile in place (cheaper than re-rendering the grid).
  renderTile(row, col, animClass) {
    const tile = this.worldEl.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    if (!tile) return;
    const type = this.world[row][col];
    tile.className = `tile tile-${type}`;
    tile.setAttribute("aria-label", `${type} at row ${row + 1}, column ${col + 1}`);
    if (animClass) {
      // restart the animation each time
      void tile.offsetWidth;
      tile.classList.add(animClass);
      tile.addEventListener("animationend", () => tile.classList.remove(animClass), { once: true });
    }
  },

  renderInventory() {
    const types = Object.keys(this.inventory);
    this.inventoryEl.innerHTML = "";
    document.getElementById("invEmpty").hidden = types.length > 0;

    for (const tile of types) {
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "inv-slot";
      slot.dataset.tile = tile;
      if (this.selection && this.selection.kind === "place" && this.selection.tile === tile) {
        slot.classList.add("selected");
      }
      slot.innerHTML =
        `<span class="swatch tile-${tile}"></span><span class="count">${this.inventory[tile]}</span>`;
      slot.setAttribute("aria-label", `${this.inventory[tile]} ${tile}, click to place`);
      this.inventoryEl.appendChild(slot);
    }
  },
};

function cap(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

document.addEventListener("DOMContentLoaded", () => Game.init());
