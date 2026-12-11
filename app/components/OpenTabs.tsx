"use client";

import { useEffect } from "react";

// All tabs of the app in one browser write to the same session data, so a
// test tab left open could add to a group's log. Every page answers the check
// page's call; the check page counts the answers from other tabs.

const CHANNEL_NAME = "aitools:open-tabs";
const TAB_ID = Math.random().toString(36).slice(2);

type TabMessage = { type: "ping"; from: string } | { type: "pong"; from: string; to: string; path: string };

export function OpenTabsBeacon() {
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") {
      return;
    }

    const channel = new BroadcastChannel(CHANNEL_NAME);

    channel.onmessage = (event: MessageEvent<TabMessage>) => {
      if (event.data?.type === "ping" && event.data.from !== TAB_ID) {
        channel.postMessage({ type: "pong", from: TAB_ID, to: event.data.from, path: window.location.pathname });
      }
    };

    return () => channel.close();
  }, []);

  return null;
}

// The pages open in other tabs of this browser, e.g. ["/modelling"].
export function findOtherTabs(waitMs = 400): Promise<string[]> {
  return new Promise((resolve) => {
    if (typeof BroadcastChannel === "undefined") {
      resolve([]);
      return;
    }

    const channel = new BroadcastChannel(CHANNEL_NAME);
    const paths = new Map<string, string>();

    channel.onmessage = (event: MessageEvent<TabMessage>) => {
      if (event.data?.type === "pong" && event.data.to === TAB_ID) {
        paths.set(event.data.from, event.data.path);
      }
    };
    channel.postMessage({ type: "ping", from: TAB_ID });
    window.setTimeout(() => {
      channel.close();
      resolve([...paths.values()]);
    }, waitMs);
  });
}
