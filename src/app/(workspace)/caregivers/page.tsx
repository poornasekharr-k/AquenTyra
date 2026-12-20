"use client";

import React, { useState } from "react";
import { HeartHandshake, Plus, ShieldCheck, Ban, Clock } from "lucide-react";
import { allowed } from "@/lib/cloud";
import { createClient } from "@/lib/supabase/client";
import { useApp } from "@/lib/store";
import { formatShortDate } from "@/lib/utils";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label } from "@/components/ui/input";
import type { CaregiverLink } from "@/lib/types";

export default function CaregiversPage() {
  const {state,activeProfile,revokeCaregiver} = useApp();
  if (state.mode === "demo") return <LocalInvitations/>;
  return <div className="space-y-5"><h1>Caregiver access</h1>
    <p>New invitations and shared views are paused for privacy review. You can still revoke existing access.</p>
    {state.caregivers.filter(c=>c.ownerProfileId===activeProfile.id && c.status!=="revoked").map(c=>
      <Card key={c.id}><p>{c.caregiverName}</p><Button onClick={()=>revokeCaregiver(c.id)}>Revoke access</Button></Card>)}
  </div>;
}

function LocalInvitations() {
  const {
    state,
    accountId,
    activeProfile,
    inviteCaregiver,
    updateCaregiverPermissions,
    revokeCaregiver,
    toast,
  } = useApp();

  const [shared,setShared] = useState<Array<{name:string;water?:{ml:number;time:string}[];medicines?:{name:string;times:string[];active:boolean}[];activity?:{minutes:number;time:string}[]}>>([]);
  React.useEffect(() => {
    if (state.mode !== "supabase") return;
    let current = true;
    async function refresh() {
      const {data,error} = await createClient().rpc("shared_wellness");
      if (current) setShared(error ? [] : data ?? []);
    }
    void refresh();
    const timer = setInterval(refresh,30000);
    return () => { current = false; clearInterval(timer); };
  },[state.mode]);

  const [code,setCode] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [relationship, setRelationship] = useState("Family member");
  const [consentChecked, setConsentChecked] = useState(false);
  const [perms, setPerms] = useState<CaregiverLink["permissions"]>({
    viewWater: true,
    viewMedicines: true,
    receiveMissedDoseAlerts: false,
    viewActivity: false,
    manageReminders: false,
  });

  const profileCaregivers = state.caregivers.filter((c) => c.ownerProfileId === activeProfile.id);

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (state.mode === "supabase" && (activeProfile.ageYears < 18 || !allowed(state,"caregiver_sharing")))
      return toast("Sharing disabled","Use an adult profile and enable caregiver sharing in Privacy.","warning");
    if (!consentChecked) {
      toast("Explicit consent required", "Confirm which data you want to share first.", "warning");
      return;
    }
    if (!name.trim() || !email.trim()) return;
    inviteCaregiver({
      recipientId:code.trim(),
      caregiverName: name.trim(),
      caregiverEmail: email.trim(),
      relationship: relationship.trim(),
      permissions: perms,
    });
    setCode("");
    setName("");
    setEmail("");
    setConsentChecked(false);
    if (state.mode === "demo") toast(
      "Invitation drafted (Demo)",
      "Demo invitations stay on this device.",
      "info"
    );
  }

  const permLabels: { key: keyof CaregiverLink["permissions"]; label: string }[] = [
    { key: "viewWater", label: "View hydration logs" },
    { key: "viewMedicines", label: "View medicine schedules" },
    { key: "viewActivity", label: "View activity logs" },
  ];

  return (
    <div className="space-y-6">
      {shared.map((item,i) => <Card key={i} className="p-4 space-y-2">
        <CardTitle>Shared by {item.name}</CardTitle>
        {item.water?.map((w,j) => <p key={"w"+j}>{new Date(w.time).toLocaleString()} ? {w.ml} ml</p>)}
        {item.medicines?.filter(m=>m.active).map((m,j) => <p key={"m"+j}>{m.name} ? {m.times.join(", ")}</p>)}
        {item.activity?.map((a,j) => <p key={"a"+j}>{new Date(a.time).toLocaleString()} ? {a.minutes} min activity</p>)}
      </Card>)}
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--aq-navy)]">
          Caregiver Mode
        </h1>
        <p className="text-sm text-[var(--aq-muted)] mt-1">
          Explicit, consent-based sharing for {activeProfile.fullName}. Revoke access anytime. Use an existing confirmed account email. Sharing begins after saving.
        </p>
      </div>

      <div className="rounded-2xl border border-cyan-200 dark:border-cyan-900 bg-cyan-50/70 dark:bg-cyan-950/30 p-4 text-xs text-cyan-950 dark:text-cyan-100 flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-[#0891b2]" />
        <span>
          {accountId ? <>To receive access, give your account code to the person sharing with you. <strong className="break-all">{accountId}</strong> Shared records appear here. No email is sent.</> : "Demo invitations stay on this device."}
        </span>
      </div>

      <Card className="p-6 space-y-4">
        <CardHeader className="mb-0">
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-[#0891b2]" /> Invite a Trusted Caregiver
          </CardTitle>
          <CardDescription>Choose exactly what they are allowed to view or help with.</CardDescription>
        </CardHeader>
        <form onSubmit={handleInvite} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="cg-name">Full name</Label>
              <Input id="cg-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya Rao" />
            </div>
            <div>
              <Label htmlFor="cg-email">Email address</Label>
              <Input id="cg-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
            </div>
            <div>
              <Label htmlFor="cg-rel">Relationship</Label>
              <Input id="cg-rel" required value={relationship} onChange={(e) => setRelationship(e.target.value)} placeholder="Daughter, Spouse..." />
            </div>
          </div>

          {accountId && <div>
            <Label htmlFor="cg-code">Caregiver account code</Label>
            <Input id="cg-code" required value={code} onChange={e => setCode(e.target.value)} />
          </div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {permLabels.map((item) => (
              <label key={item.key} className="flex items-center gap-2.5 p-3 rounded-xl border border-[var(--aq-border)] bg-[var(--aq-surface-muted)]/50 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={perms[item.key]}
                  onChange={(e) => setPerms((p) => ({ ...p, [item.key]: e.target.checked }))}
                  className="h-4 w-4 accent-[#0891b2]"
                />
                {item.label}
              </label>
            ))}
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[var(--aq-muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#0891b2]"
            />
            <span>I explicitly consent to sharing only the selected categories above, and understand I can revoke access immediately at any time.</span>
          </label>

          <Button type="submit">Create Invitation</Button>
        </form>
      </Card>

      <div className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[var(--aq-navy)]">
          Authorized &amp; Past Caregivers ({profileCaregivers.length})
        </h2>
        {profileCaregivers.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[var(--aq-muted)]">
            No caregivers are currently linked to {activeProfile.fullName}.
          </Card>
        ) : (
          profileCaregivers.map((cg) => (
            <Card key={cg.id} className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="h-11 w-11 rounded-2xl bg-[var(--aq-surface-muted)] text-[#0891b2] flex items-center justify-center shrink-0">
                    <HeartHandshake className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display font-bold text-[var(--aq-navy)]">{cg.caregiverName}</h3>
                      <Badge
                        variant={
                          cg.status === "active"
                            ? "teal"
                            : cg.status === "pending"
                            ? "amber"
                            : "rose"
                        }
                      >
                        {cg.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--aq-muted)]">
                      {cg.relationship} · {cg.caregiverEmail}
                    </p>
                  </div>
                </div>
                {cg.status !== "revoked" && (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      revokeCaregiver(cg.id);
                      toast("Revoking access", "Access ends when saved.");
                    }}
                  >
                    <Ban className="h-3.5 w-3.5" /> Revoke Access
                  </Button>
                )}
              </div>

              {cg.status !== "revoked" && (
                <div className="flex flex-wrap gap-2">
                  {permLabels.map((item) => (
                    <label
                      key={item.key}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--aq-surface-muted)] text-xs font-medium cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={cg.permissions[item.key]}
                        onChange={(e) =>
                          updateCaregiverPermissions(cg.id, {
                            ...cg.permissions,
                            [item.key]: e.target.checked,
                          })
                        }
                        className="h-3.5 w-3.5 accent-[#0891b2]"
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-[var(--aq-muted)] flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Invited {formatShortDate(cg.invitedAt)}
                {cg.lastAccessAt ? ` · Last access ${formatShortDate(cg.lastAccessAt)}` : ""}
                {cg.revokedAt ? ` · Revoked ${formatShortDate(cg.revokedAt)}` : ""}
              </p>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
