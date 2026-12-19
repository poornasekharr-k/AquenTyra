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
  ["Features","features"], ["How it works","how-it-works"], ["For families","family"],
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
            <div className="eyebrow"><HeartPulse size={19}/> {sample ? "Demo only - Synthetic data" : "Your daily wellness companion"}</div>
            <h1>Small habits.<br/><span>Healthier days.</span></h1>
            <p>{sample ? "Explore a sample day. No sign-in, uploads or personal health records. Changes reset when you refresh." : "Track water, medicines and activity in one place. Build a routine that works for you and your family."}</p>
            <div className="hero-actions">
              <Button asChild size="lg"><Link href={sample ? sampleLink : "/auth/register"}>{sample ? "Try the demo" : "Get started free"} <ArrowRight size={19}/></Link></Button>
              <Button asChild size="lg" variant="outline"><a href={sample ? "#features" : sampleLink}><CirclePlay size={21}/> {sample ? "Explore features" : "See how it works"}</a></Button>
            </div>
            <div className="trust"><ShieldCheck size={18}/> Private by default <i/> <Users size={18}/> Family friendly</div>
          </div>
          <div className="scene" aria-hidden="true">
            <Lakeside/>
            <div className="float-card hydration">
              <span className="water-icon"><Droplet fill="currentColor" size={22}/></span>
              <div>Water intake<strong>1,500 <small>/ 2,000 ml</small></strong></div>
              <div className="meter"><span/></div>
            </div>
            <div className="float-card steps">
              <span><Footprints size={23}/></span>
              <div>Morning walk<strong>30 min</strong></div>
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
          <h2>Try a day in AQUENTYRA</h2>
          <p>{sample ? "Try the sample controls. Nothing you log here is saved." : "Explore the tabs and log a sample entry. This preview stays separate from your records."}</p>
          <InteractiveDashboardPreview/>
        </div>
      </section>
      <section className="wrap family-story" id="family">
        <Image src="/images/family-wellness.jpg" alt="Three generations sharing a drink of water at home" width={1280} height={720}/>
        <div>
          <div className="intro-label">For families</div>
          <h2>One home, different routines</h2>
          <p>Switch between separate profiles without mixing up anyone’s reminders, water logs or activity.</p>
          <ul>
            <li><Users/>Guardian-managed profiles for children and teens</li>
            <li><HeartPulse/>Movement without calorie targets for under-18s</li>
            <li><BellRing/>Adjustable reminders and quiet hours</li>
          </ul>
          <Button asChild><Link href={sample ? sampleLink : "/family"}>{sample ? "Try the All Ages tab" : "Explore family profiles"} <ArrowRight size={18}/></Link></Button>
        </div>
      </section>
      <section className="wrap privacy-strip" id="safety">
        <ShieldCheck size={40}/><div><h2>You decide what to share</h2>
        <p>Adults can choose which summaries a caregiver sees and revoke access at any time. Photos stay private. They support your own entries and never verify consumption.</p></div>
        <Button asChild variant="outline"><Link href={sample ? "#faq" : "/privacy"}>{sample ? "Demo privacy" : "Privacy controls"}</Link></Button>
      </section>
      <section id="faq" className="wrap questions">
        <h2>Frequently asked questions</h2>
        {questions.map(([q,a])=><details key={q}><summary>{q}<ChevronDown size={20}/></summary><p>{a}</p></details>)}
      </section>
    </main>
    <footer><div className="wrap"><BrandLogo size="sm"/><p>AQUENTYRA helps organize routines. It does not replace professional medical advice.</p><a href="#main-content">Back to top ↑</a></div></footer>
  </div>;
}
