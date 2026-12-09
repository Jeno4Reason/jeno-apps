"use strict";

const fs = require("node:fs");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..");
const screenshotRoot = path.join(projectRoot, "assets", "images", "screenshots");
const outputPath = path.join(projectRoot, "gallery-data.js");
const apps = {
  "jeno-music": "jeno-music",
  swara: "swara"
};
const supportedImage = /\.(?:jpe?g|png|webp)$/i;

function compareFilenames(left, right) {
  return left.toLowerCase().localeCompare(right.toLowerCase(), "en", { numeric: true }) ||
    left.localeCompare(right);
}

function discoverScreenshots(appId, folderName) {
  const folderPath = path.join(screenshotRoot, folderName);
  let entries;

  try {
    entries = fs.readdirSync(folderPath, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }

  return entries
    .filter((entry) => entry.isFile() && supportedImage.test(entry.name))
    .map((entry) => entry.name)
    .sort(compareFilenames)
    .map((filename) => ({
      filename,
      src: "/assets/images/screenshots/" + appId + "/" +
        filename.split(path.sep).map(encodeURIComponent).join("/")
    }));
}

const galleries = {};
for (const [appId, folderName] of Object.entries(apps)) {
  galleries[appId] = discoverScreenshots(appId, folderName);
}

const output = "window.JENO_SCREENSHOTS = " + JSON.stringify(galleries, null, 2) + ";\n";
fs.writeFileSync(outputPath, output, "utf8");

console.log("Generated gallery-data.js: " +
  Object.entries(galleries).map(([appId, images]) => appId + " " + images.length).join(", "));
