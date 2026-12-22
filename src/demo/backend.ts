import { buildTables, DEMO_ADMIN, DEMO_PASSWORD, type Row, type Tables } from "./seed";
import { distanceKm } from "@/lib/availability";

/**
 * Answers the site's database and sign-in requests from demo rows in the browser.
 * It covers the queries this site makes and mirrors the rules in drizzle/migrations.
 */

const LOG_KEY = "bluelink-demo-changes";
const JOBS_KEY: Record<string, string[]> = {
  pending: ["accepted", "rejected", "cancelled"],
  accepted: ["worker_on_the_way", "cancelled"],
  worker_on_the_way: ["arrived", "cancelled"],
  arrived: ["in_progress", "cancelled"],
  in_progress: ["completed", "cancelled"],
};
const PK: Record<string, string[]> = {
  workers: ["user_id"],
  clients: ["user_id"],
  worker_contacts: ["worker_id"],
  referral_codes: ["user_id"],
  worker_categories: ["worker_id", "category_id"],
  worker_skills: ["worker_id", "skill_id"],
  guest_request_tokens: ["token"],
  company_email_verifications: ["user_id"],
  demo_passwords: ["user_id"],
};
type Change = [table: string, key: string, row: Row | null];

class DbError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly code = "P0001",
  ) {
    super(message);
  }
}

const keyOf = (table: string, row: Row) =>
  (PK[table] ?? ["id"]).map((k) => String(row[k])).join("|");
