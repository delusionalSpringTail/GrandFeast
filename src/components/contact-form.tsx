"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";

const inputCls =
  "h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";
const labelCls = "text-sm font-medium";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Please add your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return setError("Please enter a valid email address.");
    if (message.trim().length < 10)
      return setError("Please write a little more so we can help.");
    setError(null);
    setName(""); setEmail(""); setSubject(""); setMessage("");
    toast.success("Message received — we'll reply within one working day.");
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-3xl border border-border/80 bg-card p-6 shadow-sm sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className={labelCls}>Your name</label>
          <input id="contact-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className={`${inputCls} mt-1.5`} />
        </div>
        <div>
          <label htmlFor="contact-email" className={labelCls}>Email</label>
          <input id="contact-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={`${inputCls} mt-1.5`} />
        </div>
      </div>
      <div>
        <label htmlFor="contact-subject" className={labelCls}>Subject <span className="font-normal text-muted-foreground">(optional)</span></label>
        <input id="contact-subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Booking help, partnership, feedback…" className={`${inputCls} mt-1.5`} />
      </div>
      <div>
        <label htmlFor="contact-message" className={labelCls}>Message</label>
        <textarea id="contact-message" rows={6} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="How can we help?" className="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
      </div>
      {error ? <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p> : null}
      <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
        Send message <Send className="size-4" />
      </button>
    </form>
  );
}
