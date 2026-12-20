// Stripe sends subscription events here. Deployed with --no-verify-jwt because
// Stripe cannot send a Supabase login token; we verify Stripe's signature instead.
import { adminClient } from "../_shared/utils.ts";

const TOLERANCE_SECONDS = 300;

async function verifySignature(payload: string, header: string, secret: string): Promise<boolean> {
  const parts = Object.fromEntries(
    header.split(",").map((p) => p.split("=") as [string, string]),
  );
  const timestamp = parts["t"];
  const signatures = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!timestamp || !signatures.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > TOLERANCE_SECONDS) return false;

  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${payload}`));
  const expected = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return signatures.some((sig) => sig.length === expected.length && timingSafeEqual(sig, expected));
}

function timingSafeEqual(a: string, b: string): boolean {
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function getSubscription(id: string) {
  const res = await fetch(`https://api.stripe.com/v1/subscriptions/${id}`, {
    headers: { Authorization: `Bearer ${Deno.env.get("STRIPE_SECRET_KEY")}` },
  });
  if (!res.ok) throw new Error(`Could not load subscription ${id}`);
  return await res.json();
}

// deno-lint-ignore no-explicit-any
function renewsAt(sub: any): string | null {
  const end = sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end;
  return end ? new Date(end * 1000).toISOString() : null;
}

// deno-lint-ignore no-explicit-any
async function applySubscription(sub: any, clubIdHint?: string) {
  const admin = adminClient();
  const active = ["active", "trialing", "past_due"].includes(sub.status);
  const clubId = clubIdHint ?? sub.metadata?.club_id;

  const update = {
    plan: active ? "club" : "free",
    stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer?.id,
    stripe_subscription_id: sub.id,
    plan_renews_at: active ? renewsAt(sub) : null,
  };

  const query = admin.from("clubs").update(update);
  const { error } = clubId
    ? await query.eq("id", clubId)
    : await query.eq("stripe_subscription_id", sub.id);
  if (error) throw new Error(error.message);
}

Deno.serve(async (req) => {
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  if (!secret) return new Response("STRIPE_WEBHOOK_SECRET is not set", { status: 500 });

  const payload = await req.text();
  const signature = req.headers.get("stripe-signature") ?? "";
  if (!(await verifySignature(payload, signature, secret))) {
    return new Response("Invalid signature", { status: 400 });
  }

  const event = JSON.parse(payload);
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        if (session.mode === "subscription" && session.subscription) {
          const sub = await getSubscription(session.subscription);
          await applySubscription(sub, session.metadata?.club_id ?? session.client_reference_id);
        }
        break;
      }
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await applySubscription(event.data.object);
        break;
    }
  } catch (err) {
    console.error(err);
    return new Response("Webhook handler failed", { status: 500 });
  }
  return new Response(JSON.stringify({ received: true }), { headers: { "Content-Type": "application/json" } });
});