const uuid = () => crypto.randomUUID();
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export class DemoBackend {
  private db: Tables;
  private changes = new Map<string, Change>();

  constructor(
    private readonly store: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
    private readonly now: () => Date = () => new Date(),
  ) {
    this.db = buildTables(this.now());
    this.db["demo_passwords"] = [];
    try {
      for (const [table, key, row] of JSON.parse(
        this.store?.getItem(LOG_KEY) ?? "[]",
      ) as Change[]) {
        const rows = (this.db[table] ??= []);
        const at = rows.findIndex((r) => keyOf(table, r) === key);
        if (row === null) {
          if (at >= 0) rows.splice(at, 1);
        } else if (at >= 0) rows[at] = row;
        else rows.push(row);
        this.changes.set(`${table}/${key}`, [table, key, row]);
      }
    } catch {
      /* unreadable log: start from the clean demo */
    }
  }

  static clear(store: Pick<Storage, "removeItem">) {
    store.removeItem(LOG_KEY);
  }

  private save(table: string, key: string, row: Row | null) {
    this.changes.set(`${table}/${key}`, [table, key, row]);
    try {
      this.store?.setItem(LOG_KEY, JSON.stringify([...this.changes.values()]));
    } catch {
      /* storage full: changes last until reload */
    }
  }

  private rows(table: string): Row[] {
    if (table === "display_profiles")
      return (this.db["profiles"] ?? []).map((p) => ({
        id: p["id"],
        full_name: p["full_name"],
        avatar_url: p["avatar_url"],
      }));
    if (table === "provider_busy_times")
      return (this.db["calendar_entries"] ?? []).map((c) => ({
        worker_id: c["worker_id"],
        starts_at: c["starts_at"],
        ends_at: c["ends_at"],
      }));
    const rows = this.db[table];
    if (!rows) throw new DbError(`relation "${table}" is not part of the demo`, 404, "42P01");
    return rows;
  }
  private one(table: string, test: (r: Row) => boolean) {
    return this.rows(table).find(test);
  }

  private put(table: string, row: Row) {
    this.rows(table).push(row);
    this.save(table, keyOf(table, row), row);
    return row;
  }
  private patch(table: string, row: Row, change: Row) {
    Object.assign(row, change);
    this.save(table, keyOf(table, row), row);
    return row;
  }
  private drop(table: string, row: Row) {
    const rows = this.rows(table);
    const at = rows.indexOf(row);
    if (at >= 0) rows.splice(at, 1);
    this.save(table, keyOf(table, row), null);
  }

  private isAdmin(uid: string | null) {
    return !!uid && !!this.one("user_roles", (r) => r["user_id"] === uid && r["role"] === "admin");
  }
  private notify(
    user: unknown,
    type: string,
    title: string,
    kind: string,
    about: unknown,
    body: string | null = null,
  ) {
    if (user)
      this.put("notifications", {
        id: uuid(),
        user_id: user,
        type,
        title,
        body,
        related_entity_type: kind,
        related_entity_id: about,
        is_read: false,
        created_at: this.now().toISOString(),
      });
  }

  // ---- who may read what ---------------------------------------------------
  private canRead(table: string, row: Row, uid: string | null, admin: boolean): boolean {
    if (admin) return true;
    const own = (...cols: string[]) => !!uid && cols.some((c) => row[c] === uid);
    switch (table) {
      case "categories":
      case "skills":
      case "display_profiles":
      case "provider_busy_times":
      case "reviews":
      case "worker_categories":
      case "worker_skills":
      case "worker_custom_skills":
      case "availability_rules":
      case "availability_exceptions":
      case "portfolio_items":
      case "service_areas":
        return true;
      case "workers":
        return row["is_listed"] === true || own("user_id");
      case "profiles":
        return own("id");
      case "bookings":
      case "booking_requests":
      case "conversations":
        return own("client_id", "worker_id");
      case "messages": {
        const c = this.one("conversations", (x) => x["id"] === row["conversation_id"]);
        return !!uid && !!c && (c["client_id"] === uid || c["worker_id"] === uid);
      }
      case "favorites":
        return own("client_id");
      case "client_reviews":
      case "calendar_entries":
      case "worker_documents":
      case "worker_contacts":
        return own("worker_id");
      case "reports_disputes":
        return own("raised_by");
      case "notifications":
      case "user_roles":
      case "clients":
      case "raffle_entries":
      case "referral_codes":
      case "company_email_verifications":
        return own("user_id");
      case "referrals":
        return own("referrer_id", "referee_id");
      default:
        return false;
    }
  }

  private canWrite(
    table: string,
    row: Row,
    uid: string | null,
    admin: boolean,
    op: "insert" | "update" | "delete",
  ): boolean {
    if (admin) return true;
    if (!uid) return false;
    const own = (...cols: string[]) => cols.some((c) => row[c] === uid);
    switch (table) {
      case "profiles":
        return own("id");
      case "workers":
      case "notifications":
        return op === "update" && own("user_id");
      case "bookings":
      case "booking_requests":
        return own("client_id", "worker_id");
      case "conversations":
      case "favorites":
      case "reviews":
        return own("client_id");
      case "messages":
        return own("sender_id") && this.canRead("messages", row, uid, false);
      case "reports_disputes":
        return op === "insert" && own("raised_by");
      case "client_reviews":
      case "calendar_entries":
      case "worker_documents":
      case "worker_contacts":
      case "worker_categories":
      case "worker_custom_skills":
      case "service_areas":
      case "availability_rules":
      case "availability_exceptions":
        return own("worker_id");
      default:
        return false;
    }
  }

  // ---- database rules ------------------------------------------------------
  private defaults(table: string, input: Row): Row {
    const at = this.now().toISOString();
    const row: Row = PK[table] ? {} : { id: uuid() };
    const extra: Record<string, Row> = {
      booking_requests: {
        booking_id: null,
        client_id: null,
        category_id: null,
        service_label: null,
        message: null,
        location_text: null,
        client_whatsapp_number: null,
        guest_name: null,
        status: "pending",
        updated_at: at,
      },
      calendar_entries: {
        booking_id: null,
        customer_name: null,
        location_text: null,
        notes: null,
        service_label: null,
        kind: "external",
        source: "manual",
        updated_at: at,
      },
      messages: { type: "text", content: null, file_url: null, read_at: null },
      conversations: { booking_id: null },
      reviews: {
        comment: null,
        worker_reply: null,
        rating_cleanliness: null,
        rating_communication: null,
        rating_professionalism: null,
        rating_punctuality: null,
      },
      client_reviews: {
        comment: null,
        rating_punctuality: null,
        rating_instructions: null,
        rating_respect: null,
      },
      worker_documents: { status: "pending", notes: null, reviewed_at: null, reviewed_by: null },
      service_areas: { is_home_base: false, radius_km: 10 },
      availability_rules: { is_recurring: true },
      availability_exceptions: { is_blocked: true, reason: null },
      reports_disputes: {
        booking_id: null,
        evidence_urls: [],
        status: "open",
        resolution_notes: null,
        updated_at: at,
      },
      categories: { icon: null, is_active: true, parent_category_id: null, sort_order: 0 },
      coupons: { is_active: true, used_count: 0, usage_limit: null, expires_at: null },
      notifications: {
        body: null,
        is_read: false,
        related_entity_id: null,
        related_entity_type: null,
      },
    };
    return { ...row, created_at: at, ...extra[table], ...input };
  }

  private insert(table: string, input: Row, uid: string | null, trusted = false): Row {
    const row = this.defaults(table, input);
    const admin = this.isAdmin(uid);
    if (!trusted && !this.canWrite(table, row, uid, admin, "insert"))
      throw new DbError(
        `new row violates row-level security policy for table "${table}"`,
        403,
        "42501",
      );
    const key = keyOf(table, row);
    if (this.rows(table).some((r) => keyOf(table, r) === key))
      throw new DbError("duplicate key value violates unique constraint", 409, "23505");
    const now = this.now().getTime();

    if (table === "booking_requests") {
      if (!trusted) {
        if (
          row["client_id"] !== uid ||
          !this.one(
            "user_roles",
            (r) => r["user_id"] === uid && r["role"] === "client" && r["is_primary"] === true,
          )
        )
          throw new DbError("Use your client account to request services");
        if (row["client_id"] === row["worker_id"])
          throw new DbError("Cannot request your own service");
      }
      const start = Date.parse(str(row["starts_at"])),
        end = Date.parse(str(row["ends_at"]));
      if (!(end > start) || start <= now || row["status"] !== "pending")
        throw new DbError("Invalid service request");
      if (this.busy(row["worker_id"], start, end))
        throw new DbError("This time is no longer available");
    }
    if (table === "reviews" || table === "client_reviews") {
      const b = this.one("bookings", (x) => x["id"] === row["booking_id"]);
      if (
        !b ||
        b["status"] !== "completed" ||
        b["client_id"] !== row["client_id"] ||
        b["worker_id"] !== row["worker_id"]
      )
        throw new DbError("Only completed bookings can be reviewed", 403, "42501");
      if (this.one(table, (x) => x["booking_id"] === row["booking_id"]))
        throw new DbError("duplicate key value violates unique constraint", 409, "23505");
    }

    this.put(table, row);

    if (table === "booking_requests") {
      const guest = row["client_id"] ? "" : ` by ${str(row["guest_name"])} (guest)`;
      this.notify(
        row["worker_id"],
        "booking_request",
        "New service request",
        "booking_request",
        row["id"],
        `${str(row["service_label"]) || "Service"} requested${guest}`,
      );
      if (this.confirmsAtOnce(row)) {
        this.accept(row);
        this.notify(
          row["worker_id"],
          "booking_confirmed",
          "New booking confirmed",
          "booking_request",
          row["id"],
          `${str(row["service_label"]) || "Service"}. It is in your Jobs and calendar.`,
        );
      }
    }
    if (table === "reviews") this.rate(row["worker_id"]);
    if (table === "worker_documents") {
      const w = this.one("workers", (x) => x["user_id"] === row["worker_id"]);
      if (w && w["verification_status"] !== "verified")
        this.patch("workers", w, { verification_status: "pending" });
    }
    return row;
  }

  private busy(worker: unknown, start: number, end: number) {
    return this.rows("calendar_entries").some(
      (c) =>
        c["worker_id"] === worker &&
        Date.parse(str(c["starts_at"])) < end &&
        Date.parse(str(c["ends_at"])) > start,
    );
  }

  /** Same test as tg_request_auto_confirm: an open published time with a provider who doesn't approve first. */
  private confirmsAtOnce(req: Row) {
    const w = this.one("workers", (x) => x["user_id"] === req["worker_id"]);
    if (!w || w["is_listed"] !== true || w["requires_approval"] === true) return false;
    const local = (iso: unknown) => new Date(Date.parse(str(iso)) + 4 * 3_600_000).toISOString(); // UAE time
    const s = local(req["starts_at"]),
      e = local(req["ends_at"]);
    if (s.slice(0, 10) !== e.slice(0, 10)) return false;
    const day = new Date(`${s.slice(0, 10)}T00:00:00Z`).getUTCDay();
    if (
      !this.rows("availability_rules").some(
        (r) =>
          r["worker_id"] === req["worker_id"] &&
          r["day_of_week"] === day &&
          str(r["start_time"]) <= s.slice(11, 19) &&
          str(r["end_time"]) >= e.slice(11, 19),
      )
    )
      return false;
    return !this.rows("availability_exceptions").some(
      (x) =>
        x["worker_id"] === req["worker_id"] &&
        x["date"] === s.slice(0, 10) &&
        x["is_blocked"] === true,
    );
  }

  private accept(req: Row) {
    const w = this.one("workers", (x) => x["user_id"] === req["worker_id"]);
    const hours = (Date.parse(str(req["ends_at"])) - Date.parse(str(req["starts_at"]))) / 3_600_000;
    const at = this.now().toISOString();
    const b = this.put("bookings", {
      id: uuid(),
      client_id: req["client_id"],
      worker_id: req["worker_id"],
      category_id: req["category_id"],
      status: "accepted",
      scheduled_start: req["starts_at"],
      scheduled_end: req["ends_at"],
      address_id: null,
      notes: req["message"],
      photo_urls: [],
      price_estimate: w?.["hourly_rate"] ? Number(w["hourly_rate"]) * hours : null,
      price_final: null,
      is_emergency: false,
      is_instant_booking: false,
      is_reviewed: false,
      created_at: at,
      updated_at: at,
    });
    const c = this.one("categories", (x) => x["id"] === req["category_id"]);
    const name = req["client_id"]
      ? this.one("profiles", (p) => p["id"] === req["client_id"])?.["full_name"]
      : `${str(req["guest_name"])} (guest)`;
    this.put("calendar_entries", {
      id: uuid(),
      worker_id: req["worker_id"],
      kind: "booking",
      title: c?.["name"] ?? "Service booking",
      service_label: c?.["name"] ?? null,
      customer_name: name ?? null,
      booking_id: b["id"],
      location_text: req["location_text"],
      notes: null,
      starts_at: req["starts_at"],
      ends_at: req["ends_at"],
      source: "platform",
      created_at: at,
      updated_at: at,
    });
    this.patch("booking_requests", req, {
      status: "accepted",
      booking_id: b["id"],
      updated_at: at,
    });
    this.notify(
      req["client_id"],
      "request_accepted",
      "Request accepted",
      "booking_request",
      req["id"],
    );
  }

  private rate(worker: unknown) {
    const all = this.rows("reviews").filter((r) => r["worker_id"] === worker);
    const w = this.one("workers", (x) => x["user_id"] === worker);
    if (w)
      this.patch("workers", w, {
        rating_count: all.length,
        rating_avg: all.length
          ? Math.round(
              (all.reduce((n, r) => n + Number(r["rating_overall"]), 0) / all.length) * 100,
            ) / 100
          : 0,
      });
  }

  private update(table: string, row: Row, change: Row, uid: string | null): Row {
    const admin = this.isAdmin(uid);
    const at = this.now().toISOString();
    if (table === "booking_requests" && change["status"] && change["status"] !== row["status"]) {
      const to = change["status"];
      if (row["status"] !== "pending") throw new DbError("This request has already been answered");
      if ((to === "accepted" || to === "declined") && uid !== row["worker_id"])
        throw new DbError("Only the service provider can answer requests");
      if (to === "cancelled" && uid !== row["client_id"])
        throw new DbError("Only the client can cancel a request");
      if (to === "accepted") {
        if (
          this.busy(
            row["worker_id"],
            Date.parse(str(row["starts_at"])),
            Date.parse(str(row["ends_at"])),
          )
        )
          throw new DbError("This time is no longer available");
        this.accept(row);
        return row;
      }
      this.patch(table, row, { status: to, updated_at: at });
      this.notify(
        to === "cancelled" ? row["worker_id"] : row["client_id"],
        `request_${str(to)}`,
        `Request ${str(to)}`,
        "booking_request",
        row["id"],
      );
      return row;
    }
    if (table === "bookings" && change["status"] && change["status"] !== row["status"]) {
      const from = str(row["status"]),
        to = str(change["status"]);
      if (!JOBS_KEY[from]?.includes(to))
        throw new DbError(`Illegal booking transition: ${from} -> ${to}`);
      if (to !== "cancelled" && !admin && uid !== row["worker_id"])
        throw new DbError("Only the service provider can update job progress");
      this.patch(table, row, {
        status: to,
        updated_at: at,
        ...(to === "completed" ? { price_final: row["price_estimate"] } : {}),
      });
      if (to === "cancelled" || to === "rejected")
        for (const c of this.rows("calendar_entries").filter((x) => x["booking_id"] === row["id"]))
          this.drop("calendar_entries", c);
      this.notify(
        to === "cancelled" && uid === row["client_id"] ? row["worker_id"] : row["client_id"],
        `booking_${to}`,
        `Booking ${to.replaceAll("_", " ")}`,
        "booking",
        row["id"],
      );
      return row;
    }
    if (table === "workers" && !admin) {
      for (const k of [
        "verification_status",
        "rating_avg",
        "rating_count",
        "is_listed",
        "trust_score",
        "business_email_verified_at",
      ])
        if (k in change && change[k] !== row[k])
          throw new DbError("This field is managed by BlueLink", 403, "42501");
      if (change["provider_type"] === "company" && !row["business_email_verified_at"])
        throw new DbError("Confirm your business email to be listed as a company", 403, "42501");
    }
    return this.patch(table, row, {
      ...change,
      ...("updated_at" in row ? { updated_at: at } : {}),
    });
  }

  // ---- database functions --------------------------------------------------
  private call(name: string, a: Row, uid: string | null): unknown {
    const need = () => {
      if (!uid) throw new DbError("Sign in required");
      return uid;
    };
    const at = this.now().toISOString();
    switch (name) {
      case "search_providers":
        return this.search(a);
      case "has_role":
        return !!this.one(
          "user_roles",
          (r) => r["user_id"] === a["_user_id"] && r["role"] === a["_role"],
        );
      case "is_admin":
        return this.isAdmin(str(a["_uid"]));
      case "get_public_whatsapp": {
        const w = this.one("workers", (x) => x["user_id"] === a["_worker"]);
        return w?.["whatsapp_public"]
          ? (this.one("worker_contacts", (x) => x["worker_id"] === a["_worker"])?.[
              "whatsapp_number"
            ] ?? null)
          : null;
      }
      case "client_trust": {
        const me = need();
        const ids = [...new Set((a["_client_ids"] as string[] | undefined) ?? [])];
        return ids
          .filter(
            (c) =>
              c === me ||
              this.isAdmin(me) ||
              this.rows("booking_requests").some(
                (r) => r["client_id"] === c && r["worker_id"] === me,
              ) ||
              this.rows("bookings").some((b) => b["client_id"] === c && b["worker_id"] === me),
          )
          .map((c) => {
            const given = this.rows("client_reviews").filter((r) => r["client_id"] === c);
            return {
              client_id: c,
              rating_count: given.length,
              rating_avg: given.length
                ? Math.round(
                    (given.reduce((n, r) => n + Number(r["rating_overall"]), 0) / given.length) *
                      10,
                  ) / 10
                : null,
              completed_count: this.rows("bookings").filter(
                (b) => b["client_id"] === c && b["status"] === "completed",
              ).length,
            };
          });
      }
      case "my_referral_code": {
        const me = need();
        return this.code(me);
      }
      case "my_referrals": {
        const me = need();
        return this.rows("referrals")
          .filter((r) => r["referrer_id"] === me)
          .map((r) => ({
            joined_at: r["created_at"],
            reward_status: r["reward_status"],
            referee_name:
              this.one("profiles", (p) => p["id"] === r["referee_id"])?.["full_name"] ?? null,
          }));
      }
      case "select_account_type": {
        const me = need();
        const role = a["_role"];
        if (role !== "client" && role !== "worker")
          throw new DbError("Choose client or service provider");
        for (const r of this.rows("user_roles").filter(
          (x) => x["user_id"] === me && x["is_primary"],
        ))
          this.patch("user_roles", r, { is_primary: false });
        const had = this.one("user_roles", (x) => x["user_id"] === me && x["role"] === role);
        if (had) this.patch("user_roles", had, { is_primary: true });
        else
          this.put("user_roles", {
            id: uuid(),
            user_id: me,
            role,
            is_primary: true,
            created_at: at,
          });
        if (role === "worker") this.ensureWorker(me);
        else if (!this.one("clients", (x) => x["user_id"] === me))
          this.put("clients", { user_id: me, default_address_id: null, created_at: at });
        const own = this.code(me);
        const code = str(a["_referral_code"]).trim().toUpperCase();
        const by =
          code && code !== own ? this.one("referral_codes", (x) => x["code"] === code) : undefined;
        if (by && !this.one("referrals", (x) => x["referee_id"] === me)) {
          const ref = this.put("referrals", {
            id: uuid(),
            referrer_id: by["user_id"],
            referee_id: me,
            code,
            reward_status: "entered",
            created_at: at,
          });
          for (const [who, reason] of [
            [by["user_id"], `referred_a_${role}`],
            [me, "joined_via_referral"],
          ])
            this.put("raffle_entries", {
              id: uuid(),
              user_id: who,
              referral_id: ref["id"],
              reason,
              draw_name: "AED 500 raffle",
              created_at: at,
            });
        }
        return role;
      }
      case "request_call": {
        const me = need();
        if (a["_worker"] === me) throw new DbError("You cannot request a call with yourself");
        const conv =
          this.one(
            "conversations",
            (c) => c["client_id"] === me && c["worker_id"] === a["_worker"],
          ) ??
          this.put("conversations", {
            id: uuid(),
            booking_id: null,
            client_id: me,
            worker_id: a["_worker"],
            created_at: at,
          });
        const req = this.put("call_requests", {
          id: uuid(),
          requested_by: me,
          conversation_id: conv["id"],
          booking_id: null,
          status: "pending",
          channel_token: null,
          started_at: null,
          ended_at: null,
          created_at: at,
        });
        this.notify(
          a["_worker"],
          "call_request",
          "Call requested",
          "call_request",
          req["id"],
          `${str(this.one("profiles", (p) => p["id"] === me)?.["full_name"]) || "A client"} would like to speak with you. Open your messages to reply.`,
        );
        return req["id"];
      }
      case "create_guest_request":
        return this.guest(a);
      case "get_guest_request": {
        const r = this.byToken(a["_token"]);
        if (!r) return [];
        const b = this.one("bookings", (x) => x["id"] === r["booking_id"]);
        return [
          {
            status: r["status"],
            booking_status: b?.["status"] ?? null,
            service_label: r["service_label"],
            starts_at: r["starts_at"],
            ends_at: r["ends_at"],
            location_text: r["location_text"],
            guest_name: r["guest_name"],
            worker_id: r["worker_id"],
            provider_name:
              this.one("profiles", (p) => p["id"] === r["worker_id"])?.["full_name"] ?? null,
            claimed: r["client_id"] !== null,
          },
        ];
      }
      case "cancel_guest_request": {
        const r = this.byToken(a["_token"]);
        if (!r || r["client_id"] !== null || r["status"] !== "pending") return false;
        this.patch("booking_requests", r, { status: "cancelled", updated_at: at });
        this.notify(
          r["worker_id"],
          "request_cancelled",
          "Request cancelled",
          "booking_request",
          r["id"],
        );
        return true;
      }
      case "claim_guest_requests": {
        const me = need();
        let n = 0;
        for (const token of (a["_tokens"] as string[] | undefined) ?? []) {
          const r = this.byToken(token);
          if (!r || r["client_id"] !== null || r["worker_id"] === me) continue;
          this.patch("booking_requests", r, { client_id: me });
          const b = this.one("bookings", (x) => x["id"] === r["booking_id"]);
          if (b && b["client_id"] === null) this.patch("bookings", b, { client_id: me });
          n++;
        }
        return n;
      }
      default:
        throw new DbError(`function ${name} is not part of the demo`, 404, "42883");
    }
  }

  private byToken(token: unknown) {
    const t = this.one("guest_request_tokens", (x) => x["token"] === token);
    return t && this.one("booking_requests", (r) => r["id"] === t["request_id"]);
  }
  private code(uid: string) {
    const had = this.one("referral_codes", (x) => x["user_id"] === uid);
    return (had ??
      this.put("referral_codes", {
        user_id: uid,
        code: "BL" + uid.replace(/-/g, "").slice(0, 6).toUpperCase(),
        created_at: this.now().toISOString(),
      }))["code"];
  }
  private ensureWorker(uid: string) {
    if (this.one("workers", (x) => x["user_id"] === uid)) return;
    const at = this.now().toISOString();
    this.put("workers", {
      user_id: uid,
      bio: null,
      hourly_rate: null,
      daily_rate: null,
      years_experience: 0,
      languages: [],
      age: null,
      gender: null,
      nationality: null,
      provider_type: null,
      company_name: null,
      business_email_verified_at: null,
      verification_status: "unverified",
      is_listed: true,
      is_available_now: false,
      requires_approval: true,
      response_time_minutes_avg: null,
      whatsapp_public: false,
      service_radius_km: 10,
      current_lat: null,
      current_lng: null,
      profile_completion_pct: 0,
      trust_score: 0,
      rating_avg: 0,
      rating_count: 0,
      created_at: at,
      updated_at: at,
    });
  }

  private guest(a: Row) {
    const name = str(a["_name"]).trim(),
      wa = str(a["_whatsapp"]).trim(),
      place = str(a["_location"]).trim(),
      now = this.now().getTime();
    const start = Date.parse(str(a["_starts"])),
      end = Date.parse(str(a["_ends"]));
    if (name.length < 2 || name.length > 80) throw new DbError("Please enter your name");
    if (!/^\+[1-9][0-9]{7,14}$/.test(wa))
      throw new DbError("Enter your WhatsApp number with country code");
    if (!place) throw new DbError("Please choose your area");
    if (!this.one("workers", (w) => w["user_id"] === a["_worker"] && w["is_listed"] === true))
      throw new DbError("Service provider not found");
    if (
      !(
        start >= now + 30 * 60_000 &&
        start <= now + 60 * 86_400_000 &&
        end > start &&
        end - start <= 12 * 3_600_000
      )
    )
      throw new DbError("Please choose a valid time");
    const label = a["_category"]
      ? (this.one("categories", (c) => c["id"] === a["_category"])?.["name"] ?? null)
      : null;
    if (
      a["_category"] &&
      !this.one(
        "worker_categories",
        (c) => c["worker_id"] === a["_worker"] && c["category_id"] === a["_category"],
      )
    )
      throw new DbError("This service provider does not offer that service");
    const open = this.rows("booking_requests").filter(
      (r) =>
        r["client_id"] === null &&
        r["status"] === "pending" &&
        r["client_whatsapp_number"] === wa &&
        Date.parse(str(r["starts_at"])) > now,
    );
    if (open.some((r) => r["worker_id"] === a["_worker"]))
      throw new DbError("You already have a request waiting with this service provider");
    if (open.length >= 3)
      throw new DbError("You have several requests waiting for a reply already");
    const req = this.insert(
      "booking_requests",
      {
        worker_id: a["_worker"],
        client_id: null,
        category_id: a["_category"] ?? null,
        service_label: label,
        starts_at: a["_starts"],
        ends_at: a["_ends"],
        message: a["_message"] ?? null,
        location_text: place.slice(0, 200),
        client_whatsapp_number: wa,
        guest_name: name,
      },
      null,
      true,
    );
    return this.put("guest_request_tokens", {
      token: uuid(),
      request_id: req["id"],
      created_at: this.now().toISOString(),
    })["token"];
  }

  private search(a: Row): Row[] {
    const q = str(a["_q"]).trim().toLowerCase();
    const cats = a["_category_ids"] as string[] | null | undefined;
    const lat = a["_lat"] as number | undefined,
      lng = a["_lng"] as number | undefined;
    const names = new Map(this.rows("profiles").map((p) => [p["id"], p]));
    const catName = new Map(
      this.rows("categories").map((c) => [c["id"], str(c["name"]).toLowerCase()]),
    );
    const group = (table: string) => {
      const m = new Map<unknown, Row[]>();
      for (const r of this.rows(table)) {
        const l = m.get(r["worker_id"]);
        if (l) l.push(r);
        else m.set(r["worker_id"], [r]);
      }
      return m;
    };
    const wc = group("worker_categories"),
      sk = group("worker_custom_skills"),
      ar = group("service_areas");
    const out: Row[] = [];
    for (const w of this.rows("workers")) {
      const id = w["user_id"],
        p = names.get(id),
        own = wc.get(id) ?? [];
      if (!w["is_listed"] || (a["_verified"] && w["verification_status"] !== "verified")) continue;
      if (
        (a["_provider_type"] === "company" || a["_provider_type"] === "freelancer") &&
        w["provider_type"] !== a["_provider_type"]
      )
        continue;
      if (cats && !own.some((c) => cats.includes(str(c["category_id"])))) continue;
      if (
        q &&
        ![
          w["bio"],
          p?.["full_name"],
          w["company_name"],
          ...(sk.get(id) ?? []).map((s) => s["name"]),
        ].some((v) => str(v).toLowerCase().includes(q)) &&
        !own.some((c) => catName.get(c["category_id"])?.includes(q))
      )
        continue;
      const near = (ar.get(id) ?? [])
        .map((s) => ({
          s,
          km:
            lat === undefined || lng === undefined
              ? null
              : distanceKm(lat, lng, Number(s["lat"]), Number(s["lng"])),
        }))
        .sort((x, y) => (x.km ?? 0) - (y.km ?? 0))[0];
      if (a["_sort"] === "distance" && near?.km == null) continue;
      out.push({
        user_id: id,
        bio: w["bio"],
        hourly_rate: w["hourly_rate"],
        rating_avg: w["rating_avg"],
        rating_count: w["rating_count"],
        verification_status: w["verification_status"],
        full_name: p?.["full_name"] ?? null,
        avatar_url: p?.["avatar_url"] ?? null,
        distance_km: near?.km ?? null,
        area_name: near?.s["name"] ?? null,
        lat: near?.s["lat"] ?? null,
        lng: near?.s["lng"] ?? null,
        radius_km: near?.s["radius_km"] ?? null,
        provider_type: w["provider_type"],
        company_name: w["company_name"],
      });
    }
    const num = (v: unknown, missing: number) =>
      v === null || v === undefined ? missing : Number(v);
    out.sort((x, y) => {
      const s = a["_sort"];
      const first =
        s === "distance"
          ? num(x["distance_km"], 1e9) - num(y["distance_km"], 1e9)
          : s === "price_low"
            ? num(x["hourly_rate"], 1e9) - num(y["hourly_rate"], 1e9)
            : s === "price_high"
              ? num(y["hourly_rate"], -1) - num(x["hourly_rate"], -1)
              : 0;
      return (
        first ||
        num(y["rating_avg"], -1) - num(x["rating_avg"], -1) ||
        (str(x["user_id"]) < str(y["user_id"]) ? -1 : 1)
      );
    });
    const limit = Math.min(Math.max(Number(a["_limit"] ?? 24), 1), 50),
      offset = Math.max(Number(a["_offset"] ?? 0), 0);
    return out.slice(offset, offset + limit);
  }

  // ---- sign-in -------------------------------------------------------------
  private user(id: string) {
    const p = this.one("profiles", (x) => x["id"] === id);
    if (!p) return null;
    const role =
      this.one("user_roles", (r) => r["user_id"] === id && r["is_primary"] === true)?.["role"] ??
      "client";
    return {
      id,
      aud: "authenticated",
      role: "authenticated",
      email: p["email"] ?? "",
      phone: "",
      email_confirmed_at: p["created_at"],
      confirmed_at: p["created_at"],
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: { full_name: p["full_name"], role },
      identities: [],
      created_at: p["created_at"],
      updated_at: p["updated_at"],
    };
  }
  session(id: string) {
    const exp = Math.floor(this.now().getTime() / 1000) + 7 * 86_400;
    const part = (v: unknown) =>
      btoa(JSON.stringify(v)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const token = `${part({ alg: "HS256", typ: "JWT" })}.${part({ sub: id, demo: true, exp, role: "authenticated", aud: "authenticated" })}.ZGVtbw`;
    return {
      access_token: token,
      refresh_token: `demo-${id}`,
      token_type: "bearer",
      expires_in: 7 * 86_400,
      expires_at: exp,
      user: this.user(id),
    };
  }
  private uid(headers: Headers): string | null {
    const body = headers
      .get("authorization")
      ?.replace(/^Bearer /i, "")
      .split(".")[1];
    if (!body) return null;
    try {
      const c = JSON.parse(atob(body.replace(/-/g, "+").replace(/_/g, "/"))) as {
        sub?: string;
        demo?: boolean;
      };
      return c.demo && c.sub && this.one("profiles", (p) => p["id"] === c.sub) ? c.sub : null;
    } catch {
      return null;
    }
  }

  private auth(
    path: string,
    params: URLSearchParams,
    body: Row,
    headers: Headers,
    method: string,
  ): Response {
    const fail = (msg: string, code: string, status = 400) =>
      json({ code: status, error_code: code, msg, message: msg }, status);
    const email = str(body["email"]).trim().toLowerCase();
    if (path === "token") {
      if (params.get("grant_type") === "refresh_token") {
        const id = str(body["refresh_token"]).replace(/^demo-/, "");
        return this.user(id)
          ? json(this.session(id))
          : fail("Invalid Refresh Token: Refresh Token Not Found", "refresh_token_not_found");
      }
      const login = /^(\d+)@phone\.bluelink\.life$/.exec(email);
      const p = this.one("profiles", (x) =>
        login
          ? str(x["phone"]).replace(/\D/g, "") === login[1]
          : str(x["email"]).toLowerCase() === email && email !== "",
      );
      const own = p && this.one("demo_passwords", (x) => x["user_id"] === p["id"]);
      if (!p || body["password"] !== (own ? own["password"] : DEMO_PASSWORD))
        return fail("Invalid login credentials", "invalid_credentials");
      return json(this.session(str(p["id"])));
    }
    if (path === "signup") {
      if (this.one("profiles", (x) => str(x["email"]).toLowerCase() === email && email !== ""))
        return fail("User already registered", "user_already_exists", 422);
      const meta = (body["data"] ?? {}) as Row,
        at = this.now().toISOString(),
        id = uuid();
      this.put("profiles", {
        id,
        full_name: meta["full_name"] ?? null,
        email,
        phone: meta["phone"] ?? null,
        avatar_url: null,
        locale: "en",
        dark_mode: false,
        is_active: true,
        created_at: at,
        updated_at: at,
      });
      this.put("demo_passwords", { user_id: id, password: body["password"] });
      this.call(
        "select_account_type",
        {
          _role: meta["role"] === "worker" ? "worker" : "client",
          _referral_code: meta["referral_code"],
        },
        id,
      );
      return json(this.session(id));
    }
    if (path === "logout") return new Response(null, { status: 204 });
    if (path === "recover" || path === "resend" || path === "otp") return json({});
    const uid = this.uid(headers);
    if (path === "user") {
      if (!uid) return fail("invalid JWT", "bad_jwt", 401);
      if (method === "PUT" && body["password"]) {
        const had = this.one("demo_passwords", (x) => x["user_id"] === uid);
        if (had) this.patch("demo_passwords", had, { password: body["password"] });
        else this.put("demo_passwords", { user_id: uid, password: body["password"] });
      }
      return json(this.user(uid));
    }
    return fail("Not available in the demo", "demo", 400);
  }

  /** In the demo any six digits confirm a business email, and no email is sent. */
  confirmCompany(token: string, companyName: string) {
    const id = this.uid(new Headers({ authorization: `Bearer ${token}` }));
    const w = id && this.one("workers", (x) => x["user_id"] === id);
    if (!w) return false;
    this.patch("workers", w, {
      provider_type: "company",
      company_name: companyName,
      business_email_verified_at: this.now().toISOString(),
    });
    return true;
  }

  // ---- requests ------------------------------------------------------------
  handle(method: string, url: URL, headers: Headers, text: string): Response {
    try {
      const path = url.pathname;
      const parse = () => (text ? (JSON.parse(text) as unknown) : {});
      if (path.startsWith("/auth/v1/"))
        return this.auth(path.slice(9), url.searchParams, parse() as Row, headers, method);
      if (path.startsWith("/storage/v1/")) {
        if (path.includes("/object/sign/"))
          return json(
            { statusCode: "404", error: "demo", message: "Demo documents have no file to open." },
            400,
          );
        const key = path.split("/object/")[1] ?? "";
        return json({ Id: uuid(), Key: key });
      }
      if (!path.startsWith("/rest/v1/")) return json({ message: "Not available in the demo" }, 404);
      const target = path.slice(9),
        uid = this.uid(headers);
      if (target.startsWith("rpc/")) {
        const args =
          method === "GET" || method === "HEAD"
            ? Object.fromEntries(url.searchParams)
            : (parse() as Row);
        return this.shape(this.call(target.slice(4), args, uid), headers, 200);
      }
      return this.table(method, target, url.searchParams, headers, parse, uid);
    } catch (e) {
      if (e instanceof DbError)
        return json({ message: e.message, code: e.code, details: null, hint: null }, e.status);
      throw e;
    }
  }

  private table(
    method: string,
    table: string,
    params: URLSearchParams,
    headers: Headers,
    body: () => unknown,
    uid: string | null,
  ): Response {
    const admin = this.isAdmin(uid),
      prefer = headers.get("prefer") ?? "";
    const matched = () =>
      this.rows(table).filter((r) => this.canRead(table, r, uid, admin) && matches(r, params));
    if (method === "GET" || method === "HEAD") {
      let rows = matched();
      const total = rows.length;
      rows = order(rows, params.get("order"));
      const from = Number(params.get("offset") ?? 0),
        limit = params.get("limit");
      rows = rows.slice(from, limit === null ? undefined : from + Number(limit));
      const range = `${rows.length ? `${from}-${from + rows.length - 1}` : "*"}/${prefer.includes("count=") ? total : "*"}`;
      if (method === "HEAD")
        return new Response(null, { status: 200, headers: { "content-range": range } });
      return this.shape(
        rows.map((r) => columns(r, params.get("select"))),
        headers,
        200,
        { "content-range": range },
      );
    }
    let done: Row[] = [];
    if (method === "POST") {
      const input = body(),
        list = (Array.isArray(input) ? input : [input]) as Row[];
      done = list.map((item) => {
        if (prefer.includes("resolution=merge-duplicates")) {
          const keys = params.get("on_conflict")?.split(",") ?? PK[table] ?? ["id"];
          const had = this.one(table, (r) => keys.every((k) => r[k] === item[k]));
          if (had) {
            if (!this.canWrite(table, had, uid, admin, "update"))
              throw new DbError("permission denied", 403, "42501");
            return this.update(table, had, item, uid);
          }
        }
        return this.insert(table, item, uid);
      });
    } else {
      const op = method === "DELETE" ? "delete" : "update";
      done = matched().filter((r) => this.canWrite(table, r, uid, admin, op));
      for (const r of done)
        if (op === "delete") this.drop(table, r);
        else this.update(table, r, body() as Row, uid);
    }
    if (!prefer.includes("return=representation"))
      return new Response(null, { status: method === "POST" ? 201 : 204 });
    return this.shape(
      done.map((r) => columns(r, params.get("select"))),
      headers,
      method === "POST" ? 201 : 200,
    );
  }

  private shape(
    value: unknown,
    headers: Headers,
    status: number,
    extra: Record<string, string> = {},
  ): Response {
    if (headers.get("accept")?.includes("vnd.pgrst.object") && Array.isArray(value)) {
      if (value.length !== 1)
        return json(
          {
            code: "PGRST116",
            details: `The result contains ${value.length} rows`,
            hint: null,
            message: "Cannot coerce the result to a single JSON object",
          },
          406,
        );
      return json(value[0], status, extra);
    }
    return json(value ?? null, status, extra);
  }
}

function json(value: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json", ...extra },
  });
}

