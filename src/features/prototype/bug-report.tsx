import { useEffect, useId, useRef, useState } from "react";
import { Bug, Crosshair } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { currentPerson } from "./model";
import { usePrototype } from "./store";
import {
  bugReportEmail,
  describeElement,
  environmentDetails,
  mailtoHref,
  MAX_DESCRIPTION,
  reportBody,
  technicalDetails,
  type BugReport,
  type MarkedElement,
} from "./bug-report-model";

const roleLabels = {
  candidate: "kandydat",
  employer: "pracodawca",
  operator: "prowadzący",
} as const;

type Mode = "idle" | "picking" | "form";

/** Floating "Zgłoś błąd" control: mark a place on the page, describe it, send by e-mail. */
export function BugReportButton() {
  const { state } = usePrototype();
  const person = currentPerson(state);
  const role = person ? roleLabels[person.role] : "niezalogowany";
  const [mode, setMode] = useState<Mode>("idle");
  const [element, setElement] = useState<MarkedElement | null>(null);
  const [description, setDescription] = useState("");
  const [copied, setCopied] = useState(false);
  const [details, setDetails] = useState(() => ({
    screen: "/",
    viewport: "",
    userAgent: "",
    version: "",
  }));
  const trigger = useRef<HTMLButtonElement>(null);
  const descriptionId = useId();

  const openForm = (marked: MarkedElement | null) => {
    setElement(marked);
    setDetails(environmentDetails());
    setCopied(false);
    setMode("form");
  };

  const report: BugReport = { description, element, role, ...details };
  const ready = description.trim().length > 0;

  return (
    <>
      {mode !== "picking" && (
        <Button
          ref={trigger}
          type="button"
          variant="outline"
          className="bug-report-trigger"
          data-bug-report=""
          onClick={() => setMode("picking")}
        >
          <Bug aria-hidden="true" />
          Zgłoś błąd
        </Button>
      )}
      {mode === "picking" && (
        <ElementPicker
          onPick={(picked) => openForm(picked)}
          onSkip={() => openForm(null)}
          onCancel={() => {
            setMode("idle");
            requestAnimationFrame(() => trigger.current?.focus());
          }}
        />
      )}
      <Dialog
        open={mode === "form"}
        onOpenChange={(open) => {
          if (!open) setMode("idle");
        }}
      >
        <DialogContent className="bug-report-dialog" finalFocus={trigger}>
          <DialogTitle className="bug-report-title">Zgłoś błąd</DialogTitle>
          <DialogDescription>
            Opisz, co nie działa. Zgłoszenie otworzy się w Twojej poczcie; sprawdź treść i wyślij.
          </DialogDescription>
          <div className="bug-report-marked">
            <span className="bug-report-label">Zaznaczone miejsce</span>
            <p>
              {element
                ? [element.label, element.heading]
                    .filter((part, index, parts) => part && parts.indexOf(part) === index)
                    .join(" · ")
                : "Nie zaznaczono miejsca na stronie."}
            </p>
            <Button type="button" variant="ghost" size="sm" onClick={() => setMode("picking")}>
              <Crosshair aria-hidden="true" />
              {element ? "Zaznacz ponownie" : "Zaznacz miejsce"}
            </Button>
          </div>
          <label className="field">
            <span>Co się stało?</span>
            <Textarea
              rows={5}
              maxLength={MAX_DESCRIPTION}
              value={description}
              aria-describedby={descriptionId}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
          <p id={descriptionId} className="bug-report-help">
            Np. co kliknąłeś(-aś), czego się spodziewałeś(-aś) i co pokazało się zamiast tego.
          </p>
          <details className="bug-report-details">
            <summary>Co jeszcze dołączymy</summary>
            <pre>{technicalDetails(report)}</pre>
          </details>
          {!bugReportEmail && (
            <p className="bug-report-help" role="note">
              Adres do zgłoszeń nie jest ustawiony. Skopiuj treść i przekaż ją prowadzącemu.
            </p>
          )}
          <div className="bug-report-actions">
            {bugReportEmail && (
              <a
                className={buttonVariants({ variant: "default" })}
                href={ready ? mailtoHref(report) : undefined}
                aria-disabled={!ready || undefined}
                onClick={(event) => {
                  if (!ready) event.preventDefault();
                }}
              >
                Otwórz e-mail
              </a>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={!ready}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(reportBody(report));
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }}
            >
              Kopiuj treść
            </Button>
          </div>
          <p role="status" className="bug-report-help">
            {copied ? "Treść zgłoszenia skopiowana do schowka." : ""}
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Full-page pick mode: outlines the hovered element; a click or tap marks it. */
function ElementPicker({
  onPick,
  onSkip,
  onCancel,
}: {
  onPick: (element: MarkedElement) => void;
  onSkip: () => void;
  onCancel: () => void;
}) {
  const [box, setBox] = useState<DOMRect | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onPick, onCancel });
  useEffect(() => {
    callbacks.current = { onPick, onCancel };
  });

  useEffect(() => {
    bar.current?.querySelector("button")?.focus();
    const ignored = (target: EventTarget | null) =>
      !(target instanceof Element) || Boolean(target.closest("[data-bug-report]"));
    const move = (event: PointerEvent) => {
      const target = document.elementFromPoint(event.clientX, event.clientY);
      setBox(target && !ignored(target) ? target.getBoundingClientRect() : null);
    };
    const click = (event: MouseEvent) => {
      if (ignored(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      callbacks.current.onPick(describeElement(event.target as Element));
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        callbacks.current.onCancel();
      }
    };
    document.addEventListener("pointermove", move, true);
    document.addEventListener("click", click, true);
    document.addEventListener("keydown", key, true);
    document.documentElement.classList.add("bug-report-picking");
    return () => {
      document.removeEventListener("pointermove", move, true);
      document.removeEventListener("click", click, true);
      document.removeEventListener("keydown", key, true);
      document.documentElement.classList.remove("bug-report-picking");
    };
  }, []);

  return (
    <>
      {box && (
        <div
          aria-hidden="true"
          className="bug-report-highlight"
          style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
        />
      )}
      <div
        ref={bar}
        className="bug-report-bar"
        role="dialog"
        aria-label="Zaznaczanie miejsca błędu"
        data-bug-report=""
      >
        <p>Kliknij miejsce na stronie, którego dotyczy błąd.</p>
        <div>
          <Button type="button" variant="outline" size="sm" onClick={onSkip}>
            Pomiń
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Anuluj
          </Button>
        </div>
      </div>
    </>
  );
}
