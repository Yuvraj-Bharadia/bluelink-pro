import people from "./people.json";
import categories from "./categories.json";
import reviewLines from "./review-lines.json";
import { UAE_AREAS } from "@/lib/uae-areas";

export type Row = Record<string, unknown>;
export type Tables = Record<string, Row[]>;

export type DemoWorker = (typeof people.workers)[number];
export type DemoClient = (typeof people.clients)[number];
export const DEMO_PEOPLE = people;
export const DEMO_PASSWORD = "bluelink-demo";
export const DEMO_ADMIN = {
  id: "00000000-0000-4000-8000-00000000ad01",
  name: "Demo Admin",
  email: "admin@demo.bluelink.life",
  phone: "+971500009999",
};

const DAY = 86_400_000;
const HOUR = 3_600_000;

/** Small seeded generator, so everyone sees the same demo. */
function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ID_KINDS = [
  "review",
  "booking",
  "request",
  "calendar",
  "rule",
  "area",
  "skill",
  "document",
  "favorite",
  "conversation",
  "message",
  "notification",
  "clientReview",
  "referral",
  "raffle",
  "exception",
  "role",
  "coupon",
  "dispute",
] as const;
function id(kind: (typeof ID_KINDS)[number], n: number) {
  const k = (ID_KINDS.indexOf(kind) + 1).toString(16).padStart(4, "0");
  return `de300000-${k}-4000-8000-${n.toString(16).padStart(12, "0")}`;
}

const GENERAL = [
  "On time and polite. Would book again.",
  "Good value for the hour.",
  "Quick to reply and easy to deal with.",
  "Did exactly what we agreed.",
  "Second time booking, same good result.",
  "Friendly and professional.",
  "Finished sooner than I expected.",
  "Took off shoes at the door without being asked.",
  "Price was the same as the profile.",
  "Explained everything clearly.",
  "Very happy with the result.",
  "Would recommend to a neighbour.",
  "",
  "",
];
const FAIR = [
  "Good work, but arrived about twenty minutes late.",
  "Fine overall. Needed a second visit to finish.",
  "Happy with the job, though messages were slow.",
];
const REPLIES = [
  "Thank you, it was a pleasure.",
  "Thanks for having me.",
  "Thank you for the kind words. See you next time.",
  "Sorry about the wait, and thank you for understanding.",
];
const NOTES = [
  "Second floor, lift available.",
  "Please call when you arrive.",
  "Parking is available for visitors.",
  "We have a small dog.",
  "The building needs your name at security.",
  "Please bring your own supplies.",
  null,
  null,
  null,
];

const HOURS: Record<string, { days: number[]; from: string; to: string }> = {
  weekday: { days: [1, 2, 3, 4, 5], from: "09:00:00", to: "17:00:00" },
  sixday: { days: [1, 2, 3, 4, 5, 6], from: "08:00:00", to: "18:00:00" },
  evening: { days: [0, 1, 2, 3, 4], from: "14:00:00", to: "21:00:00" },
  everyday: { days: [0, 1, 2, 3, 4, 5, 6], from: "08:00:00", to: "20:00:00" },
};

export function faceUrl(face: string) {
  return `/demo/faces/${face}.webp`;
}

