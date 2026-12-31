import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, ChefHat, HeartHandshake, ShieldCheck, Wallet } from "lucide-react";

import { Reveal } from "@/components/home/reveal";

export const metadata = {
  title: "About Us — GrandFeast",
  description: "GrandFeast connects hosts with trusted catering managers across Bangladesh — fixed prices, composed menus, pay after your event.",
};

const PILLARS = [
  { Icon: Wallet, title: "No haggling, ever", text: "Catering in Bangladesh too often starts with phone calls and bargaining. GrandFeast packages carry one fixed per-guest price, shown upfront and verified by our server." },
  { Icon: ShieldCheck, title: "Managers you can trust", text: "Every catering partner is approved by our team. Bookings, reports, and payments all stay on the platform, so there's always a record and a human to call." },
  { Icon: BadgeCheck, title: "Pay when it's done", text: "No advance, no partial payments. Your payment unlocks only after the event is completed — the fairest deal for hosts and managers alike." },
  { Icon: HeartHandshake, title: "Hospitality that travels", text: "From a family gathering in Sylhet to a corporate lunch in Dhaka, our managers bring composed menus and full-service staff to your venue." },
];

export default function AboutPage() {
  return (
    <main className="flex-1">
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <Reveal className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">About GrandFeast</p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Great events start with a table everyone trusts.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            GrandFeast is a catering platform built for Bangladesh. We connect
            hosts with verified catering managers who publish real packages —
            full menus, guest ranges, and one fixed price per guest. You send
            a request, the manager confirms, the feast happens, and only then
            do you pay.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="relative mt-12 aspect-[21/9] overflow-hidden rounded-[2rem] bg-accent">
            <Image
              src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?q=80&w=2400&auto=format&fit=crop"
              alt="Guests sharing a catered dinner"
              fill
              sizes="100vw"
              className="object-cover"
            />
          </div>
        </Reveal>
      </section>

      <section className="border-y border-border/70 bg-card/50">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <Reveal>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">What we stand for</h2>
          </Reveal>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {PILLARS.map(({ Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 0.07} className="h-full">
                <div className="h-full rounded-3xl border border-border/80 bg-background p-7">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                    <Icon className="size-6" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <Reveal>
          <div className="rounded-[2rem] bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12">
            <ChefHat className="mx-auto size-12" />
            <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-semibold tracking-tight">
              Hungry to host — or to cater?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed opacity-85 sm:text-base">
              Browse packages for your next gathering, or join as a catering
              partner and receive booking requests with fixed, fair pricing.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/packages" className="inline-flex items-center gap-2 rounded-full bg-background px-7 py-3.5 text-sm font-semibold text-foreground transition hover:opacity-90">
                Explore packages <ArrowRight className="size-4" />
              </Link>
              <Link href="/register" className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold ring-1 ring-primary-foreground/50 transition hover:bg-primary-foreground/10">
                Become a partner
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
