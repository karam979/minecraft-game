// the smallest and biggest world the player is allowed to make
var MIN_WIDTH = 5;
var MAX_WIDTH = 20;
var MIN_HEIGHT = 3;
var MAX_HEIGHT = 10;

// startWorld is the world we can reset back to
// world is the one we actually play with
var startWorld = [];
var world = [];

// which tool is picked right now ("axe", "pickaxe", "shovel" or "")
var selectedTool = "";

// which inventory block is picked to place ("" if none)
var selectedBlock = "";

// inventory counts, example: { tree: 2, rock: 1 }
var inventory = {};

// which tool removes which tile
var toolRemoves = {
  axe: "tree",
  pickaxe: "rock",
  shovel: "dirt"
};

// the emoji to show on each tile
var tileEmoji = {
  tree: "🌳",
  grass: "",
  dirt: "",
  rock: "",
  empty: ""
};


// keep a number between a min and a max
function clamp(value, min, max) {
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return value;
}


// build a brand new random world of the given size
function makeWorld(width, height) {
  var newWorld = [];

  for (var r = 0; r < height; r++) {
    var row = [];
    for (var c = 0; c < width; c++) {
      var type;

      if (r === 0) {
        // top row is grass, with some trees growing on it
        if (Math.random() < 0.3) {
          type = "tree";
        } else {
          type = "grass";
        }
      } else if (r === height - 1) {
        // the bottom row is always rock
        type = "rock";
      } else {
        // middle rows are mostly dirt with a few rocks mixed in
        if (Math.random() < 0.25) {
          type = "rock";
        } else {
          type = "dirt";
        }
      }

      row.push(type);
    }
    newWorld.push(row);
  }

  // make sure every tile type shows up at least once, no matter the size
  makeSureExists(newWorld, "tree", 0, 0);
  makeSureExists(newWorld, "grass", 0, width - 1);
  makeSureExists(newWorld, "dirt", 1, 0);
  makeSureExists(newWorld, "rock", height - 1, 0);

  return newWorld;
}


// if a tile type is not in the world yet, place one at the given spot
function makeSureExists(w, type, row, col) {
  var found = false;

  for (var r = 0; r < w.length; r++) {
    for (var c = 0; c < w[r].length; c++) {
      if (w[r][c] === type) {
        found = true;
      }
    }
  }

  if (found === false) {
    w[row][col] = type;
  }
}


// copy startWorld into world (so reset works)
function loadWorld() {
  world = [];
  for (var r = 0; r < startWorld.length; r++) {
    var row = [];
    for (var c = 0; c < startWorld[r].length; c++) {
      row.push(startWorld[r][c]);
    }
    world.push(row);
  }
}


// read the size boxes and make a new world from them
function newWorld() {
  var width = Number(document.getElementById("widthInput").value);
  var height = Number(document.getElementById("heightInput").value);

  // if the box is empty or not a number, use a default size
  if (!width) {
    width = 10;
  }
  if (!height) {
    height = 5;
  }

  // keep the size inside the allowed range
  width = clamp(width, MIN_WIDTH, MAX_WIDTH);
  height = clamp(height, MIN_HEIGHT, MAX_HEIGHT);

  // show the fixed value back in the box
  document.getElementById("widthInput").value = width;
  document.getElementById("heightInput").value = height;

  startWorld = makeWorld(width, height);
  loadWorld();
  inventory = {};
  selectedTool = "";
  selectedBlock = "";
  clearToolHighlight();

  drawWorld();
  drawInventory();
  showMessage("New world created! Pick a tool to start.");
}


// draw all the tiles on the page
function drawWorld() {
  var worldDiv = document.getElementById("world");
  worldDiv.innerHTML = "";

  // set the number of columns to match the world width
  var width = world[0].length;
  worldDiv.style.gridTemplateColumns = "repeat(" + width + ", 40px)";

  for (var r = 0; r < world.length; r++) {
    for (var c = 0; c < world[r].length; c++) {
      var type = world[r][c];

      var tile = document.createElement("button");
      tile.className = "tile " + type;
      tile.textContent = tileEmoji[type];

      // remember the row and column so we know what was clicked
      tile.dataset.row = r;
      tile.dataset.col = c;

      tile.onclick = clickTile;
      worldDiv.appendChild(tile);
    }
  }
}


