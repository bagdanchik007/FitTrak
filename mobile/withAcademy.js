const { withDangerousMod } = require("expo/config-plugins");
const fs = require("node:fs"),
  path = require("node:path");
function bundle(root) {
  const out = path.join(root, "app/src/main/assets/fittrack");
  fs.mkdirSync(out, { recursive: true });
  const local = (name) => path.resolve(__dirname, "node_modules", name);
  const script = require("esbuild").buildSync({
    entryPoints: [path.resolve(__dirname, "academy/viewer.jsx")],
    bundle: true,
    jsx: "automatic",
    write: false,
    minify: true,
    legalComments: "inline",
    alias: {
      react: local("react"),
      "react-dom": local("react-dom"),
      three: local("three"),
    },
    define: { "process.env.NODE_ENV": '"production"' },
  }).outputFiles[0].text;
  const asset = (name) =>
    fs.readFileSync(path.resolve(__dirname, "../frontend/public", name));
  for (const [name, file] of Object.entries({
    motion: "movements.glb",
    anatomy: "muscular-2026.glb",
  })) {
    fs.writeFileSync(
      path.join(out, name + ".html"),
      `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src blob: data:; connect-src blob: data:; worker-src blob:"><style>body{margin:0;color:white;background:linear-gradient(#292929,#121212);font:14px system-ui}.row{display:flex;flex-wrap:wrap;gap:4px;padding-top:5px}button{flex:auto;background:#292929;border:1px solid #676767;color:white;border-radius:12px;min-width:44px;min-height:44px}button:active{background:#a34a00}.relative{position:relative}.absolute{position:absolute;inset:30% 0;text-align:center}</style><div id="root"></div><script type="application/octet-stream" id="model">${asset(file).toString("base64")}</script><script>${script.replace(/<\/script/gi, "<\\/script")}</script>`,
    );
  }
  fs.writeFileSync(
    path.resolve(__dirname, "academy/license.json"),
    JSON.stringify(asset("anatomy-license.txt").toString().replace(/\r/g, "")) +
      "\n",
  );
}
module.exports = (config) =>
  withDangerousMod(config, [
    "android",
    async (c) => {
      bundle(c.modRequest.platformProjectRoot);
      return c;
    },
  ]);
if (require.main === module) bundle(path.resolve(__dirname, "android"));
