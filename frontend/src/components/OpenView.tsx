import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { usePhoneLayout } from "../lib/usePhoneLayout";

/** Set on every entry opened over the kitchen, so Close can step Back to it. */
export interface OverKitchenState {
  overKitchen?: boolean;
}

export const OVER_KITCHEN: OverKitchenState = { overKitchen: true };

/** Close, Esc and the dimmed kitchen all do this: Back when the kitchen is the entry below. */
export function useCloseView(): () => void {
  const navigate = useNavigate();
  const location = useLocation();
  const overKitchen = (location.state as OverKitchenState | null)?.overKitchen === true;
  return useCallback(() => {
    if (overKitchen) {
      navigate(-1);
    } else {
      navigate("/kitchen", { replace: true });
    }
  }, [navigate, overKitchen]);
}

function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

/** Loading: the page is there at once, with faint ruled lines where the words will be. */
export function OpenViewLoading() {
  return (
    <div className="open-view__ruled" role="status" aria-label="Loading">
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  );
}

/** Error: a small printed card taped on the page. No codes, no technical words. */
export function OpenViewError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="open-view__ruled-wrap">
      <OpenViewLoading />
      <div className="open-view__error" role="alert">
        <p className="open-view__error-title">That didn&rsquo;t load.</p>
        <p className="open-view__error-note">Your work is safe.</p>
        <button type="button" className="paper-btn" onClick={onRetry}>
          Try again
        </button>
      </div>
    </div>
  );
}

class ViewErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean; attempt: number }
> {
  state = { failed: false, attempt: 0 };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <OpenViewError
          onRetry={() => this.setState((s) => ({ failed: false, attempt: s.attempt + 1 }))}
        />
      );
    }
    // A new key remounts the view, so it loads again.
    return <div key={this.state.attempt}>{this.props.children}</div>;
  }
}

/** Addresses that leave the kitchen: public pages and anything off this site. */
function staysOverKitchen(url: URL): boolean {
  return (
    url.origin === window.location.origin &&
    !url.pathname.startsWith("/r/") &&
    !url.pathname.startsWith("/c/") &&
    !url.pathname.startsWith("/api/") &&
    !url.pathname.startsWith("/media/")
  );
}

/**
 * The frame every open view shares (decision 004, Plate XI): the kitchen dimmed
 * behind, one Close where Account was, Esc and a click on the dimmed kitchen
 * close it. Moving inside the view replaces the address, so one Back always
 * gets to the kitchen (decision 005).
 */
export function OpenView({ label, children }: { label: string; children: ReactNode }) {
  const close = useCloseView();
  const navigate = useNavigate();
  const online = useOnline();
  const closeRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  // Phones keep today's full-screen pages until the phone kitchen (#201).
  const phone = usePhoneLayout({ sideways: true });

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (phone) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      // Drawers and menus inside the view close first, on the same key.
      const page = document.querySelector(".open-view__page");
      if (page?.querySelector('[role="dialog"], details[open]')) return;
      close();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [close, phone]);

  // Links inside today's pages push; inside an open view they replace instead.
  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const anchor = (event.target as Element).closest("a[href]");
    if (!(anchor instanceof HTMLAnchorElement) || anchor.target === "_blank" || anchor.download) {
      return;
    }
    const url = new URL(anchor.href);
    if (!staysOverKitchen(url)) return;
    event.preventDefault();
    if (url.pathname === "/kitchen" || url.pathname === "/") {
      close();
      return;
    }
    const to = url.pathname + url.search + url.hash;
    if (to !== location.pathname + location.search + location.hash) {
      navigate(to, { replace: true, state: location.state });
    }
  }

  const body = (
    <ViewErrorBoundary>
      <Suspense fallback={<OpenViewLoading />}>{children}</Suspense>
    </ViewErrorBoundary>
  );
  if (phone) return body;

  return (
    <div className="open-view">
      <div className="open-view__dim" aria-hidden="true" onClick={close} />
      {online ? null : (
        <p className="open-view__offline" role="status">
          Offline. Showing what was saved.
        </p>
      )}
      <button ref={closeRef} type="button" className="open-view__close" onClick={close}>
        Close
      </button>
      <section className="open-view__page" aria-label={label} onClickCapture={onClickCapture}>
        {body}
      </section>
    </div>
  );
}
