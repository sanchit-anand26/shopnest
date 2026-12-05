import { templates } from "./emailTemplates.js";

// Queues a customer email for an order. Never throws and never waits for the provider.
export function notifyOrder(ctx, kind, order) {
  try {
    ctx.mailer.send(templates[kind](order));
  } catch (e) {
    console.error("Could not build email", kind, e.message);
  }
}

// Order statuses worth emailing about.
export const NOTIFY_STATUSES = ["Shipped", "Out for Delivery", "Delivered", "Cancelled"];