function columns(row: Row, select: string | null): Row {
  if (!select || select === "*") return { ...row };
  return Object.fromEntries(select.split(",").map((c) => [c.trim(), row[c.trim()] ?? null]));
}

const NOT_FILTERS = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);

function matches(row: Row, params: URLSearchParams): boolean {
  for (const [col, raw] of params) if (!NOT_FILTERS.has(col) && !test(row[col], raw)) return false;
  return true;
}

function test(value: unknown, raw: string): boolean {
  const dot = raw.indexOf("."),
    op = raw.slice(0, dot),
    arg = raw.slice(dot + 1);
  if (op === "not") return !test(value, arg);
  if (op === "is")
    return arg === "null" ? value === null || value === undefined : String(value) === arg;
  if (op === "in")
    return arg
      .slice(1, -1)
      .split(",")
      .map((x) => x.replace(/^"|"$/g, ""))
      .includes(str(value));
  if (op === "eq") return value !== null && value !== undefined && String(value) === arg;
  if (op === "neq") return value !== null && value !== undefined && String(value) !== arg;
  if (value === null || value === undefined) return false;
  const [a, b] =
    typeof value === "number"
      ? [value, Number(arg)]
      : /^\d{4}-\d\d-\d\dT/.test(String(value))
        ? [Date.parse(String(value)), Date.parse(arg)]
        : [String(value), arg];
  switch (op) {
    case "gt":
      return a > b;
    case "gte":
      return a >= b;
    case "lt":
      return a < b;
    case "lte":
      return a <= b;
    default:
      throw new DbError(`filter "${op}" is not part of the demo`);
  }
}

/** The database sorts a status by its place in the list, not by its letters. Only documents are sorted this way. */
const STATUS_ORDER = ["pending", "approved", "rejected"];
const sortValue = (col: string, value: unknown) =>
  col === "status" && STATUS_ORDER.includes(String(value))
    ? STATUS_ORDER.indexOf(String(value))
    : value;

function order(rows: Row[], spec: string | null): Row[] {
  if (!spec) return rows;
  const keys = spec.split(",").map((s) => {
    const [col, ...rest] = s.split(".");
    return { col: col as string, desc: rest.includes("desc") };
  });
  return [...rows].sort((a, b) => {
    for (const { col, desc } of keys) {
      const x = sortValue(col, a[col]),
        y = sortValue(col, b[col]);
      if (x === y) continue;
      if (x === null || x === undefined) return desc ? -1 : 1;
      if (y === null || y === undefined) return desc ? 1 : -1;
      const c =
        typeof x === "number" && typeof y === "number" ? x - y : String(x) < String(y) ? -1 : 1;
      if (c) return desc ? -c : c;
    }
    return 0;
  });
}
