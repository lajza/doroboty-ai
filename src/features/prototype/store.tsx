import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import posthog from "posthog-js";
import { initialState, transition, type Action, type State } from "./model";
import { parseState, readState, saveState, type StoragePort } from "./storage";

const posthogConfigured = Boolean(
  import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN && import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
);

function identifyPerson(person: State["people"][number] | undefined) {
  if (!posthogConfigured || !person) return;

  posthog.identify(person.id, { name: person.name, role: person.role });
}

export function capturePosthog(
  event: string,
  properties?: Record<string, boolean | number | string>,
) {
  if (!posthogConfigured) return;

  posthog.capture(event, properties);
}

function syncIdentity(previous: State, next: State) {
  if (previous.activePersonId === next.activePersonId) return;

  if (posthogConfigured && previous.activePersonId) posthog.reset();
  identifyPerson(next.people.find((person) => person.id === next.activePersonId));
}
function browserStorage(): StoragePort | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function useStore() {
  const [loaded] = useState(() => {
    const restored = readState(browserStorage());
    identifyPerson(
      restored.state.people.find((person) => person.id === restored.state.activePersonId),
    );
    return restored;
  });
  const [state, setState] = useState(loaded.state);
  const [issue, setIssue] = useState(loaded.issue);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(loaded.blocked);
  const latest = useRef(state);
  function commit(next: State, replace = false) {
    latest.current = next;
    setState(next);
    setError("");
    if (blocked && !replace) return;
    try {
      saveState(browserStorage(), next);
      setIssue("");
      if (replace) setBlocked(false);
    } catch (e) {
      setIssue((e as Error).message);
    }
  }
  function run(action: Action) {
    try {
      const previous = latest.current;
      const next = transition(previous, action);
      commit(next);
      syncIdentity(previous, next);
      return true;
    } catch (e) {
      setError(
        e instanceof Error && e.name !== "ZodError"
          ? e.message
          : "Sprawdź poprawność i długość wprowadzonych danych.",
      );
      return false;
    }
  }
  function importState(raw: string) {
    try {
      const previous = latest.current;
      const next = parseState(raw);
      commit(next, true);
      syncIdentity(previous, next);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }
  useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);
  return {
    state,
    issue,
    error,
    blocked,
    original: loaded.original,
    run,
    importState,
    clearError: () => setError(""),
    reset: () => {
      const previous = latest.current;
      const next = initialState();
      commit(next, true);
      syncIdentity(previous, next);
    },
  };
}
type Store = ReturnType<typeof useStore>;
const Context = createContext<Store | null>(null);
export function PrototypeProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function usePrototype() {
  const store = useContext(Context);
  if (!store) throw new Error("PrototypeProvider is required");
  return store;
}
