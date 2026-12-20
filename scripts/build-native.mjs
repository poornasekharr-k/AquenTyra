import { build } from "esbuild";
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";
import { execFileSync } from "node:child_process";

const local = existsSync(".env.local") ? parseEnv(readFileSync(".env.local","utf8")) : {};
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || local.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || local.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url) || !/^sb_publishable_[\w-]+$/.test(key))
  throw new Error("Supply your hosted Supabase URL and public publishable key in .env.local.");
const out = "native-web";
mkdirSync(out, {recursive:true});
if (readdirSync(out).some(file => !["index.html", "app.js", "app.css"].includes(file)))
  throw new Error("Unexpected files in native-web. Move them out before packaging.");

const result = await build({
  entryPoints:["native/index.tsx"], bundle:true, outfile:out+"/app.js",
  target:"es2022", minify:true, metafile:true, legalComments:"inline",
  alias:{"next/navigation":resolve("native/navigation.tsx"), "next/link":resolve("native/navigation.tsx")},
  define:{
    "process.env.NODE_ENV":'"production"',
    "process.env.NEXT_PUBLIC_NATIVE_BUILD":'"1"',
    "process.env.NEXT_PUBLIC_SUPABASE_URL":JSON.stringify(url),
    "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY":JSON.stringify(key),
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY":"undefined"
  }
});
if (Object.keys(result.metafile.inputs).some(file => /src\/(proxy|app\/(api|auth\/callback)|lib\/supabase\/server)|\.env\b/.test(file)))
  throw new Error("Unexpected server input.");
execFileSync(process.execPath,["node_modules/@tailwindcss/cli/dist/index.mjs","-i","src/app/globals.css","-o",out+"/app.css","--minify"], {stdio:"inherit"});
const css = ["wellness","mobile"].map(name => readFileSync("src/app/"+name+".css","utf8")).join("\n");
writeFileSync(out+"/app.css",readFileSync(out+"/app.css","utf8")+"\n"+css+
  "\n:root{--font-inter:system-ui;--font-jakarta:system-ui}body{margin:0}");
writeFileSync(out+"/index.html",`<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src ${new URL(url).origin} data: blob:; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; base-uri 'none'; form-action 'none'">
<title>AQUENTYRA</title><link rel="stylesheet" href="/app.css"><script defer src="/app.js"></script></head>
<body><div id="root">Opening AQUENTYRA…</div></body></html>`);
console.log("Native client built with public configuration only.");
