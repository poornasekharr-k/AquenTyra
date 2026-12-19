// Produce a separate static artifact. Never publish the authenticated Next build.
import {readFileSync,writeFileSync,copyFileSync,mkdirSync,mkdtempSync,readdirSync} from "node:fs";
import {resolve,join,dirname} from "node:path";
import {createRequire} from "node:module";
import {execFileSync} from "node:child_process";
import {tmpdir} from "node:os";
import assert from "node:assert/strict";


const cache=resolve(".next/cache");
mkdirSync(cache,{recursive:true});
const work=mkdtempSync(join(tmpdir(),"aquentyra-sample-"));
const output=join(work,"out");
const read=file=>readFileSync(file,"utf8").replaceAll("\r\n","\n");
function write(file,content){
  const path=join(work,file);
  mkdirSync(dirname(path),{recursive:true});
  writeFileSync(path,content);
}

// Allowlist only the public presentation components. No proxy, auth, API,
// workspace provider, environment files or database clients enter this build.
const files=[
  "tsconfig.json", "src/app/page.tsx","src/app/favicon.ico",
  "src/app/globals.css","src/app/wellness.css","src/app/landing.css",
  "src/components/landing/interactive-preview.tsx","src/components/landing/lakeside.tsx",
  "src/components/shared/brand-logo.tsx","src/components/shared/sw-registrar.tsx",
  "src/components/shared/water-bottle.tsx","src/components/ui/button.tsx",
  "src/components/ui/badge.tsx","src/lib/utils.ts","src/lib/types.ts",
  "public/images/family-wellness.jpg","public/images/hero-wellness.jpg",
  ...readdirSync("public/icons").filter(name=>/^(icon-(192|512)|apple-touch-icon|maskable|start-\d+)\.png$/.test(name)).map(name=>"public/icons/"+name)
];
for(const file of files){
  const dest=join(work,file);
  mkdirSync(dirname(dest),{recursive:true});
  copyFileSync(file,dest);
}
copyFileSync("package.json",join(work,"package.json"));
copyFileSync("package-lock.json",join(work,"package-lock.json"));
write("next.config.mjs",`export default {
  output:"export",images:{unoptimized:true},devIndicators:false,
  turbopack:{root:${JSON.stringify(work)},rules:{"*.css":{loaders:["@tailwindcss/turbopack"],as:"*.css"}}}
};`);
write("src/app/layout.tsx",read("src/app/layout.tsx")
  .replace('import { AppProvider } from "@/lib/store";','')
  .replaceAll(/<\/?AppProvider>/g,"")
  .replaceAll("Your Personal Wellness Companion","Interactive Demo"));
write("src/app/manifest.ts",'export const dynamic = "force-static";\n'+read("src/app/manifest.ts")
  .replaceAll('"/dashboard"','"/"').replace('"AQUENTYRA"','"AQUENTYRA Demo"')
  .replace("Your Personal Wellness Companion","Interactive Demo"));
write("public/sw.js",read("public/sw.js").replaceAll("/dashboard","/")
  .replace(/<p>Reconnect.*<\/p>/,"<p>Reconnect to open the sample day.</p>")
  .replace("Retry dashboard","Retry demo").split('self.addEventListener("notificationclick"')[0]);

const env=Object.fromEntries(Object.entries(process.env).filter(([name])=>
  /^(PATH|PATHEXT|SystemRoot|TEMP|TMP|USERPROFILE|LOCALAPPDATA|APPDATA|HOME|COMSPEC|WINDIR|NUMBER_OF_PROCESSORS|NODE_EXTRA_CA_CERTS)$/i.test(name)));
execFileSync(process.execPath,[process.env.npm_execpath,"ci","--ignore-scripts","--no-audit","--no-fund","--prefer-offline"],{cwd:work,env,stdio:"inherit"});
const runner=createRequire(join(work,"package.json"));
execFileSync(process.execPath,[runner.resolve("next/dist/bin/next"),"build"],{
  cwd:work,stdio:"inherit",
  // Next adds credentials to same-origin manifest requests for protected previews.
  env:{...env,VERCEL_ENV:"preview",NEXT_TELEMETRY_DISABLED:"1",NEXT_PUBLIC_SAMPLE_ONLY:"true"}
});
const paths=readdirSync(output,{recursive:true,withFileTypes:true});
for(const item of paths){
  assert(!item.isSymbolicLink());
  if(!item.isFile())continue;
  const path=join(item.parentPath,item.name);
  assert(!/\.map$|^\.env|\.pem$|\.key$/.test(item.name));
  if(!/\.(html|js|txt|json|webmanifest|css)$/.test(path))continue;
  assert(!/supabase\.co|sb_publishable_|sb_secret_|wellness_workspaces|aquentyra_workspace_v1|water-photos|\/auth\/(login|register|callback)|\/api\/water-logs|<form\b|<input\b/i.test(read(path)),"Unexpected private capability in "+item.name);
}
assert(read(join(output,"index.html")).includes("Demo only"));
assert.match(read(join(output,"index.html")), /<link [^>]*rel="manifest"[^>]*crossorigin="use-credentials"/i);
assert.equal(JSON.parse(read(join(output,"manifest.webmanifest"))).start_url,"/");
write("out/vercel.json",JSON.stringify({
  framework:null,buildCommand:null,installCommand:null,git:{deploymentEnabled:false},
  headers:[{source:"/(.*)",headers:[
    {key:"Content-Security-Policy",value:"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"},
    {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},
    {key:"Referrer-Policy",value:"no-referrer"},
    {key:"X-Content-Type-Options",value:"nosniff"}
  ]}]
},null,2));
writeFileSync(join(cache,"verified-demo-path.txt"),output);
console.log("Static sample export verified:",output);
