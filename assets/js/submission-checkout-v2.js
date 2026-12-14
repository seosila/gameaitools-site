(() => {
  "use strict";
  const plans = Object.freeze({
  "basic": {
    "amount_eur": 0,
    "url": null
  },
  "premium": {
    "amount_eur": 29,
    "url": "https://checkout.revolut.com/pay/0bb4ac2b-4814-409e-80b5-c48a15b7eca2"
  },
  "featured-7": {
    "amount_eur": 19,
    "url": "https://checkout.revolut.com/pay/73cb7c38-76e5-4a0d-ba54-b893ad16d5b7"
  },
  "featured-30": {
    "amount_eur": 49,
    "url": "https://checkout.revolut.com/pay/0eaaade7-8584-498f-a30e-0a38be99baaf"
  },
  "featured-90": {
    "amount_eur": 119,
    "url": "https://checkout.revolut.com/pay/cd4ba7ec-7602-491a-930a-53ca6e3d5d01"
  },
  "guest-post": {
    "amount_eur": 39,
    "url": "https://checkout.revolut.com/pay/37555431-1bf4-406e-a4f8-dbad7eaf228f"
  },
  "sponsored-article": {
    "amount_eur": 69,
    "url": "https://checkout.revolut.com/pay/7a5bde2a-b09b-4200-ab6c-9c93133a9a85"
  },
  "launch": {
    "amount_eur": 119,
    "url": "https://checkout.revolut.com/pay/36cc236c-d17c-476d-8f3a-cf0cd66cfaa1"
  }
});
  const form = document.getElementById("tool-submission-form");
  if (!form) return;
  const select = document.getElementById("package");
  const button = form.querySelector('button[type="submit"]');
  const status = document.getElementById("contact-status");
  const summary = document.getElementById("order-summary");
  const panel = document.getElementById("checkout-panel");
  const link = document.getElementById("checkout-link");
  const business = document.getElementById("business-consent");
  const businessField = business.querySelector("input");
  const requested = new URLSearchParams(location.search).get("plan");
  if (Object.hasOwn(plans, requested)) select.value = requested;
  let sending = false;
  function update() {
    const plan = plans[select.value];
    if (!plan) { button.disabled = true; return; }
    const paid = plan.amount_eur > 0;
    summary.replaceChildren();
    const label = document.createElement("strong");
    label.textContent = select.selectedOptions[0].textContent;
    const note = document.createElement("p");
    note.textContent = paid ? "One-time payment. Full refund if your submission is declined or we cannot fulfil the package." : "No payment required.";
    summary.append(label, note);
    business.hidden = !paid;
    businessField.disabled = !paid;
    businessField.required = paid;
    button.textContent = paid ? "Submit & continue to payment ↗" : "Submit free listing ↗";
    button.disabled = sending;
  }
  select.addEventListener("change", update);
  update();
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (sending || form.elements._gotcha.value || !form.reportValidity()) return;
    const plan = plans[select.value];
    if (!plan) return;
    const paid = plan.amount_eur > 0;
    // Keep the reference on a retry of the same form; no contact data is stored or added to checkout URLs.
    const reference = form.elements.order_reference.value || "GAT-" + crypto.randomUUID().toUpperCase();
    form.elements.order_reference.value = reference;
    form.elements.amount_eur.value = String(plan.amount_eur);
    form.elements.payment_status.value = paid ? "Awaiting payment (not verified)" : "Free";
    const data = new FormData(form);
    const label = select.selectedOptions[0].textContent;
    sending = true;
    button.disabled = true;
    status.textContent = "Sending your submission…";
    status.dataset.state = "";
    try {
      const response = await fetch(form.action, {method: "POST", body: data, headers: {Accept: "application/json"}});
      if (!response.ok) throw new Error("Submission failed");
      // Only offer the corresponding checkout after Formspree has accepted the submission.
      if (paid) {
        document.getElementById("checkout-details").textContent = label;
        document.getElementById("checkout-reference").textContent = reference;
        link.href = plan.url;
        link.textContent = "Pay €" + plan.amount_eur + " securely with Revolut ↗";
        panel.hidden = false;
        form.hidden = true;
        panel.setAttribute("tabindex", "-1");
        panel.focus();
      } else {
        form.reset();
        status.textContent = "Thanks! Your free listing request has been received. No payment is required.";
        status.dataset.state = "success";
      }
    } catch (_) {
      status.textContent = "We couldn't send your submission. No payment has been requested. Please try again.";
      status.dataset.state = "error";
    } finally {
      sending = false;
      update();
    }
  });
})();
