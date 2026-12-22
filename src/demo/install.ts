import { isDemo } from "./enabled";
import type { DemoBackend } from "./backend";

let backend: Promise<DemoBackend> | undefined;

function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The demo's data, loaded the first time it is needed so the live site never downloads it. */
export function demoBackend(): Promise<DemoBackend> {
  return (backend ??= import("./backend").then((m) => new m.DemoBackend(safeStorage())));
}

/**
 * On test addresses only: answers calls to the BlueLink database with demo data.
 * Every other request, and every request on any other address, is left untouched.
 */
export function installDemo(databaseUrl: string | undefined) {
  if (!databaseUrl || !isDemo()) return;
  const w = window as typeof window & { __bluelinkDemo?: boolean };
  if (w.__bluelinkDemo) return;
  w.__bluelinkDemo = true;
  const origin = new URL(databaseUrl).origin;

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const target = input instanceof Request ? input.url : String(input);
    if (!target.startsWith(origin + "/")) return realFetch(input, init);
    const request = new Request(input, init);
    const sent =
      request.method === "GET" ||
      request.method === "HEAD" ||
      request.headers.get("content-type")?.includes("json")
        ? await request.text()
        : "";
    return (await demoBackend()).handle(request.method, new URL(target), request.headers, sent);
  };

  // Live updates have nothing to connect to in the demo; pages already refresh after each change.
  const RealSocket = window.WebSocket;
  const host = new URL(databaseUrl).host;
  window.WebSocket = new Proxy(RealSocket, {
    construct(Target, args: [string | URL, (string | string[])?]) {
      if (new URL(String(args[0]), window.location.href).host !== host) return new Target(...args);
      const idle = new EventTarget() as EventTarget & Record<string, unknown>;
      return Object.assign(idle, {
        readyState: 0,
        binaryType: "arraybuffer",
        bufferedAmount: 0,
        extensions: "",
        protocol: "",
        url: String(args[0]),
        send() {},
        close() {},
        onopen: null,
        onclose: null,
        onerror: null,
        onmessage: null,
      });
    },
  });
}