export function buildTables(now = new Date()): Tables {
  const r = random(20261222);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(r() * list.length)] as T;
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const iso = (ms: number) => new Date(ms).toISOString();
  const cat = new Map(categories.map((c) => [c.slug, c]));
  const area = new Map(UAE_AREAS.map((a) => [a.slug, a]));
  const n: Record<string, number> = {};
  const next = (kind: (typeof ID_KINDS)[number]) => id(kind, (n[kind] = (n[kind] ?? 0) + 1));

  const t: Tables = {
    categories: categories.map((c) => ({ ...c })),
    skills: [],
    worker_skills: [],
    profiles: [],
    user_roles: [],
    workers: [],
    clients: [],
    worker_contacts: [],
    worker_categories: [],
    worker_custom_skills: [],
    service_areas: [],
    availability_rules: [],
    availability_exceptions: [],
    worker_documents: [],
    portfolio_items: [],
    reviews: [],
    bookings: [],
    booking_requests: [],
    calendar_entries: [],
    client_reviews: [],
    favorites: [],
    conversations: [],
    messages: [],
    notifications: [],
    call_requests: [],
    guest_request_tokens: [],
    referral_codes: [],
    referrals: [],
    raffle_entries: [],
    coupons: [],
    reports_disputes: [],
    company_email_verifications: [],
  };
  const add = (table: string, row: Row) => {
    (t[table] as Row[]).push(row);
    return row;
  };

  const person = (
    p: { id: string; name: string; email: string; phone: string },
    avatar: string | null,
    joined: number,
    role: string,
  ) => {
    add("profiles", {
      id: p.id,
      full_name: p.name,
      email: p.email,
      phone: p.phone,
      avatar_url: avatar,
      locale: "en",
      dark_mode: false,
      is_active: true,
      created_at: iso(joined),
      updated_at: iso(joined),
    });
    add("user_roles", {
      id: next("role"),
      user_id: p.id,
      role,
      is_primary: true,
      created_at: iso(joined),
    });
    add("referral_codes", {
      user_id: p.id,
      code: "BL" + p.id.replace(/-/g, "").slice(0, 6).toUpperCase(),
      created_at: iso(joined),
    });
  };

  person(DEMO_ADMIN, null, midnight - 300 * DAY, "client");
  add("user_roles", {
    id: next("role"),
    user_id: DEMO_ADMIN.id,
    role: "admin",
    is_primary: false,
    created_at: iso(midnight),
  });
  add("clients", {
    user_id: DEMO_ADMIN.id,
    default_address_id: null,
    created_at: iso(midnight - 300 * DAY),
  });

  for (const c of people.clients) {
    const joined = midnight - Math.floor(20 + r() * 260) * DAY;
    person(c, faceUrl(c.face), joined, "client");
    add("clients", { user_id: c.id, default_address_id: null, created_at: iso(joined) });
  }

  people.workers.forEach((w, wi) => {
    const joined = midnight - Math.floor((w.reviews ? 90 : 3) + r() * (w.reviews ? 240 : 14)) * DAY;
    person(w, faceUrl(w.face), joined, "worker");
    add("clients", { user_id: w.id, default_address_id: null, created_at: iso(joined) });
    const main = cat.get(w.cats[0] as string);
    const hours = HOURS[w.hours] as (typeof HOURS)[string];
    for (const slug of w.cats)
      add("worker_categories", { worker_id: w.id, category_id: cat.get(slug)?.id });
    w.skills.forEach((name, k) =>
      add("worker_custom_skills", {
        id: next("skill"),
        worker_id: w.id,
        name,
        created_at: iso(joined + k * 1000),
      }),
    );
    w.areas.forEach((slug, k) => {
      const a = area.get(slug);
      if (a)
        add("service_areas", {
          id: next("area"),
          worker_id: w.id,
          name: a.name,
          lat: a.lat,
          lng: a.lng,
          radius_km: w.radius,
          is_home_base: false,
          created_at: iso(joined + k * 1000),
        });
    });
    for (const d of hours.days)
      add("availability_rules", {
        id: next("rule"),
        worker_id: w.id,
        day_of_week: d,
        start_time: hours.from,
        end_time: hours.to,
        is_recurring: true,
      });
    if (r() < 0.25) {
      const off = new Date(midnight + Math.floor(5 + r() * 12) * DAY);
      add("availability_exceptions", {
        id: next("exception"),
        worker_id: w.id,
        date: `${off.getFullYear()}-${String(off.getMonth() + 1).padStart(2, "0")}-${String(off.getDate()).padStart(2, "0")}`,
        is_blocked: true,
        reason: "Day off",
      });
    }
    add("worker_contacts", { worker_id: w.id, whatsapp_number: w.phone, updated_at: iso(joined) });
    const docStatus = w.status === "verified" ? "approved" : "pending";
    if (w.status !== "unverified") {
      for (const type of w.company ? ["id", "license"] : ["id", "certificate"]) {
        add("worker_documents", {
          id: next("document"),
          worker_id: w.id,
          type,
          file_url: `${w.id}/${type}.pdf`,
          status: docStatus,
          notes: null,
          reviewed_at: docStatus === "approved" ? iso(joined + 2 * DAY) : null,
          reviewed_by: null,
          created_at: iso(
            docStatus === "approved"
              ? joined + DAY
              : now.getTime() - (2 + (parseInt(w.id.slice(0, 2), 16) % 90)) * HOUR,
          ),
        });
      }
    }

    const startHour = Number(hours.from.slice(0, 2));
    const span = Number(hours.to.slice(0, 2)) - startHour;
    const booking = (
      dayOffset: number,
      hour: number,
      length: number,
      clientIndex: number,
      status: string,
    ) => {
      const c = people.clients[clientIndex % people.clients.length] as DemoClient;
      const start = midnight + dayOffset * DAY + hour * HOUR;
      const b = add("bookings", {
        id: next("booking"),
        client_id: c.id,
        worker_id: w.id,
        category_id: main?.id ?? null,
        status,
        scheduled_start: iso(start),
        scheduled_end: iso(start + length * HOUR),
        address_id: null,
        notes: pick(NOTES),
        photo_urls: [],
        price_estimate: w.hourly * length,
        price_final: status === "completed" ? w.hourly * length : null,
        is_emergency: false,
        is_instant_booking: false,
        is_reviewed: false,
        created_at: iso(start - 3 * DAY),
        updated_at: iso(Math.min(start, now.getTime())),
      });
      const place = area.get(c.area)?.name ?? "Dubai";
      add("booking_requests", {
        id: next("request"),
        booking_id: b["id"],
        worker_id: w.id,
        client_id: c.id,
        category_id: main?.id ?? null,
        service_label: main?.name ?? null,
        starts_at: b["scheduled_start"],
        ends_at: b["scheduled_end"],
        message: b["notes"],
        location_text: place,
        client_whatsapp_number: c.phone,
        guest_name: null,
        status: "accepted",
        created_at: b["created_at"],
        updated_at: b["created_at"],
      });
      add("calendar_entries", {
        id: next("calendar"),
        worker_id: w.id,
        kind: "booking",
        title: main?.name ?? "Service booking",
        service_label: main?.name ?? null,
        customer_name: c.name,
        booking_id: b["id"],
        location_text: place,
        notes: null,
        starts_at: b["scheduled_start"],
        ends_at: b["scheduled_end"],
        source: "platform",
        created_at: b["created_at"],
        updated_at: b["created_at"],
      });
      return { b, c };
    };

    // Completed work, each with its review, spread back to the day they joined.
    const own = [...((reviewLines as Record<string, string[]>)[w.cats[0] as string] ?? [])];
    const general = [...GENERAL];
    const span2 = Math.max(10, Math.floor((midnight - joined) / DAY) - 3);
    let total = 0;
    for (let k = 0; k < w.reviews; k++) {
      const back = 2 + Math.floor(((k + r() * 0.8) / w.reviews) * span2);
      const { b, c } = booking(
        -back,
        startHour + Math.floor(r() * Math.max(1, span - 3)),
        pick([1, 2, 2, 3]),
        wi * 11 + k * 7,
        "completed",
      );
      const five = r() < (w.score - 4) * 1.02;
      const rating = five ? 5 : r() < 0.86 ? 4 : 3;
      const near = () => Math.max(3, Math.min(5, rating + (r() < 0.25 ? (r() < 0.5 ? -1 : 1) : 0)));
      const comment =
        rating === 3
          ? pick(FAIR)
          : own.length && r() < 0.5
            ? own.splice(Math.floor(r() * own.length), 1)[0]
            : general.length
              ? general.splice(Math.floor(r() * general.length), 1)[0]
              : "";
      const done = new Date(String(b["scheduled_end"])).getTime();
      b["is_reviewed"] = true;
      total += rating;
      add("reviews", {
        id: next("review"),
        booking_id: b["id"],
        client_id: c.id,
        worker_id: w.id,
        rating_overall: rating,
        rating_cleanliness: near(),
        rating_professionalism: near(),
        rating_punctuality: rating === 3 ? 3 : near(),
        rating_communication: near(),
        comment: comment || null,
        worker_reply:
          comment && r() < 0.18 ? (rating === 3 ? REPLIES[3] : pick(REPLIES.slice(0, 3))) : null,
        created_at: iso(done + 5 * HOUR),
      });
      if (r() < 0.6)
        add("client_reviews", {
          id: next("clientReview"),
          booking_id: b["id"],
          worker_id: w.id,
          client_id: c.id,
          rating_overall: r() < 0.8 ? 5 : 4,
          rating_punctuality: 5,
          rating_instructions: r() < 0.7 ? 5 : 4,
          rating_respect: 5,
          comment: null,
          created_at: iso(done + 6 * HOUR),
        });
    }

    // What is coming up: some confirmed jobs and some requests to answer.
    const openDay = (from: number) => {
      for (let d = from; d < from + 8; d++)
        if (hours.days.includes(new Date(midnight + d * DAY).getDay())) return d;
      return from;
    };
    const jobs = Math.floor(r() * 4);
    for (let k = 0; k < jobs; k++)
      booking(openDay(1 + k * 2), startHour + 1 + k * 2, 2, wi * 13 + k * 31 + 5, "accepted");
    const waiting = wi % 3 === 0 ? 2 : 1;
    for (let k = 0; k < waiting; k++) {
      const c = people.clients[(wi * 17 + k * 41 + 9) % people.clients.length] as DemoClient;
      const start = midnight + openDay(3 + k * 3) * DAY + (startHour + 4 + k) * HOUR;
      const req = add("booking_requests", {
        id: next("request"),
        booking_id: null,
        worker_id: w.id,
        client_id: c.id,
        category_id: main?.id ?? null,
        service_label: main?.name ?? null,
        starts_at: iso(start),
        ends_at: iso(start + 2 * HOUR),
        message: pick(NOTES),
        location_text: area.get(c.area)?.name ?? "Dubai",
        client_whatsapp_number: c.phone,
        guest_name: null,
        status: "pending",
        created_at: iso(now.getTime() - (2 + k * 5) * HOUR),
        updated_at: iso(now.getTime() - (2 + k * 5) * HOUR),
      });
      add("notifications", {
        id: next("notification"),
        user_id: w.id,
        type: "booking_request",
        title: "New service request",
        body: `${main?.name ?? "Service"} requested`,
        related_entity_type: "booking_request",
        related_entity_id: req["id"],
        is_read: false,
        created_at: req["created_at"],
      });
    }

    add("workers", {
      user_id: w.id,
      bio: w.bio,
      hourly_rate: w.hourly,
      daily_rate: w.daily,
      years_experience: w.years,
      languages: w.langs,
      age: null,
      gender: null,
      nationality: null,
      provider_type: w.company ? "company" : "freelancer",
      company_name: w.company,
      business_email_verified_at: w.company ? iso(joined) : null,
      verification_status: w.status,
      is_listed: true,
      is_available_now: r() < 0.5,
      requires_approval: w.approval,
      response_time_minutes_avg: w.reply,
      whatsapp_public: w.wa,
      service_radius_km: w.radius,
      current_lat: null,
      current_lng: null,
      profile_completion_pct: 100,
      trust_score: 0,
      rating_avg: w.reviews ? Math.round((total / w.reviews) * 100) / 100 : 0,
      rating_count: w.reviews,
      created_at: iso(joined),
      updated_at: iso(joined),
    });
  });

  // Saved providers, conversations and referrals, so every client account has something in it.
  people.clients.forEach((c, i) => {
    for (let k = 0; k < 2 + (i % 3); k++) {
      const w = people.workers[(i * 19 + k * 37) % 150] as DemoWorker;
      add("favorites", {
        id: next("favorite"),
        client_id: c.id,
        worker_id: w.id,
        created_at: iso(midnight - (k + 1) * 3 * DAY),
      });
    }
    const w = people.workers[(i * 7 + 3) % 150] as DemoWorker;
    const at = now.getTime() - (30 + i * 3) * 60_000;
    const conv = add("conversations", {
      id: next("conversation"),
      booking_id: null,
      client_id: c.id,
      worker_id: w.id,
      created_at: iso(at - 2 * HOUR),
    });
    const talk: [string, string][] = [
      [c.id, `Hi ${w.name.split(" ")[0]}, are you free this week?`],
      [w.id, "Hello. Yes, I have time on two mornings. What do you need?"],
      [c.id, `It's in ${area.get(c.area)?.name ?? "Dubai"}. I'll send a request with the details.`],
      [w.id, "Perfect, I'll confirm as soon as it comes in."],
    ];
    talk.forEach(([sender, content], k) =>
      add("messages", {
        id: next("message"),
        conversation_id: conv["id"],
        sender_id: sender,
        type: "text",
        content,
        file_url: null,
        read_at: null,
        created_at: iso(at - (talk.length - k) * 9 * 60_000),
      }),
    );
  });
  for (let i = 0; i < 40; i++) {
    const a = people.workers[i * 2] as DemoWorker,
      b = people.workers[i * 2 + 1] as DemoWorker;
    const ref = add("referrals", {
      id: next("referral"),
      referrer_id: a.id,
      referee_id: b.id,
      code: "BL" + a.id.replace(/-/g, "").slice(0, 6).toUpperCase(),
      reward_status: "entered",
      created_at: iso(midnight - i * 4 * DAY),
    });
    for (const [who, reason] of [
      [a.id, "Referred a service provider"],
      [b.id, "Joined with a referral"],
    ] as const)
      add("raffle_entries", {
        id: next("raffle"),
        user_id: who,
        referral_id: ref["id"],
        reason,
        draw_name: "AED 500 raffle",
        created_at: ref["created_at"],
      });
  }
  add("coupons", {
    id: next("coupon"),
    code: "WELCOME10",
    discount_type: "percent",
    discount_value: 10,
    usage_limit: 100,
    used_count: 0,
    expires_at: null,
    is_active: true,
    created_at: iso(midnight - 9 * DAY),
  });
  const late = (t["bookings"] as Row[]).find((b) => b["status"] === "completed");
  if (late)
    add("reports_disputes", {
      id: next("dispute"),
      booking_id: late["id"],
      raised_by: late["client_id"],
      reason: "The job took an hour longer than agreed.",
      evidence_urls: [],
      status: "open",
      resolution_notes: null,
      created_at: iso(midnight - DAY),
      updated_at: iso(midnight - DAY),
    });
  return t;
}
