// Builds a plain-text bug report and a mailto link. No network request is made:
// the tester's own mail client sends the message after they review it.

/** Recipient comes from the build environment (VITE_BUG_REPORT_EMAIL); it is not stored in Git. */
export const bugReportEmail: string = (import.meta.env.VITE_BUG_REPORT_EMAIL ?? "").trim();
export const BUG_REPORT_SUBJECT = "[DoRoboty.ai] Zgłoszenie błędu";
export const MAX_DESCRIPTION = 1500;
const MAX_TEXT = 80;

export type MarkedElement = {
  kind: string;
  label: string;
  heading: string;
};

export type BugReport = {
  description: string;
  screen: string;
  element: MarkedElement | null;
  role: string;
  viewport: string;
  userAgent: string;
  version: string;
  error?: string;
};

export function shorten(value: string, max = MAX_TEXT) {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

const fieldSelector = "input, textarea, select, [contenteditable='true']";

/** Describes a marked element without ever reading the value of a form field. */
export function describeElement(element: Element): MarkedElement {
  const field = element.closest(fieldSelector);
  const target = field ?? element;
  const kind = target.getAttribute("role") ?? target.tagName.toLowerCase();
  let label = target.getAttribute("aria-label") ?? "";
  if (!label && field) {
    const id = field.getAttribute("id");
    const owner =
      field.closest("label") ??
      (id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : null);
    label = owner ? visibleText(owner) : "";
    if (!label) label = field.getAttribute("placeholder") ?? "";
  } else if (!label) {
    label = visibleText(target);
  }
  return {
    kind,
    label: shorten(label) || "(bez tekstu)",
    heading: shorten(nearestHeading(target)),
  };
}

/** Visible text of an element with nested form fields removed, so typed values never leak. */
function visibleText(element: Element) {
  const clone = element.cloneNode(true) as Element;
  clone.querySelectorAll(fieldSelector).forEach((node) => node.remove());
  return clone.textContent ?? "";
}

function nearestHeading(element: Element): string {
  let node: Element | null = element;
  while (node) {
    if (/^H[1-3]$/.test(node.tagName)) return node.textContent ?? "";
    let sibling = node.previousElementSibling;
    while (sibling) {
      if (/^H[1-3]$/.test(sibling.tagName)) return sibling.textContent ?? "";
      const inner = sibling.querySelector("h1, h2, h3");
      if (inner) return inner.textContent ?? "";
      sibling = sibling.previousElementSibling;
    }
    node = node.parentElement;
  }
  return "";
}

/** Automatically attached context; never contains form field values. */
export function technicalDetails(report: BugReport) {
  const lines = [`Ekran: ${report.screen || "/"}`];
  if (report.element) {
    lines.push(
      `Zaznaczone miejsce: ${report.element.kind} „${report.element.label}”`,
      `Sekcja: ${report.element.heading || "(brak nagłówka)"}`,
    );
  } else {
    lines.push("Zaznaczone miejsce: nie zaznaczono");
  }
  if (report.error) lines.push(`Błąd aplikacji: ${shorten(report.error, 300)}`);
  lines.push(
    `Rola: ${report.role}`,
    `Okno: ${report.viewport}`,
    `Przeglądarka: ${report.userAgent}`,
    `Wersja: ${report.version}`,
  );
  return lines.join("\n");
}

export function reportBody(report: BugReport) {
  return [
    "Co się stało:",
    report.description.trim().slice(0, MAX_DESCRIPTION) || "(brak opisu)",
    "",
    "— Szczegóły techniczne (dodane automatycznie) —",
    technicalDetails(report),
  ].join("\n");
}

export function mailtoHref(report: BugReport, recipient = bugReportEmail) {
  return `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(
    BUG_REPORT_SUBJECT,
  )}&body=${encodeURIComponent(reportBody(report))}`;
}

export function environmentDetails() {
  return {
    screen: window.location.hash.replace(/^#/, "") || "/",
    viewport: `${window.innerWidth}×${window.innerHeight}`,
    userAgent: navigator.userAgent,
    version: typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "nieznana",
  };
}
