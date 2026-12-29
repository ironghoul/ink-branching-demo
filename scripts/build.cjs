const fs = require("node:fs");
const path = require("node:path");
const { Compiler } = require("inkjs/full");

const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root, "examples/05-adaptive-troubleshooting.ink"), "utf8");
const compiler = new Compiler(source.replace(/^\uFEFF/, ""));

try {
  const story = compiler.Compile();
  if (compiler.errors.length) throw new Error(compiler.errors.join("\n"));
  const vendor = path.join(root, "web/vendor");
  fs.mkdirSync(vendor, { recursive: true });
  const runtimeDirectory = path.dirname(require.resolve("inkjs"));
  for (const file of ["ink.mjs", "ink.mjs.map"]) {
    fs.copyFileSync(path.join(runtimeDirectory, file), path.join(vendor, file));
  }
  fs.copyFileSync(path.join(runtimeDirectory, "../LICENSE.md"), path.join(vendor, "LICENSE.md"));
  fs.writeFileSync(path.join(root, "web/story.json"), story.ToJson());
  for (const warning of compiler.warnings) console.warn(warning);
  console.log("Built web/story.json from examples/05-adaptive-troubleshooting.ink (inkjs 2.4.1).");
} catch (error) {
  console.error(compiler.errors.join("\n") || error.message);
  process.exitCode = 1;
}
