import { Component, type ErrorInfo, type ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { bugReportEmail, environmentDetails, mailtoHref } from "./bug-report-model";
import { STORAGE_KEY } from "./storage";
import { captureCrash } from "@/lib/analytics";

/** Replaces a blank page after a render crash with recovery actions. Works without router/store. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Message and component stack only; no stored scenario text.
    console.error("Prototype crashed:", error.message, info.componentStack);
    captureCrash(error);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return <CrashScreen message={error.message} />;
  }
}

function downloadSave() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (!raw) return;
  const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "doroboty-scenariusz-kopia.json";
  link.click();
  URL.revokeObjectURL(url);
}

function CrashScreen({ message }: { message: string }) {
  const report = {
    description: "Aplikacja pokazała ekran błędu.",
    element: null,
    role: "nieznana",
    error: message,
    ...environmentDetails(),
  };
  return (
    <main className="crash-screen" role="alert">
      <h1>Coś poszło nie tak</h1>
      <p>
        Ten ekran nie zadziałał. Twoje dane są zapisane w tej przeglądarce. Odśwież stronę albo
        pobierz kopię danych, a potem daj nam znać, co się stało.
      </p>
      <div className="crash-actions">
        <button
          type="button"
          className={buttonVariants({ variant: "default" })}
          onClick={() => window.location.reload()}
        >
          Odśwież stronę
        </button>
        {bugReportEmail && (
          <a className={buttonVariants({ variant: "outline" })} href={mailtoHref(report)}>
            Zgłoś błąd
          </a>
        )}
        <button
          type="button"
          className={buttonVariants({ variant: "outline" })}
          onClick={downloadSave}
        >
          Pobierz kopię danych
        </button>
        <a className={buttonVariants({ variant: "ghost" })} href="#/">
          Strona główna
        </a>
      </div>
    </main>
  );
}
