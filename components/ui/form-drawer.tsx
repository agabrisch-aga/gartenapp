"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

export function FormDrawer({
  open,
  title,
  description,
  dirty,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  dirty: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    closeRef.current = () => {
      if (dirty && !window.confirm("Ungespeicherte Eingaben verwerfen?")) {
        return;
      }
      onClose();
    };
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables = panel?.querySelectorAll<HTMLElement>(focusableSelector);
    const initialFocus = panel?.querySelector<HTMLElement>("[data-autofocus]") ?? focusables?.[0];
    initialFocus?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab" || !panel) {
        return;
      }
      const items = Array.from(panel.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (item) => item.offsetParent !== null,
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) {
        event.preventDefault();
        panel.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/45 sm:p-theme-app"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          closeRef.current();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className="h-full w-full max-w-[480px] overflow-y-auto bg-paper shadow-2xl outline-none sm:rounded-control"
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-paper/95 px-theme-app py-theme-app backdrop-blur sm:px-theme-app-desktop">
          <div>
            <h2 id={titleId} className="font-sans text-2xl font-semibold text-forest">{title}</h2>
            {description && <p id={descriptionId} className="mt-1 text-sm leading-5 text-muted">{description}</p>}
          </div>
          <button type="button" onClick={() => closeRef.current()} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-forest hover:bg-white" aria-label="Dialog schließen">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>
        <div className="p-theme-app sm:p-theme-app-desktop">{children}</div>
      </div>
    </div>
  );
}