// when you click a tool button
function pickTool(tool) {
  selectedTool = tool;
  selectedBlock = ""; // can't place and mine at the same time

  clearToolHighlight();
  document.getElementById(tool).classList.add("selected");

  drawInventory();
  showMessage(tool + " selected. Click a " + toolRemoves[tool] + " tile.");
}


// take the highlight off all the tools
function clearToolHighlight() {
  var tools = document.querySelectorAll(".tool");
  for (var i = 0; i < tools.length; i++) {
    tools[i].classList.remove("selected");
  }
}


// when you click a tile in the world
function clickTile() {
  var r = Number(this.dataset.row);
  var c = Number(this.dataset.col);
  var type = world[r][c];

  // if we are holding a block, try to place it
  if (selectedBlock !== "") {
    if (type === "empty") {
      world[r][c] = selectedBlock;
      inventory[selectedBlock] = inventory[selectedBlock] - 1;
      if (inventory[selectedBlock] <= 0) {
        delete inventory[selectedBlock];
        selectedBlock = "";
      }
      drawWorld();
      drawInventory();
      showMessage("Placed a block.");
    } else {
      showMessage("That spot is not empty.");
    }
    return;
  }

  // otherwise we are trying to mine with a tool
  if (selectedTool === "") {
    showMessage("Pick a tool first.");
    return;
  }

  if (type === toolRemoves[selectedTool]) {
    // correct tool, remove the tile
    world[r][c] = "empty";

    // add it to the inventory
    if (inventory[type]) {
      inventory[type] = inventory[type] + 1;
    } else {
      inventory[type] = 1;
    }

    drawWorld();
    drawInventory();
    showMessage("You got 1 " + type + ".");
  } else {
    showMessage("Wrong tool for that tile.");
  }
}


// draw the inventory boxes
function drawInventory() {
  var invDiv = document.getElementById("inventory");
  invDiv.innerHTML = "";

  for (var type in inventory) {
    var item = document.createElement("button");
    item.className = "inv-item " + type;
    item.textContent = tileEmoji[type];

    // show the count number
    var num = document.createElement("span");
    num.className = "num";
    num.textContent = inventory[type];
    item.appendChild(num);

    // highlight it if it is picked
    if (type === selectedBlock) {
      item.classList.add("selected");
    }

    // clicking it means "I want to place this block"
    item.dataset.type = type;
    item.onclick = pickBlock;

    invDiv.appendChild(item);
  }
}


// when you click an inventory item
function pickBlock() {
  selectedBlock = this.dataset.type;
  selectedTool = ""; // not mining anymore

  clearToolHighlight();
  drawInventory();
  showMessage("Now click an empty spot to place the " + selectedBlock + ".");
}


// reset the world back to how it started (same size)
function reset() {
  loadWorld();
  inventory = {};
  selectedTool = "";
  selectedBlock = "";

  clearToolHighlight();
  drawWorld();
  drawInventory();
  showMessage("World reset. Pick a tool to start.");
}


// show a message at the top
function showMessage(text) {
  document.getElementById("message").textContent = text;
}


// connect the buttons
document.getElementById("axe").onclick = function() { pickTool("axe"); };
document.getElementById("pickaxe").onclick = function() { pickTool("pickaxe"); };
document.getElementById("shovel").onclick = function() { pickTool("shovel"); };
document.getElementById("resetBtn").onclick = reset;
document.getElementById("newWorldBtn").onclick = newWorld;

// start the game with a world of the default size
startWorld = makeWorld(10, 5);
loadWorld();
drawWorld();
drawInventory();
