import "server-only";
import { PayPalAgentToolkit } from "@paypal/agent-toolkit/ai-sdk";

// The Premium subscription goes through the PayPal Agent Toolkit in the sandbox.
// The model never gets these tools: the server only calls them after the student clicks a button.
let toolkit: PayPalAgentToolkit | null = null;

function tools() {
  if (!toolkit) {
    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
    if (!clientId || !clientSecret) throw new Error("PayPal keys are missing");
    toolkit = new PayPalAgentToolkit({
      clientId,
      clientSecret,
      configuration: {
        actions: {
          products: { create: true },
          subscriptionPlans: { create: true, list: true },
          subscriptions: { create: true, show: true },
        },
        context: { sandbox: (process.env.PAYPAL_ENVIRONMENT ?? "SANDBOX").toUpperCase() !== "PRODUCTION" },
      },
    });
  }
  return toolkit.getTools();
}

type ToolName =
  | "create_product"
  | "create_subscription_plan"
  | "list_subscription_plans"
  | "create_subscription"
  | "show_subscription_details";

async function run(name: ToolName, args: Record<string, unknown>): Promise<unknown> {
  const tool = tools()[name] as unknown as { execute: (input: Record<string, unknown>) => Promise<unknown> };
  const raw = await tool.execute(args);
  return typeof raw === "string" ? safeJson(raw) : raw;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// Hapi Premium: one monthly plan. PAYPAL_PREMIUM_PLAN_ID can pin it; otherwise the server finds or creates it once.
const PLAN_NAME = "Hapi Premium monthly";
export const PREMIUM_PRICE = { value: "2.99", currency: "EUR" };
let planId: string | null = process.env.PAYPAL_PREMIUM_PLAN_ID ?? null;

async function premiumPlanId(): Promise<string> {
  if (planId) return planId;
  const list = (await run("list_subscription_plans", { page_size: 20 })) as { plans?: { id: string; name: string; status: string }[] };
  const existing = list.plans?.find((p) => p.name === PLAN_NAME && p.status === "ACTIVE");
  if (existing) return (planId = existing.id);

  const product = (await run("create_product", {
    name: "Hapi Premium",
    type: "SERVICE",
    description: "Weekly AI coach for students",
  })) as { id?: string };
  if (!product.id) throw new Error("PayPal did not return a product ID");
  const plan = (await run("create_subscription_plan", {
    product_id: product.id,
    name: PLAN_NAME,
    billing_cycles: [
      {
        frequency: { interval_unit: "MONTH", interval_count: 1 },
        tenure_type: "REGULAR",
        sequence: 1,
        total_cycles: 0,
        pricing_scheme: { fixed_price: { value: PREMIUM_PRICE.value, currency_code: PREMIUM_PRICE.currency } },
      },
    ],
    payment_preferences: { auto_bill_outstanding: true, payment_failure_threshold: 1 },
  })) as { id?: string };
  if (!plan.id) throw new Error("PayPal did not return a plan ID");
  return (planId = plan.id);
}

export async function startPremium(origin: string): Promise<{ subscriptionId: string; approveUrl: string }> {
  const sub = (await run("create_subscription", {
    plan_id: await premiumPlanId(),
    application_context: {
      brand_name: "Hapi",
      user_action: "SUBSCRIBE_NOW",
      return_url: `${origin}/premium`,
      cancel_url: `${origin}/premium?cancelled=1`,
    },
  })) as { id?: string; links?: { rel: string; href: string }[] };
  const approveUrl = sub.links?.find((l) => l.rel === "approve")?.href;
  if (!sub.id || !approveUrl) throw new Error("PayPal did not return an approval link");
  return { subscriptionId: sub.id, approveUrl };
}

export async function getSubscriptionStatus(subscriptionId: string): Promise<string> {
  const sub = (await run("show_subscription_details", { subscription_id: subscriptionId })) as { status?: string } | null;
  return typeof sub?.status === "string" ? sub.status : "UNKNOWN";
}
