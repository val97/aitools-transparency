"use client";

import { type RefObject, useEffect, useState } from "react";

// Keeps the keyboard in an open window: the page behind cannot be reached with
// Tab, clicked or read aloud. Once it closes, the focus goes back to the button
// that opened it, or to the title of the page underneath.
export function useModalFocus(windowRef: RefObject<HTMLElement | null>, isEnabled = true) {
  // Read on the first render: the window's own button takes the focus after it.
  const [opener] = useState(() => (typeof document === "undefined" ? null : document.activeElement));

  useEffect(() => {
    const modal = windowRef.current;

    if (!isEnabled || !modal) {
      return;
    }

    const blocked = new Set<Element>();
    const parents: Element[] = [];

    for (let parent = modal.parentElement; parent; parent = parent.parentElement) {
      parents.push(parent);

      if (parent === document.body) {
        break;
      }
    }

    const blockPage = () => {
      for (const parent of parents) {
        for (const child of parent.children) {
          if (!child.contains(modal) && !child.hasAttribute("inert")) {
            child.setAttribute("inert", "");
            blocked.add(child);
          }
        }
      }
    };

    blockPage();

    // The page underneath may still be loading, and add to itself.
    const observer = new MutationObserver(blockPage);
    parents.forEach((parent) => observer.observe(parent, { childList: true }));

    // The window's main button may take the focus a moment after it opens; a
    // window without one gets it itself.
    const focusTimer = window.setTimeout(() => {
      if (!modal.contains(document.activeElement)) {
        const mainButton = modal.querySelector<HTMLElement>("[data-main-button]");

        if (mainButton) {
          mainButton.focus({ preventScroll: true });
          return;
        }

        modal.tabIndex = -1;
        modal.style.outline = "none";
        modal.focus({ preventScroll: true });
      }
    }, 150);

    return () => {
      observer.disconnect();
      window.clearTimeout(focusTimer);
      blocked.forEach((element) => element.removeAttribute("inert"));

      // Something else already has the focus, such as the next window's button.
      if (document.activeElement && document.activeElement !== document.body) {
        return;
      }

      if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected) {
        opener.focus({ preventScroll: true });
        return;
      }

      const title = document.querySelector<HTMLElement>("h1") ?? document.querySelector<HTMLElement>("h2");

      if (title) {
        title.tabIndex = -1;
        title.style.outline = "none";
        title.focus({ preventScroll: true });
      }
    };
  }, [isEnabled, opener, windowRef]);
}
