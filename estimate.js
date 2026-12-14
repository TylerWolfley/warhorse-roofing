(() => {
  const byId = id => document.getElementById(id);
  const form = byId("estimate-request");
  if (!form || !window.fetch || !window.AbortController) return;

  const field = name => form.elements.namedItem(name);
  const phone = field("phone");
  const email = field("email");
  const submit = byId("quote-submit");
  const submitText = submit.querySelector("span");
  const status = byId("estimate-status");
  const alternatives = byId("quote-alternatives");
  const copyArea = byId("copy-fallback");
  const confirmation = byId("quote-confirmation");
  const mailto = byId("company-email").href;

  function clearFeedback() {
    status.textContent = "";
    alternatives.hidden = true;
    byId("quote-email-fallback").href = mailto;
    copyArea.value = "";
    copyArea.hidden = true;
  }

  function showError(input, message) {
    const error = byId(input.name + "-error");
    if (!error) return;
    input.setAttribute("aria-invalid", String(!!message));
    error.textContent = message;
    error.hidden = !message;
  }

  function validDetails() {
    const number = phone.value.trim().replace(/\s*(?:ext\.?|x)\s*\d{1,6}$/i, "");
    const validPhone = /^\+?[\d().\s-]+$/.test(number) && /^\d{7,15}$/.test(number.replace(/\D/g, ""));
    const validEmail = !email.validity.typeMismatch && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email.value.trim());
    const errors = {
      location: field("location").value.trim() ? "" : "Enter the nearest town and state.",
      message: field("message").value.trim() ? "" : "Tell us what you’d like us to look at.",
      name: field("name").value.trim() ? "" : "Enter your name.",
      phone: phone.value.trim() && !validPhone ? "Check the phone number or leave it blank and use email." : "",
      email: email.value.trim() && !validEmail ? "Check the email address or leave it blank and use a phone number." : ""
    };
    if (!phone.value.trim() && !email.value.trim()) errors.phone = "Add a phone number or email so we can reach you.";
    let first;
    for (const [name, message] of Object.entries(errors)) {
      showError(field(name), message);
      if (message && !first) first = field(name);
    }
    if (first) first.focus();
    return !first;
  }

  form.addEventListener("input", event => {
    const input = event.target;
    if (!input.name) return;
    showError(input, "");
    if (input === email && !phone.value.trim()) showError(phone, "");
    clearFeedback();
  });

  function requestData() {
    const data = new FormData(form);
    for (const key of ["location", "message", "name", "phone", "email"]) {
      const value = field(key).value.trim();
      if (value) data.set(key, value);
      else data.delete(key);
    }
    return data;
  }

  function draft() {
    const subject = "Commercial roofing quote for " + field("location").value.trim();
    const body = [
      "Hello Warhorse Roofing,", "", subject,
      "Roof type: " + field("roof_type").value,
      field("message").value.trim(), "", field("name").value.trim(),
      phone.value.trim(), email.value.trim()
    ].join("\r\n").trim();
    return {subject, body};
  }

  function emailURL(subject, body) {
    return mailto + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  byId("copy-request").addEventListener("click", async () => {
    const {subject, body} = draft();
    const text = "To: " + mailto.slice(7) + "\nSubject: " + subject + "\n\n" + body;
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = "Request copied. Paste it into your email.";
    } catch {
      copyArea.value = text;
      copyArea.hidden = false;
      copyArea.focus();
      copyArea.select();
      status.textContent = "Copy the selected text into your email.";
    }
  });

  async function send(data) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 18000);
    try {
      const response = await fetch(form.action, {
        method: "POST", body: data, headers: { Accept: "application/json" },
        redirect: "error", signal: controller.signal
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result || result.ok === false || result.error || result.errors?.length) {
        throw new Error("Unconfirmed submission");
      }
    } finally {
      window.clearTimeout(timeout);
    }
  }

  function showConfirmation() {
    const followUp = phone.value.trim() ? (email.value.trim() ? "call or email you" : "call you") : "email you";
    byId("sent-next").textContent = "Thanks for contacting Warhorse Roofing. We’ll " + followUp +
      " to discuss your roof and arrange a visit if needed.";
    const town = field("location").value.trim();
    const name = field("name").value.trim();
    byId("photo-email").href = emailURL("Roof photos for " + town + " - " + name,
      "Hello Warhorse Roofing,\r\n\r\nHere are the photos for my quote request near " + town + ".\r\n\r\n" + name);
    form.reset();
    form.hidden = true;
    confirmation.hidden = false;
    byId("sent-title").focus({ preventScroll: true });
    byId("quote-panel").scrollIntoView({ block: "start" });
  }

  byId("another-request").addEventListener("click", () => {
    confirmation.hidden = true;
    byId("photo-email").href = mailto;
    form.hidden = false;
    field("location").focus({ preventScroll: true });
    byId("quote-panel").scrollIntoView({ block: "start" });
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (submit.disabled || form.hidden) return;
    clearFeedback();
    if (!validDetails()) return;
    const data = requestData();
    const controls = Array.from(form.elements).filter(el => !el.disabled && el.tagName !== "FIELDSET");
    for (const control of controls) control.disabled = true;
    form.setAttribute("aria-busy", "true");
    submitText.textContent = "Sending request…";
    try {
      await send(data);
    } catch {
      const {subject, body} = draft();
      byId("quote-email-fallback").href = emailURL(subject, body);
      alternatives.hidden = false;
      status.textContent = "We couldn’t confirm delivery. Try again, email us or call us.";
      status.focus();
      return;
    } finally {
      for (const control of controls) control.disabled = false;
      form.removeAttribute("aria-busy");
      submitText.textContent = "Send quote request";
    }
    showConfirmation();
  });

  // Keep a single required contact input for native submissions without JavaScript.
  const basic = field("contact");
  if (basic.value) (basic.value.includes("@") ? email : phone).value = basic.value;
  basic.disabled = true;
  byId("contact-basic").hidden = true;
  byId("contact-options").disabled = false;
  byId("contact-options").hidden = false;
  byId("photo-help").hidden = false;
  form.noValidate = true;
})();
