const navToggle = document.querySelector(".nav-toggle");
const nav = document.querySelector(".nav");

if (navToggle && nav) {
  const setMenuOpen = (open) => {
    nav.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };

  navToggle.addEventListener("click", () => {
    setMenuOpen(!nav.classList.contains("open"));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });
}

document.querySelectorAll(".faq-item button").forEach((button) => {
  button.addEventListener("click", () => {
    const item = button.closest(".faq-item");
    const expanded = item.classList.contains("open");

    document.querySelectorAll(".faq-item").forEach((other) => {
      other.classList.remove("open");
      const otherButton = other.querySelector("button");
      otherButton.setAttribute("aria-expanded", "false");
      otherButton.querySelector("span:last-child").textContent = "+";
    });

    if (!expanded) {
      item.classList.add("open");
      button.setAttribute("aria-expanded", "true");
      button.querySelector("span:last-child").textContent = "−";
    }
  });
});

const money = (value) =>
  value.toLocaleString("en-US", { style: "currency", currency: "USD" });

const numberValue = (form, name) => {
  const raw = form.elements[name]?.value;
  if (raw === "" || raw == null) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
};

function bindWholesaleSim(form) {
  const warning = form.querySelector("[data-warning]");
  const bar = form.querySelector("[data-progress]");
  const progressText = form.querySelector("[data-progress-text]");

  const render = () => {
    const retail = Math.max(0, numberValue(form, "retail") ?? 0);
    const cost = Math.max(0, numberValue(form, "cost") ?? 0);
    const discount = Math.min(100, Math.max(0, numberValue(form, "discount") ?? 0));
    const moq = Math.max(1, numberValue(form, "moq") ?? 1);
    const minSubtotal = Math.max(0, numberValue(form, "minSubtotal") ?? 0);
    const qty = Math.max(0, numberValue(form, "qty") ?? moq);

    const wholesale = retail * (1 - discount / 100);
    const savings = retail - wholesale;
    const margin = wholesale > 0 ? ((wholesale - cost) / wholesale) * 100 : 0;
    const line = wholesale * qty;
    const subtotalProgress = minSubtotal > 0 ? Math.min(100, (line / minSubtotal) * 100) : 100;
    const moqProgress = Math.min(100, (qty / moq) * 100);
    const progress = Math.min(subtotalProgress, moqProgress);
    const remaining = Math.max(0, minSubtotal - line);
    const missingQty = Math.max(0, moq - qty);

    form.querySelector("[data-wholesale]").textContent = money(wholesale);
    form.querySelector("[data-savings]").textContent = `${money(savings)} / unit`;
    form.querySelector("[data-margin]").textContent = `${margin.toFixed(1)}%`;
    form.querySelector("[data-line]").textContent = money(line);

    const negative = wholesale < cost;
    const belowMoq = qty < moq;
    warning.classList.toggle("show", negative || belowMoq);
    warning.textContent = [
      negative ? "Negative margin: the wholesale price is below unit cost." : "",
      belowMoq ? `Below MOQ: add ${missingQty} more unit${missingQty === 1 ? "" : "s"} to reach ${moq}.` : "",
    ]
      .filter(Boolean)
      .join(" ");

    bar.style.width = `${progress}%`;
    const parts = [];
    if (belowMoq) parts.push(`${qty} of ${moq} units toward MOQ.`);
    else parts.push(`MOQ of ${moq} met.`);
    if (minSubtotal <= 0) parts.push("No minimum cart subtotal set.");
    else if (remaining > 0) parts.push(`${money(remaining)} remaining to reach the ${money(minSubtotal)} minimum.`);
    else parts.push(`Minimum subtotal met at ${money(line)}.`);
    progressText.textContent = parts.join(" ");
  };

  form.addEventListener("input", render);
  render();
}

function bindFeesSim(form) {
  const bar = form.querySelector("[data-progress]");
  const progressText = form.querySelector("[data-progress-text]");

  const render = () => {
    const subtotal = Math.max(0, numberValue(form, "subtotal") ?? 0);
    const percent = numberValue(form, "percent") ?? 0;
    const minCap = numberValue(form, "minCap");
    const maxCap = numberValue(form, "maxCap");
    const threshold = Math.max(0, numberValue(form, "threshold") ?? 0);
    const smallFee = Math.max(0, numberValue(form, "smallFee") ?? 0);

    let fee = subtotal * (percent / 100);
    const sign = fee < 0 ? -1 : fee > 0 ? 1 : 0;
    let magnitude = Math.abs(fee);
    if (sign !== 0 && minCap != null) magnitude = Math.max(magnitude, Math.max(0, minCap));
    if (sign !== 0 && maxCap != null) magnitude = Math.min(magnitude, Math.max(0, maxCap));
    fee = magnitude * sign;

    const handling = threshold > 0 && subtotal < threshold ? smallFee : 0;
    const total = subtotal + fee + handling;
    const progress = threshold > 0 ? Math.min(100, (subtotal / threshold) * 100) : 100;
    const remaining = Math.max(0, threshold - subtotal);

    form.querySelector("[data-fee]").textContent = money(fee);
    form.querySelector("[data-handling]").textContent = money(handling);
    form.querySelector("[data-total]").textContent = money(total);
    form.querySelector("[data-aov]").textContent =
      threshold > 0 ? `${progress.toFixed(0)}% of threshold` : "No threshold";

    bar.style.width = `${progress}%`;
    progressText.textContent =
      threshold <= 0
        ? "No small-order threshold set."
        : remaining > 0
          ? `Add ${money(remaining)} to avoid the ${money(smallFee)} small-order fee.`
          : "Cart subtotal meets the small-order threshold.";
  };

  form.addEventListener("input", render);
  render();
}

document.querySelectorAll("[data-sim='wholesale']").forEach(bindWholesaleSim);
document.querySelectorAll("[data-sim='fees']").forEach(bindFeesSim);
