"use client";

import { InstallApp } from "@/components/shared/sw-registrar";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import {
  ArrowRight, BellRing, ChartNoAxesCombined, Check, ChevronDown, CirclePlay,
  Droplet, Footprints, HeartPulse, Menu, Pill, ShieldCheck, Users, X
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { InteractiveDashboardPreview } from "@/components/landing/interactive-preview";
import { Lakeside } from "@/components/landing/lakeside";
import { Button } from "@/components/ui/button";
import "./landing.css";

const sample = process.env.NEXT_PUBLIC_SAMPLE_ONLY === "true";
const sampleLink = "#how-it-works";

const links = [
  ["Features","features"], ["How it works","how-it-works"], ["Daily routines","family"],
  ["Privacy","safety"], ["FAQ","faq"]
];
const tools = [
  {icon:Droplet,title:"Hydration",text:"Log a glass in one tap and watch your water level rise.",href:"/water"},
  {icon:Pill,title:"Medicines",text:"Plan your doses and get a reminder when supplies run low.",href:"/medicines"},
  {icon:Footprints,title:"Activity",text:"Track everyday movement, from a short walk to a workout.",href:"/activity"},
  {icon:ChartNoAxesCombined,title:"Progress",text:"See your week at a glance and spot changes over time.",href:"/analytics"}
];
const questions = sample ? [
  ["Can I save an entry?", "No. This demo uses sample data only. Refresh the page to reset the examples."],
  ["Can I upload a photo or create an account?", "Uploads and accounts are disabled in this demo."],
  ["Will I receive reminders?", "No. The medicine example only demonstrates the interface."]
] : [
  ["Can I set my own water goal?", "Yes. Choose your own goal, use one recommended by your clinician, or simply record drinks without a target."],
  ["What do photos show?", "Photos are optional evidence you provide with a water log. They cannot verify how much you drank. You enter the amount yourself."],
  ["Can I use reminders with the app closed?", "Keep the app open with the right profile selected. Browser permissions, quiet hours and device settings can affect alerts. Use a separate alarm for time-critical medicines."],
  ["How do I make the app easier to read?", "In Settings, turn on large text, high contrast, reduced motion or simplified mode. You can also switch navigation and reminders between English, Telugu and Hindi."],
  ["Is AQUENTYRA free?", "Yes. You can create a free account to keep your records and return to them on another device."]
];

export default function LandingPage() {
  const [open,setOpen] = useState(false);
  return <div className="welcome">
    <header className="welcome-nav">
      <div className="wrap">
        <Link href="/" aria-label="AQUENTYRA home"><BrandLogo/></Link>
        <nav id="welcome-links" aria-label="Main" data-open={open}>
          {links.map(([title,id])=><a key={id} href={"#"+id} onClick={()=>setOpen(false)}>{title}</a>)}
          <InstallApp />
          <Link className="phone-start" href={sample ? sampleLink : "/auth/register"} onClick={() => setOpen(false)}>{sample ? "Try demo" : "Create an account"}</Link>
        </nav>
        <div className="welcome-actions">
          {!sample && <Link href="/auth/login">Sign in</Link>}
          <Button asChild><Link href={sample ? sampleLink : "/auth/register"}>{sample ? "Try demo" : "Get started"} <ArrowRight size={17}/></Link></Button>
          <button aria-expanded={open} aria-controls="welcome-links" aria-label={open?"Close menu":"Open menu"} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
        </div>
      </div>
    </header>
    <main id="main-content">
      <section className="welcome-hero">
        <div className="wrap">
          <div className="intro">
            <div className="eyebrow"><HeartPulse size={19}/> {sample ? "Demo only - Synthetic data" : "Every Drop Counts."}</div>
            <h1>Stay Hydrated.<br/><span>Live Better.</span></h1>
            <p>{sample ? "Explore a sample day. No sign-in, uploads or personal health records. Changes reset when you refresh." : "Make every drop count with AQUENTYRA, your personal companion for hydration and everyday wellness."}</p>
            <div className="hero-actions">
              <Button asChild size="lg"><Link href={sample ? sampleLink : "/auth/register"}>{sample ? "Try the demo" : "Get started free"} <ArrowRight size={19}/></Link></Button>
              <Button asChild size="lg" variant="outline"><a href={sample ? "#features" : sampleLink}><CirclePlay size={21}/> {sample ? "Explore features" : "See how it works"}</a></Button>
            </div>
            <div className="trust"><ShieldCheck size={18}/> Private by default <i/> <Users size={18}/> Built for adults</div>
          </div>
          <div className="scene" aria-hidden="true">
            <Lakeside/>
            <div className="float-card hydration">
              <span className="water-icon"><Droplet fill="currentColor" size={22}/></span>
              <div>Example intake<strong>1,500 <small>/ 2,000 ml</small></strong></div>
              <div className="meter"><span/></div>
            </div>
            <div className="float-card steps">
              <span><Footprints size={23}/></span>
              <div>Example walk<strong>30 min</strong></div>
              <Check size={19}/>
            </div>
          </div>
        </div>
      </section>
      <section id="features" className="wrap essentials">
        <h2>Your daily essentials</h2>
        <div className="tool-grid">
          {tools.map(({title,text,icon:Icon,href})=><Link key={title} href={sample ? sampleLink : href}>
            <span><Icon size={26}/></span><ArrowRight aria-hidden="true" size={19}/>
            <h3>{title}</h3><p>{text}</p>
          </Link>)}
        </div>
      </section>
      <section id="how-it-works" className="preview-band">
        <div className="wrap">
          <div className="intro-label">How it works</div>
          <h2>Log a drink in seconds</h2>
          <p>{sample ? "Try the sample controls. Nothing you log here is saved." : "Choose a glass size or enter millilitres. See the day fill up and review your week. Try the example below without saving anything."}</p>
          <InteractiveDashboardPreview/>
        </div>
      </section>
      <section className="wrap family-story" id="family">
        <Image src="/images/family-wellness.jpg" alt="Three generations sharing a drink of water at home" width={1280} height={720}/>
        <div>
          <div className="intro-label">For families</div>
          <h2>Small Habits. Healthier Lives.</h2>
          <p>Start with a glass of water. Add other routines at your own pace.</p>
          <ul>
            <li><Users/>Personal water goals and private history</li>
            <li><HeartPulse/>Manual steps and activity logs</li>
            <li><BellRing/>Adjustable reminders and quiet hours</li>
          </ul>
          <Button asChild><Link href={sample ? sampleLink : "/auth/register"}>{sample ? "Try the All Ages tab" : "Get started"} <ArrowRight size={18}/></Link></Button>
        </div>
      </section>
      <section className="wrap privacy-strip" id="safety">
        <ShieldCheck size={40}/><div><h2>Your privacy matters</h2>
        <p>Your records are private. Optional photos stay in your account. They support your own entries and never verify consumption.</p></div>
        <Button asChild variant="outline"><Link href={sample ? "#faq" : "/privacy"}>{sample ? "Demo privacy" : "Privacy controls"}</Link></Button>
      </section>
      <section id="faq" className="wrap questions">
        <h2>Frequently asked questions</h2>
        {questions.map(([q,a])=><details key={q}><summary>{q}<ChevronDown size={20}/></summary><p>{a}</p></details>)}
      </section>
    </main>
    <footer><div className="wrap"><BrandLogo size="sm"/><p>For adults 18 and over. AQUENTYRA helps organize routines. It does not replace professional medical advice.</p><a href="#main-content">Back to top ↑</a></div></footer>
  </div>;
}
