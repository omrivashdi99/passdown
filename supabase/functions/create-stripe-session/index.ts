// Stripe Checkout (upgrade a club to $29/year) and the customer portal.
import { adminClient, getClub, HttpError, json, requireMember, requireUser, serve } from "../_shared/utils.ts";

async function stripe(path: string, params: Record<string, string>) {
  const key = Deno.env.get("STRIPE_SECRET_KEY");
  if (!key) throw new HttpError(500, "STRIPE_SECRET_KEY is not set. Add it with: npx supabase secrets set --env-file supabase/.env");
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  const data = await res.json();
  if (!res.ok) throw new HttpError(502, `Stripe error: ${data?.error?.message ?? res.status}`);
  return data;
}

/** Only send people back to an http(s) origin; defaults to localhost for development. */
function safeOrigin(req: Request): string {
  const origin = req.headers.get("origin") ?? "";
  return /^https?:\/\/[^/]+$/.test(origin) ? origin : "http://localhost:3000";
}

serve(async (req, body) => {
  const { client, user } = await requireUser(req);
  const clubId = body.club_id;
  await requireMember(client, clubId, true); // owners only

  const admin = adminClient();
  const club = await getClub(admin, clubId);
  const returnUrl = `${safeOrigin(req)}/clubs/${clubId}?tab=billing`;

  if (body.action === "portal") {
    if (!club.stripe_customer_id) throw new HttpError(400, "This club has no subscription yet.");
    const portal = await stripe("billing_portal/sessions", {
      customer: club.stripe_customer_id,
      return_url: returnUrl,
    });
    return json({ url: portal.url });
  }

  if (club.plan === "club") throw new HttpError(400, "This club is already on PassDown Club.");

  const priceId = Deno.env.get("STRIPE_PRICE_ID");
  if (!priceId) throw new HttpError(500, "STRIPE_PRICE_ID is not set. Add it with: npx supabase secrets set --env-file supabase/.env");

  let customerId = club.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe("customers", {
      email: user.email ?? "",
      name: club.name,
      "metadata[club_id]": clubId,
    });
    customerId = customer.id;
    await admin.from("clubs").update({ stripe_customer_id: customerId }).eq("id", clubId);
  }

  const session = await stripe("checkout/sessions", {
    mode: "subscription",
    customer: customerId,
    client_reference_id: clubId,
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    "metadata[club_id]": clubId,
    "subscription_data[metadata][club_id]": clubId,
    success_url: `${returnUrl}&checkout=success`,
    cancel_url: `${returnUrl}&checkout=cancel`,
  });
  return json({ url: session.url });
});
