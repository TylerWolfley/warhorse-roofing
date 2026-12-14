(() => {
  const form = document.getElementById("estimate-request");
  const emailLink = document.getElementById("company-email");
  if (!form || !emailLink) return;

  const recipient = emailLink.href.slice("mailto:".length);
  const status = document.getElementById("estimate-status");
  const copyArea = document.getElementById("copy-fallback");
  const emailFallback = document.getElementById("quote-email-fallback");
  const submitButton = document.getElementById("quote-submit");
  const copyButton = document.getElementById("copy-request");
  const endpoint = form.action;
  if (!window.fetch || !window.AbortController) return;

  const contactField = form.elements.namedItem("contact");
  const contactError = document.getElementById("contact-error");

  function checkContact() {
    const value = contactField.value.trim();
    const isEmail = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value);
    const phone = value.replace(/\s*(?:ext\.?|x)\s*\d{1,6}$/i, "");
    const isPhone = /^\+?[\d().\s-]+$/.test(phone) && /^\d{7,15}$/.test(phone.replace(/\D/g, ""));
    const error = !value ? "Please enter a phone number or email address."
      : isEmail || isPhone ? "" : "Enter a phone number or an email like name@example.com.";
    contactField.setCustomValidity(error);
    contactField.setAttribute("aria-invalid", String(Boolean(error)));
    contactError.textContent = error;
    contactError.hidden = !error;
  }

  function requestDetails() {
    for (const field of form.querySelectorAll("[required]")) {
      field.setCustomValidity(field.value.trim() ? "" : "Please complete this field.");
    }
    checkContact();
    if (!form.reportValidity()) return null;
    const data = new FormData(form);
    for (const field of ["name", "contact", "location", "message"]) {
      data.set(field, data.get(field).trim());
    }
    const subject = "Commercial roofing quote: " + data.get("location");
    const message = [
      "Hello Warhorse Roofing,",
      "",
      "I'd like a roof quote for " + data.get("location") + ".",
      data.get("message"),
      "",
      data.get("name"),
      "Phone or email: " + data.get("contact")
    ].join("\r\n");
    const email = "mailto:" + recipient + "?subject=" + encodeURIComponent(subject)
      + "&body=" + encodeURIComponent(message);
    return { data, message, subject, email };
  }

  function clearFeedback() {
    status.textContent = "";
    copyButton.hidden = true;
    copyArea.hidden = true;
    copyArea.value = "";
    emailFallback.hidden = true;
    emailFallback.href = emailLink.href;
  }

  form.addEventListener("input", event => {
    event.target.setCustomValidity?.("");
    if (event.target === contactField) {
      contactField.removeAttribute("aria-invalid");
      contactError.hidden = true;
    }
    clearFeedback();
  });

  copyButton.addEventListener("click", async () => {
    const request = requestDetails();
    if (!request) return;
    const text = "To: " + recipient + "\nSubject: " + request.subject + "\n\n" + request.message;
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = "Request copied. Paste it into your email.";
      copyArea.hidden = true;
    } catch {
      copyArea.value = text;
      copyArea.hidden = false;
      copyArea.focus();
      copyArea.select();
      status.textContent = "Copy the selected text into your email.";
    }
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (submitButton.disabled) return;
    const request = requestDetails();
    if (!request) return;
    clearFeedback();
    submitButton.disabled = true;
    submitButton.textContent = "Sending…";
    form.setAttribute("aria-busy", "true");
    const requestFields = form.querySelectorAll("[required]");
    for (const field of requestFields) field.readOnly = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 18000);
    try {
      const data = request.data;
      const contact = data.get("contact");
      if (contact.includes("@")) data.set("email", contact);
      const response = await fetch(endpoint, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
        signal: controller.signal,
        redirect: "error"
      });
      if (!response.ok) throw new Error("Request was not accepted");
      const result = await response.json();
      if (result.ok === false || result.error || result.errors?.length) {
        throw new Error("Request was not accepted");
      }
      form.reset();
      status.textContent = "Thanks. Your quote request was sent. We’ll call or email you about your roof.";
    } catch {
      emailFallback.href = request.email;
      emailFallback.hidden = false;
      copyButton.hidden = false;
      status.textContent = "We couldn’t confirm delivery. Your details are still here. Try again, email us or call us.";
    } finally {
      window.clearTimeout(timeout);
      for (const field of requestFields) field.readOnly = false;
      form.removeAttribute("aria-busy");
      submitButton.disabled = false;
      submitButton.textContent = "Send quote request";
      status.focus();
    }
  });
})();
