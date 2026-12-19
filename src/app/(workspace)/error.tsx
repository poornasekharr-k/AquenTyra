"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function WorkspaceError({retry}: {error:unknown; retry:()=>void}) {
  return <section role="alert" className="account-state aq-card">
    <h1>We couldn’t open this page</h1>
    <p>Check your connection and try again. If you just saved an entry, check your records before adding it again.</p>
    <Button onClick={retry}>Try again</Button>
    <Button asChild variant="outline"><Link href="/dashboard">Dashboard</Link></Button>
  </section>;
}
