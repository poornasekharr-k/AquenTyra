import { NextResponse } from "next/server";
import { createClient, isSupabaseConfiguredServer } from "@/lib/supabase/server";
import type { WorkspaceState } from "@/lib/types";
import { waterLogSchema } from "@/lib/validation";

export async function GET() {
  if (!isSupabaseConfiguredServer()) {
    return NextResponse.json(
      { error: "Supabase backend not configured. Configure .env.local to use persistent API routes." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const {data,error} = await supabase.from("wellness_workspaces")
    .select("body").eq("owner_id",user.id).maybeSingle();
  if (error) return NextResponse.json({error:"Read failed"},{status:500});
  const workspace = data?.body as WorkspaceState | undefined;
  const logs = workspace?.waterLogs.slice(0,100).map(log => ({
    id:log.id, profile_id:log.profileId, amount_ml:log.amountMl, source:log.source,
    container_capacity_ml:log.containerCapacityMl, note:log.note, logged_at:log.loggedAt
  })) ?? [];
  return NextResponse.json({logs},{headers:{"Cache-Control":"private, no-store"}});
}

export async function POST(request: Request) {
  if (!isSupabaseConfiguredServer()) {
    return NextResponse.json(
      { error: "Supabase backend not configured." },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const origin = request.headers.get("origin");
  if ((origin && origin !== new URL(request.url).origin) || request.headers.get("sec-fetch-site") === "cross-site")
    return NextResponse.json({error:"Invalid origin"},{status:403});
  if (Number(request.headers.get("content-length")) > 16384)
    return NextResponse.json({error:"Request too large"},{status:413});
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return NextResponse.json({error:"Expected JSON"},{status:415});
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body || typeof body !== "object") return NextResponse.json({error:"Invalid body"},{status:400});
  const parsed = waterLogSchema.safeParse({
    amountMl: Number(body.amountMl),
    note: typeof body.note === "string" ? body.note : undefined,
    containerCapacityMl:
      body.containerCapacityMl !== undefined ? Number(body.containerCapacityMl) : undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const profileId = typeof body.profileId === "string" ? body.profileId : null;
  if (typeof body.idempotencyKey === "string" && body.idempotencyKey.length > 128) return NextResponse.json({error:"Invalid key"},{status:400});
  if (!profileId) {
    return NextResponse.json({ error: "profileId is required." }, { status: 400 });
  }

  const {data,error} = await supabase.from("wellness_workspaces")
    .select("body,revision").eq("owner_id",user.id).maybeSingle();
  if (error || !data) return NextResponse.json({error:"Workspace unavailable"},{status:403});
  const workspace = data.body as WorkspaceState;
  if (!workspace.profiles.some(p=>p.id===profileId && p.privacyConsentGiven) ||
      workspace.consents.some(c=>c.profileId===profileId && c.consentType==="health_data" && !c.granted))
    return NextResponse.json({error:"Consent required"},{status:403});
  const key = typeof body.idempotencyKey === "string" && body.idempotencyKey || crypto.randomUUID();
  const previous = workspace.waterLogs.find(w=>w.profileId===profileId && w.idempotencyKey===key);
  const log = previous ?? {...parsed.data, id:crypto.randomUUID(), profileId, source:"custom" as const,
    idempotencyKey:key, loggedAt:new Date().toISOString()};
  if (!previous) {
    workspace.waterLogs.unshift(log);
    const result = await supabase.from("wellness_workspaces").update({body:workspace})
      .eq("owner_id",user.id).eq("revision",data.revision).select("revision").single();
    if (result.error) return NextResponse.json({error:"Save conflict"},{status:409});
  }
  return NextResponse.json({log:{id:log.id,profile_id:profileId,amount_ml:log.amountMl,
    source:log.source,logged_at:log.loggedAt}},{status:previous?200:201});
}
