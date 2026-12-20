"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { supabase } from "@/lib/supabase";
import { Button, Notice, riseItem, softSpring, staggerList, TypingDots } from "@/components/motion";
import { GoogleMark, Icon } from "@/components/ui";

const STEPS = [
  {
    icon: Icon.Upload,
    title: "Upload",
    text: "Drop in budgets, meeting notes and event plans. PDF, Word, Excel, CSV or text.",
  },
  {
    icon: Icon.Question,
    title: "Fill the gaps",
    text: "The AI spots what's missing, like your advisor or vendors, and asks you about it.",
  },
  {
    icon: Icon.Book,
    title: "Get the guide",
    text: "PassDown writes a clear 7-section handover guide for the next president.",
  },
  {
    icon: Icon.Chat,
    title: "Ask, with sources",
    text: "Your successor asks questions and every answer cites the file it came from.",
  },
];

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "",
    blurb: "Try PassDown with a small handover.",
    features: ["3 files", "10 questions per month", "One handover guide", "Invite your successor"],
    featured: false,
  },
  {
    name: "PassDown Club",
    price: "$29",
    period: "per club / year",
    blurb: "For clubs with a real paper trail.",
    features: [
      "Unlimited files (fair use)",
      "Unlimited questions (fair use)",
      "Regenerate the guide anytime",
      "Invite your successor",
    ],
    featured: true,
  },
];

export default function Home() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    supabase()
      .auth.getUser()
      .then(({ data }) => {
        if (data.user) router.replace("/clubs");
      });
  }, [router]);

  async function signIn() {
    setError("");
    const { error } = await supabase().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) setError(error.message);
  }

  return (
    <div className="space-y-24 pb-8 sm:space-y-32">
      {/* ── Hero ── */}
      <section className="relative grid items-center gap-12 pt-4 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pt-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-[420px] w-[720px] max-w-[100vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,var(--color-brand-100),transparent)] opacity-80 lg:left-1/3"
        />
        <motion.div variants={staggerList} initial="hidden" animate="show" className="text-center lg:text-left">
          <motion.p
            variants={riseItem}
            className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3 py-1 text-xs font-semibold text-brand-700 shadow-xs"
          >
            <Icon.Sparkle size={13} />
            For student club leaders
          </motion.p>
          <motion.h1
            variants={riseItem}
            className="mt-5 text-4xl font-semibold tracking-[-0.035em] text-balance sm:text-5xl lg:text-[3.5rem] lg:leading-[1.05]"
          >
            Don&apos;t let your club{" "}
            <span className="bg-linear-to-r from-brand-600 to-brand-400 bg-clip-text text-transparent">
              start from zero.
            </span>
          </motion.h1>
          <motion.p variants={riseItem} className="mx-auto mt-5 max-w-xl text-lg text-pretty text-muted lg:mx-0">
            Upload your club&apos;s files, answer a few questions, and PassDown writes a handover guide for the next
            president. They can then ask questions like &ldquo;How much did we spend on the October event?&rdquo;
          </motion.p>
          <motion.div
            variants={riseItem}
            className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start"
          >
            <Button onClick={signIn} className="btn btn-lg btn-secondary w-full gap-3 sm:w-auto">
              <GoogleMark />
              Sign in with Google
            </Button>
            <a href="#how" className="btn btn-lg btn-ghost w-full sm:w-auto">
              How it works
              <Icon.ArrowRight />
            </a>
          </motion.div>
          <AnimatePresence>
            {error && (
              <div className="mx-auto mt-4 max-w-md lg:mx-0">
                <Notice>{error}</Notice>
              </div>
            )}
          </AnimatePresence>
          <motion.p variants={riseItem} className="mt-5 text-sm text-subtle">
            Free to start · No credit card needed
          </motion.p>
        </motion.div>

        <HeroDemo />
      </section>

      {/* ── How it works ── */}
      <section id="how" className="scroll-mt-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance">
            From a messy shared drive to a handover in an afternoon
          </h2>
        </div>
        <motion.ol
          variants={staggerList}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
          className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {STEPS.map((step, i) => (
            <motion.li key={step.title} variants={riseItem} className="card lift p-5">
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  <step.icon size={20} />
                </span>
                <span className="font-mono text-xs text-subtle">0{i + 1}</span>
              </div>
              <h3 className="mt-4 font-semibold">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.text}</p>
            </motion.li>
          ))}
        </motion.ol>
      </section>

      {/* ── Pricing ── */}
      <section>
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Pricing</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">Simple, per club</h2>
          <p className="mt-3 text-muted">Start free. Upgrade when your club needs more room.</p>
        </div>
        <motion.div
          variants={staggerList}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
          className="mx-auto mt-12 grid max-w-3xl gap-4 sm:grid-cols-2"
        >
          {PLANS.map((plan) => (
            <motion.div
              key={plan.name}
              variants={riseItem}
              className={`relative flex flex-col rounded-3xl p-6 sm:p-7 ${
                plan.featured
                  ? "bg-brand-950 text-white shadow-lift ring-1 ring-brand-900"
                  : "card"
              }`}
            >
              {plan.featured && (
                <span className="badge absolute top-6 right-6 bg-white/10 text-brand-100 ring-1 ring-white/15">
                  Most value
                </span>
              )}
              <h3 className="font-semibold">{plan.name}</h3>
              <p className={`mt-1 text-sm ${plan.featured ? "text-brand-200" : "text-muted"}`}>{plan.blurb}</p>
              <p className="mt-6 flex items-baseline gap-1.5">
                <span className="text-4xl font-semibold tracking-tight">{plan.price}</span>
                {plan.period && (
                  <span className={`text-sm ${plan.featured ? "text-brand-200" : "text-subtle"}`}>{plan.period}</span>
                )}
              </p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2.5">
                    <span
                      className={`grid size-5 place-items-center rounded-full ${
                        plan.featured ? "bg-white/10 text-brand-200" : "bg-brand-50 text-brand-700"
                      }`}
                    >
                      <Icon.Check size={12} strokeWidth={2.4} />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                onClick={signIn}
                className={`btn mt-7 w-full ${
                  plan.featured ? "bg-white text-brand-900 hover:bg-brand-50" : "btn-secondary"
                }`}
              >
                {plan.featured ? "Start free, upgrade later" : "Start free"}
              </Button>
            </motion.div>
          ))}
        </motion.div>
        <p className="mt-6 text-center text-sm text-subtle">
          Free: 3 files and 10 questions a month. PassDown Club: $29 per club per year.
        </p>
      </section>
    </div>
  );
}

