// Sends email through Resend's HTTP API (no SMTP library needed).
// With no provider configured, emails are only logged, so development works offline.
export function createMailer(config, fetchImpl = globalThis.fetch) {
  const { provider, apiKey, from } = config.email;
  const pending = new Set();
  const outbox = []; // kept in memory so tests and dev can inspect what would have been sent

  async function deliver(msg) {
    outbox.push(msg);
    if (provider !== "resend" || !apiKey) {
      if (config.logEmails) console.log(`[email not sent: no provider] to=${msg.to} subject="${msg.subject}"\n${msg.text}`);
      return { ok: true, sent: false };
    }
    try {
      const res = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [msg.to], subject: msg.subject, html: msg.html, text: msg.text }),
      });
      if (!res.ok) {
        console.error("Email provider rejected the message", res.status); // never log the key or the body
        return { ok: false };
      }
      return { ok: true, sent: true };
    } catch {
      console.error("Email provider unreachable");
      return { ok: false };
    }
  }

  return {
    outbox,
    // Fire and forget: a mail problem must never fail the customer's request.
    send(msg) {
      const p = deliver(msg).finally(() => pending.delete(p));
      pending.add(p);
      return p;
    },
    // Resolves when every email queued so far has been handled (used by tests).
    async idle() {
      while (pending.size) await Promise.all([...pending]);
    },
  };
}
