// Explicit, one-shot email requests for the two local synthetic accounts only.
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";
const cfg = parseEnv(readFileSync(".env.local","utf8"));
const tests = parseEnv(readFileSync(".env.test.local","utf8"));
const url = cfg.NEXT_PUBLIC_SUPABASE_URL;
const key = cfg.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const [action,...labels] = process.argv.slice(2);
if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url) || !key?.startsWith("sb_publishable_") ||
    !["register","recover"].includes(action) || !labels.length || labels.some(l=>!["A","B"].includes(l))) {
  process.exit(2);
}
for (const label of new Set(labels)) {
  const email = tests["AQ_TEST_"+label+"_EMAIL"]?.trim();
  const password = tests["AQ_TEST_"+label+"_PASSWORD"];
  if (!email || !password) process.exit(2);
  try {
    const db = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    const {data,error} = action==="register"
      ? await db.auth.signUp({email,password,options:{
          emailRedirectTo:"http://localhost:3000/auth/login",
          data:{full_name:"Synthetic "+label,privacy_consent_at:new Date().toISOString()}}})
      : await db.auth.resetPasswordForEmail(email,{redirectTo:"http://localhost:3000/auth/reset-password"});
    if (error) {
      const code = /^[a-z_]{3,55}$/.test(error.code) ? error.code : "request_failed";
      console.log(label,action,error.status,code);
      process.exitCode=1;
    } else {
      console.log(label,action,action==="recover"?"request accepted":data.session?"confirmed":data.user?.identities?.length?"awaiting confirmation":"registration unconfirmed");
      if (data.session) await db.auth.signOut({scope:"local"});
    }
  } catch {
    console.log(label,"request failed");
    process.exitCode=1;
  }
}