/** A small, self-playing preview of the product: files → gap question → cited answer. */
function HeroDemo() {
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAnswered(true), 1900);
    return () => clearTimeout(timer);
  }, []);

  const files = [
    { name: "October_budget.xlsx", status: "Ready" },
    { name: "Meeting_notes_fall.docx", status: "Ready" },
    { name: "Sponsor_contacts.pdf", status: "Ready" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ ...softSpring, delay: 0.15 }}
      className="relative mx-auto w-full max-w-md lg:max-w-none"
      aria-hidden="true"
    >
      <div className="card overflow-hidden p-0 shadow-lift">
        <div className="flex items-center gap-1.5 border-b border-line bg-canvas px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-zinc-300" />
          <span className="size-2.5 rounded-full bg-zinc-300" />
          <span className="size-2.5 rounded-full bg-zinc-300" />
          <span className="ml-3 text-xs font-medium text-subtle">Finance Club · Handover</span>
        </div>

        <motion.div
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.35 } } }}
          initial="hidden"
          animate="show"
          className="space-y-4 p-4 sm:p-5"
        >
          <motion.ul variants={riseItem} className="space-y-2">
            {files.map((f) => (
              <li
                key={f.name}
                className="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-sm"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon.File size={15} className="shrink-0 text-subtle" />
                  <span className="truncate">{f.name}</span>
                </span>
                <span className="badge bg-success-50 text-success-700">
                  <span className="size-1.5 rounded-full bg-success-600" />
                  {f.status}
                </span>
              </li>
            ))}
          </motion.ul>

          <motion.div variants={riseItem} className="rounded-xl border border-brand-200 bg-brand-50/60 p-3">
            <p className="eyebrow text-[10px]">Fill the gaps · Advisor</p>
            <p className="mt-1 text-sm font-medium">Who is your faculty advisor, and how do you reach them?</p>
          </motion.div>

          <motion.div variants={riseItem} className="space-y-2">
            <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand-600 px-3.5 py-2 text-sm text-white">
              How much did we spend on the October event?
            </div>
            <div className="w-fit max-w-[88%] rounded-2xl rounded-bl-md border border-line bg-white px-3.5 py-2.5 text-sm">
              <AnimatePresence mode="wait" initial={false}>
                {answered ? (
                  <motion.div
                    key="answer"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={softSpring}
                  >
                    <p>
                      You spent <strong>$1,240</strong>: $860 on the venue and $380 on catering.
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-canvas px-2 py-0.5 text-xs text-muted ring-1 ring-line">
                      <Icon.File size={12} />
                      October_budget.xlsx
                    </span>
                  </motion.div>
                ) : (
                  <motion.span
                    key="typing"
                    exit={{ opacity: 0, transition: { duration: 0.1 } }}
                    className="flex h-5 items-center text-subtle"
                  >
                    <TypingDots />
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}
