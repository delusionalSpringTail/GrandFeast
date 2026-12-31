import { Clock, Mail, MapPin, Phone } from "lucide-react";

import { ContactForm } from "@/components/contact-form";
import { Reveal } from "@/components/home/reveal";

export const metadata = {
  title: "Contact Us — GrandFeast",
  description: "Questions about a booking, a package, or becoming a catering partner? Talk to the GrandFeast team.",
};

const CARDS = [
  { Icon: MapPin, title: "Visit", lines: ["Dhaka, Bangladesh"] },
  { Icon: Phone, title: "Call", lines: ["+880 1XXX-XXXXXX"] },
  { Icon: Mail, title: "Email", lines: ["hello@grandfeast.example"] },
  { Icon: Clock, title: "Hours", lines: ["Sat–Thu, 9am–9pm"] },
];

export default function ContactPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <Reveal className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Contact</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Talk to the GrandFeast team</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          Booking help, partnership questions, or feedback on an event — send
          us a message and we&apos;ll reply within one working day.
        </p>
      </Reveal>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div className="grid content-start gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {CARDS.map(({ Icon, title, lines }, i) => (
            <Reveal key={title} delay={i * 0.06}>
              <div className="flex items-start gap-4 rounded-3xl border border-border/80 bg-card p-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                  <Icon className="size-5" />
                </span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  {lines.map((line) => (
                    <span key={line} className="block text-sm text-muted-foreground">{line}</span>
                  ))}
                </span>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.1}>
          <ContactForm />
        </Reveal>
      </div>
    </main>
  );
}
