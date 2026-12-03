// Hardhat only compiles files inside its own folder, so copy the real
// contracts (kept in ../contracts for Remix) here before each compile or test.
const fs = require("fs");
const path = require("path");

const from = path.join(__dirname, "..", "contracts");
const to = path.join(__dirname, "contracts");

fs.rmSync(to, { recursive: true, force: true });
fs.cpSync(from, to, { recursive: true });
console.log("Copied contracts for testing");
