import { describe, test, expect } from "bun:test";
import { existsSync } from "node:fs";
import { DemoBackend } from "./backend.ts";
import { isDemoHost } from "./enabled.ts";
import { DEMO_ADMIN, DEMO_PASSWORD, DEMO_PEOPLE, faceUrl } from "./seed.ts";

const URL_BASE = "https://demo.test";
const backend = () => new DemoBackend(null);
const call = async (b, method, path, { token, body } = {}) => {
  const headers = new Headers(token ? { authorization: `Bearer ${token}` } : {});
  const res = b.handle(method, new URL(path, URL_BASE), headers, body ? JSON.stringify(body) : "");
  return { status: res.status, data: await res.json().catch(() => null) };
};
const signIn = async (b, email, password = DEMO_PASSWORD) =>
  call(b, "POST", "/auth/v1/token?grant_type=password", { body: { email, password } });

describe("where the demo runs", () => {
  test("never on the live addresses", () => {
    for (const host of [
      "bluelink.life",
      "www.bluelink.life",
      "bluelink-pro.lovable.app",
      "preview--bluelink-pro.lovable.app.evil.com",
    ])
      expect(isDemoHost(host)).toBe(false);
  });
  test("on Lovable previews and a local copy", () => {
    for (const host of ["id-preview--abc-123.lovable.app", "abc.lovableproject.com", "localhost"])
      expect(isDemoHost(host)).toBe(true);
  });
});

describe("demo people", () => {
  test("150 providers and 150 clients, each complete and with a picture", () => {
    expect(DEMO_PEOPLE.workers).toHaveLength(150);
    expect(DEMO_PEOPLE.clients).toHaveLength(150);
    const all = [...DEMO_PEOPLE.workers, ...DEMO_PEOPLE.clients];
    expect(new Set(all.map((p) => p.email)).size).toBe(300);
    for (const p of all) {
      expect(p.name.length).toBeGreaterThan(3);
      expect(p.phone).toMatch(/^\+971\d{9}$/);
      expect(existsSync(`public${faceUrl(p.face)}`)).toBe(true);
    }
  });
  test("every account signs in with the right role, and a wrong password fails", async () => {
    const b = backend();
    for (const [people, role] of [
      [DEMO_PEOPLE.workers, "worker"],
      [DEMO_PEOPLE.clients, "client"],
    ])
      for (const p of people) {
        const { status, data } = await signIn(b, p.email);
        expect(status).toBe(200);
        const roles = await call(b, "GET", `/rest/v1/user_roles?select=*&user_id=eq.${p.id}`, {
          token: data.access_token,
        });
        expect(roles.data.find((r) => r.is_primary)?.role).toBe(role);
      }
    expect((await signIn(b, DEMO_PEOPLE.clients[0].email, "wrong-password")).status).toBe(400);
  });
  test("every provider has a rate, services, areas and hours", async () => {
    const b = backend();
    const token = (await signIn(b, DEMO_ADMIN.email ?? DEMO_ADMIN)).data.access_token;
    const rows = async (t) => (await call(b, "GET", `/rest/v1/${t}?select=*`, { token })).data;
    const workers = await rows("workers");
    expect(workers).toHaveLength(150);
    for (const w of workers) expect(Number(w.hourly_rate)).toBeGreaterThan(0);
    for (const t of ["worker_categories", "service_areas", "availability_rules"])
      expect(new Set((await rows(t)).map((r) => r.worker_id)).size).toBe(150);
  });
});

describe("demo privacy follows the real rules", () => {
  test("signed-out visitors read no profiles, bookings or messages", async () => {
    const b = backend();
    for (const t of ["profiles", "bookings", "messages", "worker_documents"]) {
      const { data } = await call(b, "GET", `/rest/v1/${t}?select=*`);
      expect(Array.isArray(data) ? data : []).toHaveLength(0);
    }
  });
  test("a client sees only their own bookings", async () => {
    const b = backend();
    const me = DEMO_PEOPLE.clients[4];
    const token = (await signIn(b, me.email)).data.access_token;
    const { data } = await call(b, "GET", "/rest/v1/bookings?select=*", { token });
    expect(data.length).toBeGreaterThan(0);
    expect(data.every((r) => r.client_id === me.id)).toBe(true);
  });
});
