// ============================================================
//  Handsoff — WhatsApp AI Worker  v8
//
//  NEW IN v8:
//  ✅ FIXED: template media headers (image/video/doc) now use Meta's
//     Resumable Upload API to get a real header_handle, instead of a
//     plain messaging media_id. This was the cause of:
//     "Check the handle provided for the uploaded media in the request."
//     Requires a new APP_ID env var (see ENV VARIABLES below).
//  ✅ FIXED: sending a template that has an IMAGE/VIDEO/DOCUMENT header
//     now actually includes that media in the send (POST /send accepts
//     headerMediaUrl). Before this, every send of a media-header
//     template silently failed ("Done — 0 sent, 1 failed") because no
//     header component was ever sent. GET /templates now also returns
//     headerFormat so the dashboard knows when to ask for it.
//
//  NEW IN v7:
//  ✅ AI reads custom instructions from D1 ai_settings table
//  ✅ Auto lead scoring — Cold → Warm → Hot based on intent
//  ✅ Auto follow-up scheduler (Cloudflare Cron Trigger)
//  ✅ follow_up_sent + last_user_reply_at columns tracked
//
//  ALL PREVIOUS FEATURES KEPT:
//  ✅ OpenAI GPT-4o-mini full sales AI + 50-msg history
//  ✅ Image intent (meta ads / seo / whatsapp automation / ai)
//  ✅ Error-throwing senders (text / image / template)
//  ✅ POST /auth, GET /templates, GET /contacts, GET /messages
//  ✅ POST /send, PATCH /contacts/tag, GET /debug-send
//  ✅ All dashboard routes protected by X-Access-Key
//  ✅ Webhook verify + incoming handler
//
//  ENV VARIABLES
//  VERIFY_TOKEN    · Meta webhook verify token
//  ACCESS_TOKEN    · Meta permanent system user access token
//  PHONE_ID        · WhatsApp Phone Number ID
//  WABA_ID         · WhatsApp Business Account ID
//  APP_ID          · Meta App ID (Facebook Developer App) — REQUIRED for
//                    template media headers. Used with the Resumable
//                    Upload API (POST /{APP_ID}/uploads) to get a
//                    header_handle for image/video/document template
//                    headers. Find it in developers.facebook.com → your
//                    app → Settings → Basic → App ID.
//  OPENAI_API_KEY  · OpenAI secret key
//  DASHBOARD_KEY     · CRM login key
//  FOLLOWUP_TEMPLATE · Template name to send as follow-up (e.g. "followup")
//  DB                 · D1 binding
//
//  D1 SCHEMA — run once (or ALTER if upgrading):
//  ─────────────────────────────────────────────
//  CREATE TABLE IF NOT EXISTS contacts (
//    id INTEGER PRIMARY KEY AUTOINCREMENT,
//    phone TEXT UNIQUE NOT NULL,
//    name TEXT DEFAULT 'Unknown',
//    tag TEXT DEFAULT 'cold',
//    source TEXT DEFAULT 'whatsapp',
//    status TEXT DEFAULT 'new',
//    last_user_reply_at DATETIME,
//    follow_up_sent INTEGER DEFAULT 0,
//    last_read_at DATETIME,          -- dashboard last read this contact
//    lead_score INTEGER DEFAULT 0,   -- 0-100 lead score
//    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
//  );
//  CREATE TABLE IF NOT EXISTS messages (
//    id INTEGER PRIMARY KEY AUTOINCREMENT,
//    phone TEXT NOT NULL,
//    role TEXT NOT NULL,
//    type TEXT NOT NULL,
//    content TEXT NOT NULL,
//    direction TEXT NOT NULL,
//    msg_id TEXT,                    -- WhatsApp message ID (wamid)
//    status TEXT DEFAULT 'sent',     -- sent | delivered | read (outgoing only)
//    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
//  );
//  -- ALTER for upgrade:
//  ALTER TABLE messages ADD COLUMN msg_id TEXT;
//  ALTER TABLE messages ADD COLUMN status TEXT DEFAULT 'sent';
//
//  -- If upgrading from v5/v6, run these ALTERs:
//  ALTER TABLE contacts ADD COLUMN last_user_reply_at DATETIME;
//  ALTER TABLE contacts ADD COLUMN follow_up_sent INTEGER DEFAULT 0;
//  ALTER TABLE contacts ADD COLUMN last_read_at DATETIME;
//  ALTER TABLE contacts ADD COLUMN lead_score INTEGER DEFAULT 0;
//
//  CRON TRIGGER (wrangler.toml):
//  ─────────────────────────────
//  [triggers]
//  crons = ["0 * * * *"]   <- runs every hour
//
//  wrangler.toml [[d1_databases]]:
//  binding = "DB" / database_name = "handsoff" / database_id = "YOUR_ID"
// ============================================================

// ── AUTO-TAGGING KEYWORDS ──────────────────────────────────
//
//  SCORING LOGIC:
//  cold  → warm : ≥3 warm keywords across ALL user messages
//  warm  → hot  : ≥3 hot keywords AND must already be warm
//                 (prevents cold→hot in one message)
//
//  WARM signals: user sharing business context, showing interest
//  HOT signals:  explicit buying intent — pricing, demo, payment, booking
//
//  Rules for keyword design:
//  - WARM words = business/industry context (NOT casual conversation)
//  - HOT words  = clear purchase intent ONLY (NOT ambiguous words like "yes","today","call")
//  - No word appears in both lists
//
// ── WARM keywords: business/industry context words ──────────
// Rules:
//   - Must be specific enough to not appear in casual chat
//   - Short generic words AVOIDED (e.g. "app","seo","crm","brand")
//   - Scored across last 10 user messages only
const WARM_KEYWORDS = [
  // Clear industry mentions
  "pharma company","pcd company","pcd pharma","pcd franchise",
  "real estate","property dealer","real estate agent","property broker",
  "immigration consultant","automobile dealer","education institute",
  // Explicit business declarations
  "mera business","meri company","apna business","hamari company",
  "business hai","mera startup","our company","my company",
  "hum ek company","hamare business",
  // Specific service interest (multi-word only)
  "digital marketing","lead generation","whatsapp marketing",
  "whatsapp automation","meta ads","google ads","facebook ads",
  "social media marketing","website development","mobile app",
  "crm software","marketing automation",
  // Scale / location context
  "pan india","all india","across india","multiple cities",
  "nationwide","state wise","city wise",
  // Team / operations context
  "mera team","our team","sales team","marketing team",
  "hamare distributors","our clients","hamare agents"
];

// ── HOT keywords: clear buying intent ONLY ────────────────────
// Rules:
//   - Must be unambiguous purchase signals
//   - Multi-word phrases preferred to avoid false matches
//   - "demo", "price", "payment" kept as they are strong enough alone
const HOT_KEYWORDS = [
  // Pricing questions (explicit)
  "price","pricing","kitna lagega","kitna charge","total cost",
  "package price","how much does","rate list","charges kya",
  "quote bhejo","send quotation","what is the cost",
  // Demo request (explicit)
  "demo chahiye","demo dikhao","show me the demo","live demo",
  "demo book","book a demo","schedule a demo","free demo",
  // Payment intent
  "payment karna","pay karna","advance dena","token amount",
  "ready to pay","make payment","done deal","finalize karte",
  // Booking / scheduling (specific phrases)
  "book a call","schedule a call","fix a meeting","appointment fix",
  "book meeting","kab mil sakte","call schedule karo","zoom call",
  "video call karte","meeting fix karo","baat karte hain is week",
  // Proposal / contract
  "send proposal","proposal bhejo","send agreement","contract sign",
  "quotation bhejo","send me details","final quote",
  // Strong intent phrases
  "ready to start","shuru karna hai","abhi shuru","start karna chahta",
  "want to purchase","lena chahta","buy karna hai","proceed karna",
  "interested in starting","sign up karna","onboard karna"
];

// Score thresholds
// WARM: 2 warm keyword matches in last 10 msgs → cold becomes warm
// HOT:  2 hot keyword matches in last 10 msgs AND must already be warm
const WARM_THRESHOLD = 2;
const HOT_THRESHOLD  = 2;

// ── Typing effect (shows "typing…" on the customer's WhatsApp before an AI reply) ──
// Short replies wait TYPING_BASE_MS; every character beyond TYPING_FREE_CHARS adds
// TYPING_PER_CHAR_MS, up to TYPING_MAX_MS. Time already spent waiting for GPT counts
// toward the delay. WhatsApp itself hides the indicator after 25s, so keep MAX below that.
// Set the TYPING_EFFECT env var to "off" to disable it.
const TYPING_BASE_MS     = 2000;
const TYPING_FREE_CHARS  = 40;
const TYPING_PER_CHAR_MS = 30;
const TYPING_MAX_MS      = 12000;

export default {

  // ════════════════════════════════════════════════════════
  //  SCHEDULED HANDLER — runs on cron trigger (every hour)
  //  Sends follow-up to leads who haven't replied in 24h
  //  and haven't already received a follow-up
  // ════════════════════════════════════════════════════════
  async scheduled(event, env, ctx) {
    const now = new Date();
    console.log("⏰ Cron triggered:", now.toISOString());

    // ── Hourly guard ─────────────────────────────────────────────────────
    // If cron is accidentally set to */1 (every minute) instead of 0 *
    // (every hour), this prevents mass-spamming leads. Only run the full
    // reminder + follow-up logic at the top of each hour (minute 0..4).
    // Manual /run-reminders-now bypasses this guard intentionally.
    const minute = now.getUTCMinutes();
    if (minute > 4) {
      console.log(`⏭ Cron skipped (minute ${minute}) — will only run in minutes 0–4. Fix cron to '0 * * * *'.`);
      return;
    }

    ctx.waitUntil(Promise.all([
      runFollowUps(env),
      runAiReminders(env),
      retryFailedCapiEvents(env).catch(e => console.warn("CAPI retry error:", e.message)),
    ]));
  },

  // ════════════════════════════════════════════════════════
  //  FETCH HANDLER
  // ════════════════════════════════════════════════════════
  async fetch(request, env, ctx) {

    const cors = {
      "Access-Control-Allow-Origin":  "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS, PATCH, DELETE, PUT",
      "Access-Control-Allow-Headers": "Content-Type, X-Access-Key",
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    const url = new URL(request.url);

    // ── Validate critical env vars early ─────────────────────────────────
    // EXCEPT for /auth and /env-check — those must always be reachable so
    // the user can log in and diagnose what's wrong. Without this bypass,
    // a missing WABA_ID causes the login page to show "Invalid key" instead
    // of the real "missing env var" error, which is very confusing.
    const bypassPaths = ["/auth", "/env-check"];
    if (!bypassPaths.includes(url.pathname)) {
      const missingVars = ["PHONE_ID","ACCESS_TOKEN","WABA_ID","DASHBOARD_KEY"].filter(k=>!env[k]);
      if (missingVars.length > 0) {
        const msg = `Worker missing required env vars: ${missingVars.join(", ")}. ` +
          `Go to Cloudflare Dashboard → Workers & Pages → your worker → Settings → Variables and secrets, add them, then redeploy.`;
        console.error("❌ Missing env vars:", missingVars.join(", "));
        return new Response(JSON.stringify({ error: msg }), {
          status: 500,
          headers: { ...cors, "Content-Type": "application/json" }
        });
      }
      if (!env.DB) {
        const msg = "D1 database not bound. Go to Cloudflare → Workers & Pages → your worker → Settings → Bindings, " +
          "add a D1 Database binding with Variable name 'DB', select your D1 database, then click Deploy.";
        console.error("❌ D1 binding missing");
        return new Response(JSON.stringify({ error: msg }), {
          status: 500,
          headers: { ...cors, "Content-Type": "application/json" }
        });
      }
    }

    const J   = (d, s=200) => new Response(JSON.stringify(d), { status:s, headers:{...cors,"Content-Type":"application/json"} });
    const E   = (m, s=400) => J({ error: m }, s);

    function checkAuth() {
      // Accept key via header (API calls) OR via ?_= query param (<img>/<video> tags can't send headers)
      const k = request.headers.get("X-Access-Key") || url.searchParams.get("_") || url.searchParams.get("key");
      return (!k || k !== env.DASHBOARD_KEY) ? E("Unauthorized", 401) : null;
    }


    // ══════════════════════════════════════════
    //  DB HELPERS
    // ══════════════════════════════════════════

    async function saveContact(phone, name, source="whatsapp") {
      try {
        await env.DB.prepare(`
          INSERT INTO contacts (phone,name,tag,source,status)
          VALUES(?1,?2,'open',?3,'new')
          ON CONFLICT(phone) DO UPDATE SET name=excluded.name
        `).bind(phone, (!name||name==="undefined"||name.trim()===""?"Unknown":name.trim()), source).run();
      } catch(e) {
        // Fallback for old schema without source/status columns
        try {
          await env.DB.prepare(`
            INSERT INTO contacts (phone,name,tag)
            VALUES(?1,?2,'open')
            ON CONFLICT(phone) DO UPDATE SET name=excluded.name
          `).bind(phone, (!name||name==="undefined"||name.trim()===""?"Unknown":name.trim())).run();
        } catch(e2) {
          // Last resort for very old schemas (no UNIQUE(phone), no source/status): insert only if the phone is not there yet,
          // so a contact is never silently missing from the Inbox and is never duplicated either.
          try {
            await env.DB.prepare(`
              INSERT INTO contacts (phone,name) SELECT ?1,?2 WHERE NOT EXISTS (SELECT 1 FROM contacts WHERE phone=?1)
            `).bind(phone, (!name||name==="undefined"||name.trim()===""?"Unknown":name.trim())).run();
          } catch(e3) { console.error("saveContact failed:", e3.message); }
        }
      }
    }

    async function saveMessage(phone, role, type, content, direction, msgId=null, status="sent") {
      try {
        await env.DB.prepare(
          `INSERT INTO messages (phone,role,type,content,direction,msg_id,status) VALUES(?1,?2,?3,?4,?5,?6,?7)`
        ).bind(phone, role, type, content, direction, msgId, direction==="incoming"?"read":status).run();
      } catch(e) {
        // Fallback if new columns don't exist yet
        await env.DB.prepare(
          `INSERT INTO messages (phone,role,type,content,direction) VALUES(?1,?2,?3,?4,?5)`
        ).bind(phone, role, type, content, direction).run();
      }
    }

    async function loadHistory(phone) {
      const { results } = await env.DB.prepare(
        `SELECT role,content FROM messages WHERE phone=?1 ORDER BY timestamp DESC LIMIT 50`
      ).bind(phone).all();
      return results.reverse();
    }

    // ══════════════════════════════════════════
    //  AI LEAD SCORING ENGINE (0–100)
    //  Primary: GPT-4o-mini reads conversation and scores intent
    //  Fallback: keyword-based scoring if no AI key configured
    //
    //  AI output: { score, status, reason }
    //  score  → lead_score column (0–100)
    //  status → tag column (cold/warm/hot)  — never downgrades acquired/disqualified
    //  reason → ai_score_reason column (shown in dashboard)
    // ══════════════════════════════════════════

    function keywordFallbackScore(msgs) {
      const userMsgs  = msgs.filter(r=>r.direction==="incoming");
      const allText   = " " + userMsgs.map(r=>r.content.toLowerCase()).join(" ") + " ";
      const lastMsg   = (userMsgs[userMsgs.length-1]?.content||"").toLowerCase();
      const fullConvo = msgs.map(r=>r.content.toLowerCase()).join(" ");
      let score = 0; const signals = [];

      // ── WARM signals (10 pts each) ────────────────────────────────────────
      const warmChecks = [
        [WARM_KEYWORDS.some(k=>allText.includes(k)),            "industry mention"],
        [/\bprice\b|\bcost\b|\bcharge\b|\brate\b|\bfees\b/.test(allText), "price inquiry"],
        [/\bdigital marketing\b|\bads\b|\bleads?\b|\bseo\b|\bcampaign\b/.test(allText), "service interest"],
        [userMsgs.length >= 3,                                  "multiple replies"],
        [/\bbusiness\b|\bcompany\b|\bstartup\b|\bshop\b/.test(allText), "business context"],
      ];
      for(const [hit, label] of warmChecks) { if(hit){ score+=10; signals.push(label); } }

      // ── HOT signals (20 pts each) ─────────────────────────────────────────
      // Budget: any number ≥ 5000 mentioned (5000, 10000, 20000, 1 lakh, etc.)
      const hasBudget = /\b[5-9]\d{3,}\b|\b[1-9]\d{4,}\b|\blakh\b|\bk budget\b|\b\d+k\b/.test(allText);
      // Location given
      const hasLocation = /\b(delhi|mumbai|bangalore|hyderabad|pune|chennai|kolkata|panchkula|chandigarh|noida|gurgaon|jaipur|lucknow|ahmedabad|surat|indore|bhopal|nagpur|ludhiana|amritsar|mohali|shimla|dehradun|faridabad|gurugram|ghaziabad|agra|meerut|varanasi|patna|ranchi|bhubaneswar|kochi|coimbatore|vizag|rajkot|vadodara|surat|nashik)\b/.test(allText)
        || /\b(my city|our city|hum.*mein|main.*mein reh|local mein|nearby|near me)\b/.test(allText);
      // Time/appointment confirmed
      const hasTimeSlot = /\b([1-9]|1[0-2])\s*(am|pm)\b|\b(morning|afternoon|evening|subah|shaam|dopahar)\b|\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|aaj|kal|parso)\b/.test(allText);
      // Confirmation after agent proposes something
      const hasConfirm = /^(yes|ok|okay|haan|ha|theek|done|sure|bilkul|perfect|great|accha|acha|thik|sahi)/.test(lastMsg.trim())
        || /\b(yes|confirm|agreed|finalized|set kar|book kar)\b/.test(lastMsg);
      // Scheduling a meeting/visit/call
      const hasMeeting = /\b(visit|meeting|call|milna|baat|demo|appointment)\b/.test(allText)
        && (hasTimeSlot || hasConfirm);
      // HOT keywords
      const hasHotKw = HOT_KEYWORDS.some(k=>allText.includes(k));

      const hotChecks = [
        [hasBudget,   "budget disclosed"],
        [hasLocation && userMsgs.length>=3, "location shared + engaged"],
        [hasMeeting,  "meeting/visit being scheduled"],
        [hasConfirm && userMsgs.length>=4,  "confirmed action"],
        [hasHotKw,    "explicit buy intent"],
      ];
      for(const [hit, label] of hotChecks) { if(hit){ score+=20; signals.push(label); } }

      // ── Negative signals ──────────────────────────────────────────────────
      if(/\bjust checking\b|\btime pass\b|\bnot interested\b|\blater\b|\bnot now\b/.test(allText)) score=Math.min(score,25);
      if(userMsgs.length===1 && /^(hi|hello|hlo|hey|namaste|hy)$/.test(userMsgs[0]?.content?.toLowerCase()?.trim()||"")) score=5;

      // ── Volume bonus (2 pts per message, max 10) ──────────────────────────
      score += Math.min(userMsgs.length, 5) * 2;

      const s = Math.min(Math.max(Math.round(score), 0), 100);
      const status = s >= 65 ? "hot" : s >= 25 ? "warm" : "cold";
      const reason = signals.length ? signals.slice(0,3).join(", ") + " (keyword)" : "Engagement tracked (AI not configured)";
      return { score: s, status, reason };
    }

    async function aiLeadScore(phone) {
      try {
        // Load last 12 messages for context
        const { results: msgs } = await env.DB.prepare(`
          SELECT role, content, direction, timestamp FROM messages
          WHERE phone=?1 ORDER BY timestamp DESC LIMIT 12
        `).bind(phone).all();
        const chronological = [...msgs].reverse();

        // Get current contact state
        const contact = await env.DB.prepare(
          `SELECT tag, lead_score FROM contacts WHERE phone=?1`
        ).bind(phone).first();
        if (!contact) return;
        const currentTag = contact?.tag || "cold";

        // Never touch manually managed stages
        if (currentTag === "acquired" || currentTag === "disqualified") return;

        // Build AI result — try AI first, fall back to keywords
        let result = null;
        let fromAI = false; // true only when GPT produced the score (used for Meta CAPI QualifiedLead)
        // Ensure table exists before fetching key
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_settings (key TEXT PRIMARY KEY, value TEXT)`).run().catch(()=>{});
        const apiKey = env.OPENAI_API_KEY || await getOpenAIKey();

        if (apiKey) {
          // ── AI scoring ──────────────────────────────────────────────────
          const convoText = chronological.map(m => {
            const who = m.direction === "incoming" ? "LEAD" : "AGENT";
            return `${who}: ${m.content}`;
          }).join("\n");

          const scoringPrompt = `You are a lead scoring AI for Indian real estate and pharma franchise businesses.

Analyze this WhatsApp conversation and score the lead's buying intent.

CONVERSATION:
${convoText}

CURRENT STAGE: ${currentTag}

SCORING RULES:
- HOT (70–100): Clear intent — asks for price/call/visit, mentions budget, says "interested" or "let's proceed", specific product/location interest
- WARM (30–69): Shows interest but vague — asks questions, engages but non-committal, general curiosity
- COLD (0–29): Timepass/testing — "just checking", one-word replies, asks unrelated things, no real intent

NEGATIVE SIGNALS (lower score):
- "just checking", "later", "not now", "forwarded message replies"
- No follow-up questions after your reply
- Very short replies with no substance

POSITIVE SIGNALS (raise score):
- Mentions budget, investment amount, or timeframe
- Asks about specific products, areas, or pricing
- Requests a call, demo, or meeting
- Multiple engaged questions in sequence

IMPORTANT: Never downgrade if current stage is 'hot'. If current is 'warm', only upgrade to 'hot' — don't go to cold.

Return ONLY valid JSON, no explanation outside JSON:
{"score": <0-100 integer>, "status": "<cold|warm|hot>", "reason": "<1 sentence max 80 chars>"}`;

          try {
            const r = await fetch("https://api.openai.com/v1/chat/completions", {
              method: "POST",
              headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
              body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [{ role: "user", content: scoringPrompt }],
                max_tokens: 80,
                temperature: 0.2,
              })
            });
            const d = await r.json();
            const raw = d?.choices?.[0]?.message?.content?.trim() || "";
            // Strip markdown fences if model adds them
            const clean = raw.replace(/^\`\`\`json|^\`\`\`|\`\`\`$/g, "").trim();
            const parsed = JSON.parse(clean);
            if (typeof parsed.score === "number" && parsed.status && parsed.reason) {
              result = {
                score:  Math.min(Math.max(Math.round(parsed.score), 0), 100),
                status: parsed.status.toLowerCase(),
                reason: parsed.reason.slice(0, 100),
              };
              fromAI = true;
            }
          } catch(e) {
            console.warn("AI scoring parse error:", e.message, "— using keyword fallback");
          }
        }

        // Fall back to keywords if AI unavailable or parsing failed
        if (!result) result = keywordFallbackScore(msgs);

        // ── Apply guard: never downgrade hot; never skip warm→hot (must pass through warm) ──
        let newTag = result.status;
        if (currentTag === "hot") newTag = "hot"; // hot stays hot
        if (currentTag === "warm" && newTag === "cold") newTag = "warm"; // warm never goes back to cold
        if (currentTag === "open") newTag = newTag === "hot" ? "warm" : newTag; // open→warm max on first message

        // Snapshot of the AI's own decision (after the stage guards, before the keyword boost below)
        const aiTagAfterGuards = newTag, aiRawStatus = result.status, aiScoreBeforeBoost = result.score;

        // ── Hybrid boost: certain action phrases always push to hot ──
        const lastUserMsg = (chronological.filter(m=>m.direction==="incoming").pop()?.content||"").toLowerCase();
        const hotTriggers = [
          // Scheduling / visit
          "call me","video call","site visit","field visit","office visit","come to my",
          "meeting","appointment","fix karo","schedule karo","baat karte","milte hain",
          // Time slots — user giving a specific time means they're committing
          "am ","pm ","morning","evening","afternoon","subah","shaam","dopahar",
          "monday","tuesday","wednesday","thursday","friday","saturday","sunday",
          "aaj","kal","is week","next week","parso",
          // Confirmations in response to agent's scheduling question
          // Only count "yes/ok" as hot if conversation is long enough (handled by guard below)
          // Price / payment
          "price list","catalogue","rate card","package","quotation","how much",
          "kitna lagega","charges","cost","fees","investment kitna",
          "where to pay","payment","account number","upi","bank details","neft",
          // Strong intent
          "proceed","book now","confirm","finalize","ready","start karna",
          "send me details","send details","share details","send me the",
          "interested","lena hai","buy karna","purchase","onboard",
        ];
        // Short confirmations (yes/ok) only count as hot if conversation is long (4+ user msgs)
        const isConfirmHot = /^(yes|ok|okay|haan|ha|theek|done|sure|bilkul|perfect|accha)$/i.test(lastUserMsg.trim()) && chronological.filter(m=>m.direction==="incoming").length >= 4;
        if (hotTriggers.some(t=>lastUserMsg.includes(t)) || isConfirmHot) {
          newTag = "hot";
          result.score = Math.max(result.score, 75);
        }

        // ── Save everything ──────────────────────────────────────────────
        const finalScore = result.score;
        const aiScored   = apiKey ? 1 : 0;
        try {
          await env.DB.prepare(
            `UPDATE contacts SET lead_score=?1, tag=?2, ai_score_reason=?3, ai_scored=?4 WHERE phone=?5`
          ).bind(finalScore, newTag, result.reason, aiScored, phone).run();
        } catch(e) {
          // Auto-add missing columns
          try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN lead_score INTEGER DEFAULT 0`).run(); } catch{}
          try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN ai_score_reason TEXT DEFAULT ''`).run(); } catch{}
          try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN ai_scored INTEGER DEFAULT 0`).run(); } catch{}
          await env.DB.prepare(
            `UPDATE contacts SET lead_score=?1, tag=?2, ai_score_reason=?3, ai_scored=?4 WHERE phone=?5`
          ).bind(finalScore, newTag, result.reason, aiScored, phone).run();
        }
        console.log(`🧠 Lead scored ${phone}: ${currentTag}→${newTag} score=${finalScore} | ${result.reason} | AI=${!!apiKey}`);
        // Fire hot-lead team notification if lead just turned HOT
        if(newTag === "hot" && currentTag !== "hot") {
          try {
            const leadRow = await env.DB.prepare(`SELECT name FROM contacts WHERE phone=?1`).bind(phone).first();
            notifyHotLead(phone, leadRow?.name || phone, result.reason, finalScore);
          } catch {}
        }
        // ── Meta CAPI: QualifiedLead ─────────────────────────────────────
        // Only when GPT ITSELF rates the lead HOT (score >= 70) — never the keyword boost or the
        // keyword fallback. reportQualifiedLead() then adds the safety rules (>= 2 prospect messages,
        // lead created recently, once per contact ever). Runs in the background.
        if (fromAI && aiRawStatus === "hot" && aiTagAfterGuards === "hot" && aiScoreBeforeBoost >= CAPI_MIN_AI_SCORE) {
          ctx.waitUntil(reportQualifiedLead(env, phone));
        }
      } catch(e) {
        console.error("aiLeadScore error:", e.message);
      }
    }

    // ── Notify sales team when a lead goes HOT ──────────────────────────────
    async function notifyHotLead(phone, name, reason, score) {
      try {
        // Create table if missing
        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS team_alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            wa_phone TEXT NOT NULL,
            active INTEGER DEFAULT 1,
            rr_index INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `).run();

        // Get active team members
        const team = await env.DB.prepare(
          `SELECT * FROM team_alerts WHERE active=1 ORDER BY rr_index ASC, id ASC`
        ).all();
        if(!team.results || team.results.length === 0) return;

        // Round-robin: find who gets this lead
        // Get last_rr from settings
        let lastRR = 0;
        try {
          const rr = await env.DB.prepare(`SELECT value FROM ai_settings WHERE key='team_rr_index'`).first();
          lastRR = parseInt(rr?.value || "0");
        } catch {}
        const nextIdx = lastRR % team.results.length;
        const assignee = team.results[nextIdx];

        // Save next rr index
        await env.DB.prepare(`INSERT OR REPLACE INTO ai_settings (key,value) VALUES ('team_rr_index',?1)`)
          .bind(String(nextIdx + 1)).run();

        // Build the alert message
        const leadName = name && name !== "undefined" ? name : phone;
        const msg = `🔥 *HOT LEAD ALERT* — Handsoff.ai

👤 *Name:* ${leadName}
📱 *Phone:* ${phone}
🏆 *Score:* ${score}/100
💡 *Reason:* ${reason || "High intent detected"}

👉 *Assigned to:* ${assignee.name}

_Contact this lead immediately — they are ready to close!_

Open CRM: engine.tech172.workers.dev`;

        // Send WhatsApp message via Meta API
        const cleanPhone = assignee.wa_phone.replace(/[^0-9]/g, "");
        await fetch(`https://graph.facebook.com/v19.0/${env.PHONE_ID}/messages`, {
          method: "POST",
          headers: { Authorization: `Bearer ${env.ACCESS_TOKEN}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: cleanPhone,
            type: "text",
            text: { body: msg, preview_url: false }
          })
        });

        // Log the alert
        await env.DB.prepare(`
          CREATE TABLE IF NOT EXISTS hot_alert_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            lead_phone TEXT, lead_name TEXT, score INTEGER,
            assigned_to TEXT, assigned_wa TEXT,
            sent_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `).run();
        await env.DB.prepare(
          `INSERT INTO hot_alert_log (lead_phone,lead_name,score,assigned_to,assigned_wa) VALUES (?,?,?,?,?)`
        ).bind(phone, leadName, score, assignee.name, assignee.wa_phone).run();

        console.log(`🔥 HOT alert sent to ${assignee.name} (${assignee.wa_phone}) for lead ${phone}`);
      } catch(e) {
        console.error("notifyHotLead error:", e.message);
      }
    }

    // Update last_user_reply_at and reset follow_up_sent when user replies
    async function touchUserReply(phone) {
      try {
        await env.DB.prepare(`
          UPDATE contacts
          SET last_user_reply_at=CURRENT_TIMESTAMP, follow_up_sent=0
          WHERE phone=?1
        `).bind(phone).run();
      } catch(e) {
        // Columns not yet added — run the ALTER TABLE commands in D1 console
        console.warn("touchUserReply skipped (missing columns):", e.message);
      }
    }

    // autoTag is now an alias for aiLeadScore (AI-powered scoring + tagging in one step)
    async function autoTag(phone) {
      return aiLeadScore(phone);
    }


    // ══════════════════════════════════════════
    //  WHATSAPP MEDIA HELPERS
    // ══════════════════════════════════════════

    // Resolve WhatsApp media_id → temporary download URL
    // Note: WhatsApp media URLs expire after ~5 minutes,
    // and the media itself is auto-deleted after 30 days.
    async function getMediaUrl(mediaId) {
      try {
        const r = await fetch(`https://graph.facebook.com/v19.0/${mediaId}`, {
          headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}` }
        });
        const d = await r.json();
        return d?.url || null;
      } catch(e) {
        console.error("getMediaUrl error:", e.message);
        return null;
      }
    }

    // Send media file directly (multi-part upload to WhatsApp /media endpoint)
    // Returns Meta media_id which can then be used in messages
    async function uploadMediaToWA(fileBuf, mimeType, filename="file") {
      try {
        const fd = new FormData();
        fd.append("messaging_product", "whatsapp");
        fd.append("type", mimeType);
        fd.append("file", new Blob([fileBuf], {type: mimeType}), filename);
        const r = await fetch(`https://graph.facebook.com/v19.0/${env.PHONE_ID}/media`, {
          method:"POST",
          headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}` },
          body: fd
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d?.error?.message||"upload failed");
        return d.id; // media_id
      } catch(e) {
        console.error("uploadMediaToWA:", e.message);
        throw e;
      }
    }

    // Send image/video/document by media_id (just-uploaded files)
    async function sendMediaById(phone, mediaId, kind, caption="", filename="") {
      const payload = { messaging_product:"whatsapp", to:phone, type: kind };
      if (kind === "image")     payload.image    = { id:mediaId, caption };
      if (kind === "video")     payload.video    = { id:mediaId, caption };
      if (kind === "document")  payload.document = { id:mediaId, caption, filename: filename||"document" };
      const r = await fetch(`https://graph.facebook.com/v19.0/${env.PHONE_ID}/messages`, {
        method:"POST",
        headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}`, "Content-Type":"application/json" },
        body: JSON.stringify(payload)
      });
      const d = await r.json();
      if (!r.ok) { console.error("sendMediaById error:", JSON.stringify(d)); throw new Error(d?.error?.message||kind+" send failed"); }
      return d?.messages?.[0]?.id || null;
    }

    async function sendVideo(phone, videoUrl, caption="") {
      const r = await fetch(`https://graph.facebook.com/v19.0/${env.PHONE_ID}/messages`, {
        method:"POST",
        headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}`, "Content-Type":"application/json" },
        body: JSON.stringify({ messaging_product:"whatsapp", to:phone, type:"video", video:{link:videoUrl,caption} })
      });
      const d = await r.json();
      if (!r.ok) { console.error("sendVideo error:", JSON.stringify(d)); throw new Error(d?.error?.message||"Video send failed"); }
      return d?.messages?.[0]?.id || null;
    }

    // ══════════════════════════════════════════
    //  WHATSAPP SENDERS
    // ══════════════════════════════════════════

    async function sendText(phone, text) {
      if (!env.PHONE_ID || !env.ACCESS_TOKEN) throw new Error("PHONE_ID or ACCESS_TOKEN env var not set in Cloudflare Worker settings");
      if (!phone || phone === "undefined") throw new Error(`Invalid phone number: "${phone}"`);
      const r = await fetch(`https://graph.facebook.com/v19.0/${env.PHONE_ID}/messages`, {
        method:"POST",
        headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}`, "Content-Type":"application/json" },
        body: JSON.stringify({ messaging_product:"whatsapp", to:phone, type:"text", text:{body:text} })
      });
      const d = await r.json();
      if (!r.ok) { console.error("sendText error:", JSON.stringify(d)); throw new Error(d?.error?.message||"Text send failed"); }
      return d?.messages?.[0]?.id || null;  // return wamid
    }

    // Shows "typing…" on the customer's screen and marks their message as read.
    // WhatsApp clears it when we send a message, or after 25 seconds. Best-effort: never throws.
    // Uses a newer Graph version than the rest of this file: the typing_indicator field is newer than v19.
    async function sendTypingIndicator(incomingWamid) {
      if (!incomingWamid || String(env.TYPING_EFFECT || "").toLowerCase() === "off") return false;
      try {
        const r = await fetch(`https://graph.facebook.com/v25.0/${env.PHONE_ID}/messages`, {
          method:"POST",
          headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}`, "Content-Type":"application/json" },
          body: JSON.stringify({ messaging_product:"whatsapp", status:"read", message_id: incomingWamid, typing_indicator:{ type:"text" } })
        });
        if (!r.ok) { console.warn("typing indicator failed:", r.status, (await r.text()).slice(0,200)); return false; }
        return true;
      } catch(e) { console.warn("typing indicator error:", e.message); return false; }
    }

    async function sendImage(phone, imageUrl, caption="") {
      const r = await fetch(`https://graph.facebook.com/v19.0/${env.PHONE_ID}/messages`, {
        method:"POST",
        headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}`, "Content-Type":"application/json" },
        body: JSON.stringify({ messaging_product:"whatsapp", to:phone, type:"image", image:{link:imageUrl,caption} })
      });
      const d = await r.json();
      if (!r.ok) { console.error("sendImage error:", JSON.stringify(d)); throw new Error(d?.error?.message||"Image send failed"); }
    }

    async function sendDocument(phone, docUrl, filename, caption="") {
      if (!env.PHONE_ID || !env.ACCESS_TOKEN) throw new Error("PHONE_ID or ACCESS_TOKEN not set");
      if (!phone || phone === "undefined") throw new Error(`Invalid phone: "${phone}"`);
      // Decode URL-encoded characters in filename (%20 → space etc.)
      // WhatsApp rejects filenames containing raw %20 or other encoded chars
      const cleanFilename = decodeURIComponent(filename).replace(/[^\w\s.\-()]/g,"_").trim() || "document.pdf";
      const r = await fetch(`https://graph.facebook.com/v19.0/${env.PHONE_ID}/messages`, {
        method:"POST",
        headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}`, "Content-Type":"application/json" },
        body: JSON.stringify({
          messaging_product:"whatsapp", to:phone, type:"document",
          document:{ link:docUrl, filename:cleanFilename, caption }
        })
      });
      const d = await r.json();
      if (!r.ok) {
        console.error("sendDocument error:", JSON.stringify(d));
        throw new Error(d?.error?.error_user_msg || d?.error?.message || "Document send failed");
      }
      return d?.messages?.[0]?.id || null;
    }

    async function sendTemplate(phone, templateName, lang="en", components=null) {
      const template = { name: templateName, language: { code: lang } };
      if (components && components.length) template.components = components;
      const r = await fetch(`https://graph.facebook.com/v19.0/${env.PHONE_ID}/messages`, {
        method:"POST",
        headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}`, "Content-Type":"application/json" },
        body: JSON.stringify({ messaging_product:"whatsapp", to:phone, type:"template", template })
      });
      const d = await r.json();
      if (!r.ok) {
        console.error("sendTemplate error:", JSON.stringify(d));
        throw new Error(d?.error?.error_user_msg || d?.error?.message || "Template send failed");
      }
      return d?.messages?.[0]?.id || null;  // return wamid
    }


    // ══════════════════════════════════════════
    //  OPENAI — Sales AI
    // ══════════════════════════════════════════

    async function getOpenAIKey() {
      // Priority: env secret → D1 ai_settings table
      if (env.OPENAI_API_KEY) return env.OPENAI_API_KEY;
      try {
        const row = await env.DB.prepare(
          `SELECT value FROM ai_settings WHERE key='openai_key'`
        ).first();
        return row?.value || null;
      } catch(e) { return null; }
    }

    async function askAI(phone, userMessage) {
      const history = await loadHistory(phone);

      // Load AI instructions from ai_settings table (set via AI Agent page in dashboard)
      let systemPrompt = "";
      try {
        const customInst = await env.DB.prepare(
          `SELECT value FROM ai_settings WHERE key='instructions'`
        ).first();
        if (customInst?.value && customInst.value.trim().length > 20) {
          systemPrompt = customInst.value;
        }
      } catch(e) { /* table not created yet */ }

      // If no instructions saved, AI cannot reply — return null so caller can skip
      if (!systemPrompt) {
        console.warn("askAI: no instructions in ai_settings table - skipping AI reply");
        return null;
      }

      const messages = [
        { role:"system", content: systemPrompt },
        ...history,
        { role:"user", content: userMessage }
      ];

      const apiKey = await getOpenAIKey();
      if (!apiKey) {
        console.warn("askAI: no OpenAI key (set OPENAI_API_KEY env or save key in AI Agent page)");
        return null;
      }
      try {
        const r = await fetch("https://api.openai.com/v1/chat/completions", {
          method:"POST",
          headers:{ Authorization:`Bearer ${apiKey}`, "Content-Type":"application/json" },
          body: JSON.stringify({ model:"gpt-4o-mini", messages, max_tokens:200 })
        });
        const d = await r.json();
        return d?.choices?.[0]?.message?.content || "Sorry, issue aa gaya.";
      } catch(e) {
        console.error("OpenAI error:", e);
        return "AI temporarily unavailable.";
      }
    }


    // ══════════════════════════════════════════
    //  DASHBOARD API ROUTES
    // ══════════════════════════════════════════

    // POST /auth
    // GET /env-check — diagnose which env vars are set (values hidden, just presence)
    // Hit https://engine.pharmacon.workers.dev/env-check?key=YOUR_KEY in a browser to verify
    if (url.pathname === "/env-check") {
      const denied = checkAuth(); if (denied) return denied;
      const vars = ["PHONE_ID","ACCESS_TOKEN","WABA_ID","DASHBOARD_KEY","OPENAI_API_KEY","VERIFY_TOKEN","APP_ID","FOLLOWUP_TEMPLATE","ELEVENLABS_WEBHOOK_SECRET","CAPI_BACKEND_API_KEY","CAPI_DRY_RUN"];
      const status = {};
      for (const v of vars) {
        const val = env[v];
        if (!val)                    status[v] = "❌ MISSING";
        else if (v === "DASHBOARD_KEY" && String(val).length < 24) status[v] = "⚠️ set but WEAK (under 24 characters) — rotate it";
        else if (v.includes("TOKEN") || v.includes("KEY") || v.includes("SECRET")) status[v] = "✅ set";
        else                         status[v] = "✅ " + val;
      }
      return J({ env: status, worker: "Handsoff v8" });
    }

    if (url.pathname === "/auth" && request.method === "POST") {
      const b = await request.json().catch(()=>({}));
      return J({ valid: b.key === env.DASHBOARD_KEY });
    }

    // GET /templates
    // Success: an array of templates (unchanged). Failure: { error, hint, meta } so the dashboard can say WHY.
    if (url.pathname === "/templates" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      if (!env.WABA_ID || !env.ACCESS_TOKEN) return J({ error: "WABA_ID or ACCESS_TOKEN is not set on the worker", hint: "Set both in Cloudflare → Workers → Settings → Variables and secrets, then redeploy." }, 503);
      try {
        const all = [];
        let next = `https://graph.facebook.com/v19.0/${env.WABA_ID}/message_templates?fields=name,status,category,language,components&limit=100`;
        for (let page = 0; next && page < 5; page++) {          // follow Meta paging (up to 500 templates)
          const r = await fetch(next, { headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}` } });
          let d = null; try { d = await r.json(); } catch {}
          if (!r.ok || !d || d.error) {
            const info = describeMetaError(d?.error, r.status);
            console.warn(`templates: Meta error code=${info.code} subcode=${info.subcode} http=${r.status}`);
            return J({ error: info.message, hint: info.hint, meta: { code: info.code, subcode: info.subcode, http: r.status } }, 502);
          }
          all.push(...(d.data || []));
          const n = d.paging?.next;
          next = (typeof n === "string" && n.startsWith("https://graph.facebook.com/")) ? n : null;   // never follow a non-Meta URL
        }
        return J(all.map(t=>{
          const headerComp = t.components?.find(c=>c.type==="HEADER");
          return {
            name:     t.name,
            status:   t.status,
            category: t.category,
            language: t.language||"en",
            preview:  extractPreview(t.components),
            body:     (t.components?.find(c=>c.type==="BODY")?.text)||"",
            // headerFormat tells the dashboard whether this template needs
            // a header media URL supplied at send-time (IMAGE/VIDEO/DOCUMENT),
            // vs. a plain text header, vs. no header at all.
            headerFormat: headerComp?.format || null,
            header:   headerComp?.format==="TEXT" ? (headerComp?.text||"") : "",
            footer:   (t.components?.find(c=>c.type==="FOOTER")?.text)||"",
          };
        }));
      } catch(e) { return J({ error: "Templates fetch failed: "+e.message, hint: "The worker could not reach Meta. Try again in a moment." }, 500); }
    }

    // GET /diagnostics — READ-ONLY health check for "replies work but the Inbox / templates don't".
    // Reports which worker + database you are talking to, what is saved, and what Meta says about
    // PHONE_ID / WABA_ID / the token / where webhooks are delivered. Returns no secrets and no customer phone numbers.
    if (url.pathname === "/diagnostics" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      const findings = [];
      const out = {
        worker: { host: url.host },
        ids: { phone_id: String(env.PHONE_ID || ""), waba_id: String(env.WABA_ID || "") },
        env: { PHONE_ID: !!env.PHONE_ID, WABA_ID: !!env.WABA_ID, ACCESS_TOKEN: !!env.ACCESS_TOKEN, OPENAI_API_KEY: !!env.OPENAI_API_KEY, DASHBOARD_KEY: !!env.DASHBOARD_KEY, DB: !!env.DB, CAPI_DRY_RUN_active: capiDryRun(env) },
        d1: null, meta: {}, findings,
      };
      // ── D1 ──
      try {
        const c = await env.DB.prepare(`SELECT
            (SELECT COUNT(*) FROM contacts) AS contacts,
            (SELECT COUNT(*) FROM messages) AS messages,
            (SELECT COUNT(DISTINCT phone) FROM messages WHERE phone NOT IN (SELECT phone FROM contacts)) AS phones_without_contact,
            (SELECT MAX(timestamp) FROM messages WHERE direction='incoming') AS newest_incoming_utc,
            (SELECT MAX(timestamp) FROM messages) AS newest_message_utc,
            (SELECT COUNT(*) FROM messages WHERE direction='incoming' AND timestamp > datetime('now','-24 hours')) AS incoming_last_24h`).first();
        out.d1 = c;
        if (!c.contacts && !c.messages) findings.push("This worker's database is EMPTY (0 contacts, 0 messages). If your WhatsApp replies work, the webhook is probably reaching a different worker/database than this one — check that the dashboard's API address and the Meta webhook callback URL point at the same worker.");
        else if (!c.incoming_last_24h) findings.push("No incoming WhatsApp message has been saved by this worker in the last 24 hours. If customers are writing, Meta is not delivering them here (see 'webhook delivery' below).");
        if (c.phones_without_contact > 0) findings.push(`${c.phones_without_contact} phone number(s) have saved messages but no contact row, so they cannot show in the Inbox.`);
      } catch (e) { out.d1 = { error: String(e.message).slice(0, 160) }; findings.push("The database could not be read: " + String(e.message).slice(0, 160)); }
      // ── Meta ──
      const g = async (path) => {
        try {
          const r = await fetch(`https://graph.facebook.com/v19.0/${path}`, { headers: { Authorization: `Bearer ${env.ACCESS_TOKEN}` } });
          let d = null; try { d = await r.json(); } catch {}
          const bad = !r.ok || !d || d.error;
          return { ok: !bad, http: r.status, data: d, err: bad ? describeMetaError(d?.error, r.status) : null };
        } catch (e) { return { ok: false, http: 0, data: null, err: { code: null, subcode: null, message: "network error reaching Meta", hint: "Try again." } }; }
      };
      const hostOf = u => { try { return new URL(u).host; } catch { return null; } };
      if (env.PHONE_ID && env.ACCESS_TOKEN) {
        const p = await g(`${encodeURIComponent(env.PHONE_ID)}?fields=display_phone_number,verified_name,quality_rating,status`);
        out.meta.phone = p.ok ? { ok: true, display_phone_number: p.data.display_phone_number, verified_name: p.data.verified_name, status: p.data.status, quality_rating: p.data.quality_rating } : { ok: false, http: p.http, error: p.err.message, hint: p.err.hint };
        if (!p.ok) findings.push(`PHONE_ID / ACCESS_TOKEN problem: ${p.err.message}. ${p.err.hint}`);
        const w = await g(`${encodeURIComponent(env.PHONE_ID)}?fields=webhook_configuration`);
        if (w.ok && w.data?.webhook_configuration) {
          const wc = w.data.webhook_configuration;
          out.meta.phone_webhook = { application: hostOf(wc.application), whatsapp_business_account: hostOf(wc.whatsapp_business_account), phone_number: hostOf(wc.phone_number) };
          for (const [lvl, h] of Object.entries(out.meta.phone_webhook)) if (h && h !== url.host) findings.push(`webhook delivery: Meta has a ${lvl}-level callback pointing to ${h}, not to this worker (${url.host}). Customer messages for this number are going there instead.`);
        }
      }
      if (env.WABA_ID && env.ACCESS_TOKEN) {
        const wb = await g(`${encodeURIComponent(env.WABA_ID)}?fields=id,name`);
        out.meta.waba = wb.ok ? { ok: true, name: wb.data.name } : { ok: false, http: wb.http, error: wb.err.message, hint: wb.err.hint };
        if (!wb.ok) findings.push(`WABA_ID is not usable: ${wb.err.message}. ${wb.err.hint} Message templates, template sends, campaigns and billing all depend on it, while plain-text AI replies do not (they only need PHONE_ID + ACCESS_TOKEN) — this is exactly the "replies work but templates are missing" pattern.`);
        const ph = await g(`${encodeURIComponent(env.WABA_ID)}/phone_numbers?fields=id,display_phone_number&limit=100`);
        if (ph.ok) {
          const owns = (ph.data.data || []).some(x => String(x.id) === String(env.PHONE_ID));
          out.meta.waba_owns_phone = owns;
          if (!owns) findings.push("WABA_ID does not contain PHONE_ID: this WhatsApp Business Account does not own the phone number the worker sends from. Use the WABA that lists your number in WhatsApp Manager.");
        }
        const t = await g(`${encodeURIComponent(env.WABA_ID)}/message_templates?fields=name&limit=1`);
        out.meta.templates = t.ok ? { ok: true } : { ok: false, http: t.http, error: t.err.message, hint: t.err.hint };
        const sa = await g(`${encodeURIComponent(env.WABA_ID)}/subscribed_apps`);
        if (sa.ok) {
          out.meta.subscribed_apps = (sa.data.data || []).map(a => ({ id: a.whatsapp_business_api_data?.id || null, name: a.whatsapp_business_api_data?.name || null, callback_host: a.override_callback_uri ? hostOf(a.override_callback_uri) : null }));
          if (!out.meta.subscribed_apps.length) findings.push("webhook delivery: no app is subscribed to this WhatsApp Business Account, so Meta sends no incoming messages anywhere.");
          for (const a of out.meta.subscribed_apps) if (a.callback_host && a.callback_host !== url.host) findings.push(`webhook delivery: app "${a.name || a.id}" is subscribed with its own callback (${a.callback_host}), which overrides your app's webhook. Incoming messages go there, not to this worker (${url.host}).`);
        }
      }
      out.notes = ["Compare worker.host with the API address your dashboard uses (shown on its login screen) and with the Callback URL in Meta → your app → WhatsApp → Configuration. All three must be the same worker."];
      if (!findings.length) findings.push("No problem detected by the worker itself. If the Inbox is still empty, the dashboard is probably pointed at a different worker, or its saved login key is stale — log out and back in.");
      return J(out);
    }

    // GET /contacts
    if (url.pathname === "/contacts" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      try {
        // Try full query with new columns first
        // Efficient contacts query:
        // 1. last_msg join: 1 row per contact via correlated subquery (indexed on phone+timestamp)
        // 2. unread_count: aggregated in a single GROUP BY subquery, joined once — not N subqueries
        const { results } = await env.DB.prepare(`
          WITH last_msgs AS (
            SELECT phone,
                   MAX(id) AS last_id,
                   MAX(timestamp) AS last_time
            FROM messages
            GROUP BY phone
          ),
          unread_counts AS (
            SELECT m.phone,
                   COUNT(*) AS cnt
            FROM messages m
            JOIN contacts c ON c.phone = m.phone
            WHERE m.direction = 'incoming'
              AND (c.last_read_at IS NULL OR m.timestamp > c.last_read_at)
            GROUP BY m.phone
          )
          SELECT
            c.id, c.phone, c.name, c.tag,
            IFNULL(c.source,'whatsapp') AS source,
            IFNULL(c.status,'new') AS status,
            c.last_user_reply_at,
            IFNULL(c.follow_up_sent,0) AS follow_up_sent,
            c.last_read_at,
            IFNULL(c.lead_score,0) AS lead_score,
            IFNULL(c.ai_score_reason,'') AS ai_score_reason,
            IFNULL(c.ai_scored,0) AS ai_scored,
            c.created_at,
            msg.content AS last_message,
            lm.last_time,
            IFNULL(uc.cnt, 0) AS unread_count
          FROM contacts c
          LEFT JOIN last_msgs lm ON lm.phone = c.phone
          LEFT JOIN messages msg ON msg.id = lm.last_id
          LEFT JOIN unread_counts uc ON uc.phone = c.phone
          ORDER BY COALESCE(lm.last_time, c.created_at) DESC
          LIMIT 5000
        `).all();
        // Fix timestamps to proper ISO UTC format for frontend
        // Also clean media JSON content into human-readable preview
        const fixed = (results||[]).map(r=>{
          if(r.last_time){
            const raw = r.last_time;
            r.last_time = raw.includes("T") ? raw : raw.replace(" ","T")+"Z";
          }
          const lm = r.last_message || "";
          if (lm.startsWith("{") && lm.endsWith("}")) {
            try {
              const m = JSON.parse(lm);
              const cap = m.caption || "";
              const mime = (m.mime || "").toLowerCase();
              let label = "📎 Attachment";
              if (mime.startsWith("image/"))    label = "📷 Photo";
              else if (mime.startsWith("video/"))   label = "🎥 Video";
              else if (mime.startsWith("audio/"))   label = "🎤 Voice note";
              else if (mime.includes("pdf"))         label = "📄 PDF";
              else if (mime.includes("word") || mime.includes("document")) label = "📄 Document";
              r.last_message = cap ? (label + " · " + cap) : label;
            } catch(e) { /* leave as-is */ }
          }
          return r;
        });
        return J(fixed);
      } catch(e) {
        // Fallback: try to auto-add last_read_at if missing
        console.warn("Contacts full query failed, trying auto-fix:", e.message);
        try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN last_read_at DATETIME`).run(); } catch {}
        try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN lead_score INTEGER DEFAULT 0`).run(); } catch {}
        try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN ai_score_reason TEXT DEFAULT ''`).run(); } catch {}
        try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN ai_scored INTEGER DEFAULT 0`).run(); } catch {}
        try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN last_user_reply_at DATETIME`).run(); } catch {}
        try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN follow_up_sent INTEGER DEFAULT 0`).run(); } catch {}
        try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN source TEXT DEFAULT 'whatsapp'`).run(); } catch {}
        try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN status TEXT DEFAULT 'new'`).run(); } catch {}
        try {
          const { results } = await env.DB.prepare(`
            SELECT
              c.id, c.phone, c.name, c.tag, c.created_at,
              m.content AS last_message, m.timestamp AS last_time,
              0 AS unread_count
            FROM contacts c
            LEFT JOIN messages m ON m.id=(
              SELECT id FROM messages WHERE phone=c.phone ORDER BY timestamp DESC LIMIT 1
            )
            ORDER BY m.timestamp DESC
          `).all();
          return J(results);
        } catch(e2) {
          console.error("Contacts fallback also failed:", e2.message);
          return J([]);
        }
      }
    }

    // GET /messages?phone=xxx&since=ISO_TS (only new msgs) &limit=N
    if (url.pathname === "/messages" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      const phone = url.searchParams.get("phone");
      if (!phone) return E("phone param required");
      // ?since= for incremental polling — only fetch messages newer than this timestamp
      const since = url.searchParams.get("since") || "";
      const limit = Math.min(parseInt(url.searchParams.get("limit")||"80"), 80);

      let query, binding;
      if (since) {
        // Incremental: only rows newer than 'since' — tiny read
        const sinceClean = since.replace("T"," ").replace("Z","").slice(0,19);
        query = `SELECT role,type,content,direction,msg_id,status,timestamp
                 FROM messages WHERE phone=?1 AND timestamp > ?2
                 ORDER BY timestamp ASC LIMIT ?3`;
        binding = env.DB.prepare(query).bind(phone, sinceClean, limit);
      } else {
        // First load: last N messages only
        query = `SELECT role,type,content,direction,msg_id,status,timestamp
                 FROM (SELECT * FROM messages WHERE phone=?1 ORDER BY timestamp DESC LIMIT ?2)
                 ORDER BY timestamp ASC`;
        binding = env.DB.prepare(query).bind(phone, limit);
      }

      const { results } = await binding.all();
      return J(results.map(r=>{
        const raw = r.timestamp || "";
        const utcStr = raw.includes("T") ? raw : raw.replace(" ","T") + "Z";
        const dir = r.direction==="outgoing"?"out":"in";
        const status = r.status || (dir==="out"?"sent":"read");
        const out = { dir, text:r.content, type:r.type, msg_id:r.msg_id||null, status, ts:utcStr };
        // For media types, parse JSON content { url, media_id, mime, filename, caption }
        if (["image","video","document","audio"].includes(r.type) && r.content && r.content.startsWith("{")) {
          try {
            const m = JSON.parse(r.content);
            out.media = m;
            // text becomes the caption (or empty) for chat list previews
            out.text = m.caption || "";
          } catch(e) { /* not JSON, leave as-is */ }
        }
        return out;
      }));
    }

    // POST /send
    if (url.pathname === "/send" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body;
      try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const { phone, message, template, name, headerMediaUrl, headerFilename } = body;
      if (!phone) return E("phone required");

      await env.DB.prepare(
        `INSERT INTO contacts (phone,name,tag,source,status)
         VALUES(?1,?2,'open','crm','new')
         ON CONFLICT(phone) DO UPDATE SET
           name = CASE
             WHEN excluded.name != '' AND excluded.name != phone
               AND (contacts.name='Dashboard Lead' OR contacts.name=contacts.phone OR contacts.name='Unknown')
             THEN excluded.name ELSE contacts.name END`
      ).bind(phone, (!name||name==='undefined'||name===phone)?phone:name).run();

      try {
        if (template) {
          // Look up real language code + header format from Meta. A template
          // with an IMAGE/VIDEO/DOCUMENT header CANNOT be sent without
          // supplying that media on every single send — the template
          // definition only stores an example, not reusable media. Skipping
          // this is exactly what makes "Done — 0 sent, 1 failed" happen for
          // media-header templates.
          let lang = body.lang || "en";
          let headerFormat = null;
          try {
            const tr = await fetch(
              `https://graph.facebook.com/v19.0/${env.WABA_ID}/message_templates?name=${encodeURIComponent(template)}&fields=name,language,components&limit=5`,
              { headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}` } }
            );
            const td = await tr.json();
            const match = (td.data||[]).find(t=>t.name===template);
            if (match?.language) lang = match.language;
            headerFormat = match?.components?.find(c=>c.type==="HEADER")?.format || null;
          } catch(le) { console.warn("Lang/header lookup failed:", le.message); }

          let components = null;
          if (headerFormat && headerFormat !== "TEXT") {
            if (!headerMediaUrl) {
              return E(`This template has a ${headerFormat} header — provide a public ${headerFormat.toLowerCase()} URL to send it.`, 400);
            }
            const key = headerFormat.toLowerCase(); // image | video | document

            // ── Pre-flight check: verify Meta can actually fetch this URL ──
            // Meta accepts the API call even if the URL is broken, then
            // silently fails delivery. We catch it here before wasting a
            // paid template charge.
            try {
              const probe = await fetch(headerMediaUrl, { method: "HEAD" });
              if (!probe.ok) {
                return E(`Media URL returned HTTP ${probe.status}. Make sure the file is publicly accessible (no login required): ${headerMediaUrl.slice(0,80)}`, 400);
              }
              const ct = (probe.headers.get("content-type") || "").toLowerCase();
              // Strict MIME validation — Meta silently drops messages when
              // the URL serves the wrong content-type. octet-stream for PDFs
              // is the #1 cause of "sent but not received" on document templates.
              if (key === "image" && !ct.includes("image/")) {
                return E(`This URL serves "${ct}" but the template needs an IMAGE. Use a direct .jpg/.png link that serves content-type: image/jpeg or image/png.`, 400);
              }
              if (key === "video" && !ct.includes("video/")) {
                return E(`This URL serves "${ct}" but the template needs a VIDEO. Use a direct .mp4 link that serves content-type: video/mp4.`, 400);
              }
              if (key === "document") {
                if (ct.includes("octet-stream") || (!ct.includes("pdf") && !ct.includes("msword") && !ct.includes("document"))) {
                  return E(
                    `This URL serves "${ct || "unknown"}" but the template needs a PDF/document. ` +
                    `Your R2 file is likely missing the correct Content-Type. Fix it in 2 steps: ` +
                    `1) Go to R2 → your bucket → find the file → Edit metadata → set Content-Type to "application/pdf" ` +
                    `2) Or re-upload the PDF through the R2 dashboard (it auto-detects MIME type from the .pdf extension).`, 400);
                }
              }
            } catch(pe) {
              return E(`Cannot reach media URL: ${pe.message}. Make sure the link is publicly accessible.`, 400);
            }

            const mediaObj = key === "document"
              ? { link: headerMediaUrl, filename: headerFilename || "document.pdf" }
              : { link: headerMediaUrl };
            components = [{ type: "header", parameters: [{ type: key, [key]: mediaObj }] }];
          }

          const tplId = await sendTemplate(phone, template, lang, components);
          await saveMessage(phone, "assistant", "template", template, "outgoing", tplId, "sent");
        } else if (message) {
          const txtId = await sendText(phone, message);
          await saveMessage(phone, "assistant", "text", message, "outgoing", txtId, "sent");
        } else {
          return E("message or template required");
        }
        return J({ success: true });
      } catch(e) {
        console.error("Send failed:", e.message);
        return E(e.message||"Send failed", 500);
      }
    }

    // POST /send-media — send image/video/document via WhatsApp
    // Accepts multipart/form-data:  phone, type (image|video|document), caption, file
    if (url.pathname === "/send-media" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      try {
        const fd = await request.formData();
        const phone   = fd.get("phone")?.toString();
        const kind    = fd.get("type")?.toString();      // image | video | document
        const caption = fd.get("caption")?.toString() || "";
        const file    = fd.get("file");                   // File blob

        if (!phone)  return E("phone required");
        if (!file || !file.arrayBuffer) return E("file required");
        if (!["image","video","document"].includes(kind)) return E("invalid type");

        const buf      = await file.arrayBuffer();
        const filename = file.name || "file";
        const mime     = file.type || "application/octet-stream";

        // Step 1: upload to WhatsApp media
        const mediaId = await uploadMediaToWA(buf, mime, filename);

        // Step 2: send the message referencing the media_id
        const msgId = await sendMediaById(phone, mediaId, kind, caption, filename);

        // Step 3: save in our DB so dashboard chat shows it
        // We use Meta media_id as the URL stand-in — frontend will request it via /media-proxy when it needs to render
        const saveBody = JSON.stringify({
          url: "",
          media_id: mediaId,
          mime: mime,
          filename: filename,
          caption: caption,
        });
        await saveMessage(phone, "assistant", kind, saveBody, "outgoing", msgId, "sent");

        // Make sure contact exists
        await env.DB.prepare(
          `INSERT INTO contacts (phone,name,tag,source,status) VALUES(?1,?1,'open','crm','new') ON CONFLICT(phone) DO NOTHING`
        ).bind(phone).run();

        return J({ success: true, media_id: mediaId, msg_id: msgId });
      } catch(e) {
        console.error("send-media:", e.message);
        return E(e.message||"send-media failed", 500);
      }
    }

    // GET /media-proxy?id=MEDIA_ID — proxy WhatsApp media so frontend can render it
    // (WhatsApp media URLs require Bearer token, can't be used in <img src> directly)
    if (url.pathname === "/media-proxy" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      const mediaId = url.searchParams.get("id");
      if (!mediaId) return E("id param required");
      try {
        // 1) Resolve media_id → temporary download URL
        const lookup = await fetch(`https://graph.facebook.com/v19.0/${mediaId}`, {
          headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}` }
        });
        const ld = await lookup.json();
        if (!ld?.url) return E("Media not found (may have expired after 30 days)", 404);

        // 2) Fetch the actual media bytes (still needs Bearer)
        const r = await fetch(ld.url, { headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}` } });
        if (!r.ok) return E("Media fetch failed", 500);

        // 3) Stream back to client with proper headers
        const ct = r.headers.get("content-type") || ld.mime_type || "application/octet-stream";
        return new Response(r.body, {
          status:200,
          headers:{
            "Content-Type": ct,
            "Cache-Control": "public, max-age=3600",
            "Access-Control-Allow-Origin": "*",
          }
        });
      } catch(e) {
        console.error("media-proxy:", e.message);
        return E(e.message||"media proxy failed", 500);
      }
    }

    // PATCH /contacts/tag — manual tag from dashboard
    if (url.pathname === "/contacts/tag" && request.method === "PATCH") {
      const denied = checkAuth(); if (denied) return denied;
      const { phone, tag } = await request.json().catch(()=>({}));
      if (!["open","cold","warm","hot","acquired","disqualified"].includes(tag)) return E("Invalid tag");
      await env.DB.prepare(`UPDATE contacts SET tag=?1 WHERE phone=?2`).bind(tag, phone).run();
      return J({ success: true });
    }

    // DELETE /contacts/delete — permanently remove a contact and all their messages
    if (url.pathname === "/contacts/delete" && request.method === "DELETE") {
      const denied = checkAuth(); if (denied) return denied;
      let body;
      try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const { phone } = body;
      if (!phone) return E("phone required");
      try {
        await env.DB.prepare(`DELETE FROM messages WHERE phone=?1`).bind(phone).run();
        await env.DB.prepare(`DELETE FROM contacts WHERE phone=?1`).bind(phone).run();
        console.log(`🗑️ Deleted contact ${phone} and all messages`);
        return J({ success: true });
      } catch(e) {
        console.error("Delete contact error:", e.message);
        return E("Delete failed: "+e.message, 500);
      }
    }

    // PATCH /contacts/read — mark contact as read (clears unread count)
    if (url.pathname === "/contacts/read" && request.method === "PATCH") {
      const denied = checkAuth(); if (denied) return denied;
      const { phone } = await request.json().catch(()=>({}));
      if (!phone) return E("phone required");
      try {
        await env.DB.prepare(
          `UPDATE contacts SET last_read_at=CURRENT_TIMESTAMP WHERE phone=?1`
        ).bind(phone).run();
        return J({ success: true });
      } catch(e) {
        // Column missing — try to add it automatically then retry
        console.warn("last_read_at missing, attempting auto-add:", e.message);
        try {
          await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN last_read_at DATETIME`).run();
          await env.DB.prepare(`UPDATE contacts SET last_read_at=CURRENT_TIMESTAMP WHERE phone=?1`).bind(phone).run();
          return J({ success: true, note: "column auto-created" });
        } catch(e2) {
          console.error("Auto-add last_read_at failed:", e2.message);
          return J({ success: false, error: e2.message });
        }
      }
    }

    // GET /analytics?range=today|yesterday|7d|30d|month|custom&from=YYYY-MM-DD&to=YYYY-MM-DD
    if (url.pathname === "/analytics" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      try {
        // ── Date range resolution ──
        const range  = url.searchParams.get("range") || "all";
        const fromPRaw = url.searchParams.get("from") || "";
        const toPRaw   = url.searchParams.get("to")   || "";
        // Sanitize: only allow YYYY-MM-DD format to prevent SQL injection
        const dateRe = /^\d{4}-\d{2}-\d{2}$/;
        const fromP  = dateRe.test(fromPRaw) ? fromPRaw : "";
        const toP    = dateRe.test(toPRaw)   ? toPRaw   : "";

        // Build SQLite date filter string
        let dateFilter = "";
        let chartDays  = 14;
        switch(range) {
          case "today":
            dateFilter = `AND date(timestamp) = date('now')`;
            chartDays  = 1; break;
          case "yesterday":
            dateFilter = `AND date(timestamp) = date('now','-1 day')`;
            chartDays  = 2; break;
          case "7d":
            dateFilter = `AND timestamp >= date('now','-7 days')`;
            chartDays  = 7; break;
          case "30d":
            dateFilter = `AND timestamp >= date('now','-30 days')`;
            chartDays  = 30; break;
          case "month":
            dateFilter = `AND strftime('%Y-%m',timestamp) = strftime('%Y-%m','now')`;
            chartDays  = 31; break;
          case "lastmonth":
            dateFilter = `AND strftime('%Y-%m',timestamp) = strftime('%Y-%m','now','-1 month')`;
            chartDays  = 31; break;
          case "custom":
            if(fromP && toP && fromP <= toP) {
              dateFilter = `AND date(timestamp) >= '${fromP}' AND date(timestamp) <= '${toP}'`;
              chartDays  = Math.min(Math.ceil((new Date(toP)-new Date(fromP))/(86400000))+1, 90);
            }
            break;
          default: // "all"
            dateFilter = "";
            chartDays  = 30;
        }

        // Contact filter (for new contacts in range)
        const contactFilter = dateFilter.replace(/timestamp/g,'created_at');

        // ── Queries (all respect date filter) ──
        const totalContacts = await env.DB.prepare(`SELECT COUNT(*) AS n FROM contacts`).first();
        const byTag = await env.DB.prepare(`SELECT tag, COUNT(*) AS n FROM contacts GROUP BY tag`).all();

        const msgStats = await env.DB.prepare(`
          SELECT
            SUM(CASE WHEN direction='outgoing' THEN 1 ELSE 0 END) AS sent,
            SUM(CASE WHEN direction='incoming' THEN 1 ELSE 0 END) AS received
          FROM messages WHERE 1=1 ${dateFilter}
        `).first();

        const replied = await env.DB.prepare(`
          SELECT COUNT(DISTINCT phone) AS n FROM messages
          WHERE direction='incoming' ${dateFilter}
        `).first();

        const newInRange = await env.DB.prepare(`
          SELECT COUNT(*) AS n FROM contacts WHERE 1=1 ${contactFilter}
        `).first();

        // Fixed period counters (always absolute, not filtered)
        const today = await env.DB.prepare(`SELECT COUNT(*) AS n FROM contacts WHERE created_at >= date('now')`).first();
        const thisWeek = await env.DB.prepare(`SELECT COUNT(*) AS n FROM contacts WHERE created_at >= date('now','-7 days')`).first();
        const thisMonth = await env.DB.prepare(`SELECT COUNT(*) AS n FROM contacts WHERE created_at >= date('now','-30 days')`).first();

        // Daily chart — adapts to range
        const dailyMsgs = await env.DB.prepare(`
          SELECT
            date(timestamp) AS day,
            SUM(CASE WHEN direction='incoming' THEN 1 ELSE 0 END) AS incoming,
            SUM(CASE WHEN direction='outgoing' THEN 1 ELSE 0 END) AS outgoing
          FROM messages
          WHERE timestamp >= date('now','-${chartDays} days') ${dateFilter ? "AND 1=1" : ""}
          GROUP BY date(timestamp)
          ORDER BY day ASC
        `).all();

        const topLeads = await env.DB.prepare(`
          SELECT c.name, c.phone, c.tag, COUNT(m.id) AS msg_count
          FROM contacts c
          JOIN messages m ON m.phone=c.phone AND m.direction='incoming'
          WHERE 1=1 ${dateFilter}
          GROUP BY c.phone
          ORDER BY msg_count DESC
          LIMIT 5
        `).all();

        const tags = {};
        (byTag.results||[]).forEach(r=>{ tags[r.tag]=r.n; });

        const totalSent     = msgStats?.sent     || 0;
        const totalReceived = msgStats?.received  || 0;
        const openLeads     = tags["open"] || 0;
        const hotLeads      = tags["hot"]  || 0;
        const warmLeads     = tags["warm"] || 0;
        const coldLeads     = tags["cold"] || 0;
        const total         = totalContacts?.n || 0;
        const repliedCount  = replied?.n || 0;
        const replyRate     = totalSent > 0 ? Math.round((totalReceived/totalSent)*100) : 0;
        const convRate      = total > 0 ? Math.round((hotLeads/total)*100) : 0;

        return J({
          overview: {
            total_contacts:   total,
            total_sent:       totalSent,
            total_received:   totalReceived,
            replied_contacts: repliedCount,
            reply_rate:       replyRate,
            conversion_rate:  convRate,
            open_leads:       openLeads,
          hot_leads:        hotLeads,
            warm_leads:       warmLeads,
            cold_leads:       coldLeads,
            new_today:        today?.n     || 0,
            new_this_week:    thisWeek?.n  || 0,
            new_this_month:   thisMonth?.n || 0,
          },
          daily: dailyMsgs.results || [],
          top_leads: topLeads.results || [],
        });
      } catch(e) {
        console.error("Analytics error:", e.message);
        return E("Analytics failed: "+e.message, 500);
      }
    }

    // POST /templates — create or upload media for WhatsApp template

    // Step A: Upload media file and get a header_handle from Meta
    //
    // IMPORTANT: message_templates does NOT accept a normal messaging
    // media_id (the kind returned by POST /{PHONE_ID}/media). Template
    // headers require a handle from Meta's RESUMABLE UPLOAD API
    // (POST /{APP_ID}/uploads -> POST /{upload_session_id}). Using the
    // wrong kind of id is exactly what produces:
    //   "Check the handle provided for the uploaded media in the request."
    if (url.pathname === "/templates/upload-media" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      try {
        if (!env.APP_ID) {
          return E("APP_ID env var is not set. Template media headers require your Meta App ID (Resumable Upload API) — add APP_ID as a Worker secret/var and redeploy.", 500);
        }

        const formData  = await request.formData();
        const file       = formData.get("file");
        const mediaType  = formData.get("type") || "image"; // image | video | document
        if (!file) return E("No file provided");

        const mimeMap = { image: "image/jpeg", video: "video/mp4", document: "application/pdf" };
        const mime    = file.type || mimeMap[mediaType] || "application/octet-stream";
        const buf      = await file.arrayBuffer();
        const length   = buf.byteLength;
        if (!length) return E("Uploaded file is empty");

        // ── Step 1: start an upload session ──────────────────────────
        const sessionUrl = `https://graph.facebook.com/v19.0/${env.APP_ID}/uploads`
          + `?file_length=${length}&file_type=${encodeURIComponent(mime)}&access_token=${encodeURIComponent(env.ACCESS_TOKEN)}`;
        const sessionRes  = await fetch(sessionUrl, { method: "POST" });
        const sessionData = await sessionRes.json().catch(()=>({}));
        if (!sessionRes.ok || !sessionData?.id) {
          console.error("upload session error:", JSON.stringify(sessionData));
          return E(sessionData?.error?.message || "Failed to start Meta upload session (check APP_ID)", 400);
        }
        const uploadSessionId = sessionData.id; // looks like "upload:XYZ..."

        // ── Step 2: push the actual bytes to get a reusable handle ───
        const uploadRes = await fetch(
          `https://graph.facebook.com/v19.0/${uploadSessionId}`,
          {
            method: "POST",
            headers: {
              Authorization: `OAuth ${env.ACCESS_TOKEN}`,
              file_offset: "0",
              "Content-Type": "application/octet-stream",
            },
            body: buf,
          }
        );
        const uploadData = await uploadRes.json().catch(()=>({}));
        if (!uploadRes.ok || !uploadData?.h) {
          console.error("upload bytes error:", JSON.stringify(uploadData));
          return E(uploadData?.error?.message || "Failed to upload media bytes to Meta", 400);
        }

        // "h" is the file handle the template-creation call needs as header_handle.
        // We also return it as media_id for backwards compatibility with the dashboard.
        return J({ header_handle: uploadData.h, media_id: uploadData.h });
      } catch(e) { return E("Media upload error: " + e.message, 500); }
    }

    // Step B: Create the template with text or media header
    if (url.pathname === "/templates" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body;
      try { body = await request.json(); } catch { return E("Invalid JSON"); }

      const { name, category, language, headerType, header, mediaId, body: bodyText, footer, buttons } = body;
      if (!name)     return E("name required");
      if (!bodyText) return E("body text required");
      if (!category) return E("category required");

      // Build components array for Meta API
      const components = [];

      // Header component — text or media
      if (headerType === "text" && header) {
        components.push({ type: "HEADER", format: "TEXT", text: header });
      } else if (headerType === "image" && mediaId) {
        components.push({ type: "HEADER", format: "IMAGE", example: { header_handle: [mediaId] } });
      } else if (headerType === "video" && mediaId) {
        components.push({ type: "HEADER", format: "VIDEO", example: { header_handle: [mediaId] } });
      } else if (headerType === "document" && mediaId) {
        components.push({ type: "HEADER", format: "DOCUMENT", example: { header_handle: [mediaId] } });
      }

      components.push({ type: "BODY", text: bodyText });
      if (footer) components.push({ type: "FOOTER", text: footer });
      if (buttons && buttons.length > 0) {
        components.push({
          type: "BUTTONS",
          buttons: buttons.map(b => ({
            type: b.type || "QUICK_REPLY",
            text: b.text,
            ...(b.type === "URL"          ? { url: b.url }                       : {}),
            ...(b.type === "PHONE_NUMBER" ? { phone_number: b.phone }             : {}),
          }))
        });
      }

      try {
        const r = await fetch(
          `https://graph.facebook.com/v19.0/${env.WABA_ID}/message_templates`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${env.ACCESS_TOKEN}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              name:       name.toLowerCase().replace(/\s+/g,"_").replace(/[^a-z0-9_]/g,""),
              category:   category.toUpperCase(),
              language:   language || "en",
              components,
            }),
          }
        );
        const d = await r.json();
        if (!r.ok) return E(d?.error?.error_user_msg || d?.error?.message || "Meta rejected the template ("+JSON.stringify(d?.error)+")", 400);
        return J({ success: true, id: d.id, status: d.status, name: d.name });
      } catch(e) {
        return E("Template creation failed: " + e.message, 500);
      }
    }

    // GET/POST /ai-settings — save and load custom AI instructions
    if (url.pathname === "/ai-settings") {
      const denied = checkAuth(); if (denied) return denied;
      if (request.method === "POST") {
        try {
          const body = await request.json();
          const { instructions, media_triggers, openai_key } = body;
          // Store in D1 as key-value
          await env.DB.prepare(
            `INSERT OR REPLACE INTO ai_settings (key, value) VALUES ('instructions', ?1)`
          ).bind(instructions||"").run();
          await env.DB.prepare(
            `INSERT OR REPLACE INTO ai_settings (key, value) VALUES ('media_triggers', ?1)`
          ).bind(JSON.stringify(media_triggers||[])).run();
          // Only update key if provided (don't wipe it on instruction-only saves)
          if (typeof openai_key === "string" && openai_key.trim()) {
            await env.DB.prepare(
              `INSERT OR REPLACE INTO ai_settings (key, value) VALUES ('openai_key', ?1)`
            ).bind(openai_key.trim()).run();
          }
          return J({ success: true });
        } catch(e) {
          try {
            await env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_settings (key TEXT PRIMARY KEY, value TEXT)`).run();
            return J({ success: true, note: "Table created, retry save" });
          } catch(e2) { return J({ success: false, error: e2.message }); }
        }
      }
      if (request.method === "GET") {
        try {
          const inst = await env.DB.prepare(`SELECT value FROM ai_settings WHERE key='instructions'`).first();
          const media = await env.DB.prepare(`SELECT value FROM ai_settings WHERE key='media_triggers'`).first();
          const key = await env.DB.prepare(`SELECT value FROM ai_settings WHERE key='openai_key'`).first();
          // Mask the key — only return whether it's set + last 4 chars
          const rawKey = key?.value || "";
          const keyMasked = rawKey ? "sk-..." + rawKey.slice(-4) : "";
          return J({
            instructions: inst?.value || "",
            media_triggers: media?.value ? JSON.parse(media.value) : [],
            openai_key_set: !!rawKey,
            openai_key_masked: keyMasked
          });
        } catch(e) { return J({ instructions: "", media_triggers: [], openai_key_set: false }); }
      }
    }

    // GET/POST /qualifier-settings — save/load AI qualifier config
    if (url.pathname === "/qualifier-settings") {
      const denied = checkAuth(); if (denied) return denied;
      if (request.method === "POST") {
        try {
          if (!env.DB) return E("D1 database not bound. Go to Cloudflare → Workers & Pages → your worker → Settings → Bindings and add a D1 binding named 'DB', then redeploy.", 500);
          const body = await request.json().catch(()=>null);
          if (!body) return E("Invalid JSON body — check Content-Type header is application/json");
          await env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_settings (key TEXT PRIMARY KEY, value TEXT)`).run().catch(()=>{});
          await env.DB.prepare(`INSERT OR REPLACE INTO ai_settings (key,value) VALUES ('qualifier_prompt',?1)`).bind(body.prompt||"").run();
          await env.DB.prepare(`INSERT OR REPLACE INTO ai_settings (key,value) VALUES ('qualifier_industry',?1)`).bind(body.industry||"general").run();
          await env.DB.prepare(`INSERT OR REPLACE INTO ai_settings (key,value) VALUES ('qualifier_warm_threshold',?1)`).bind(String(body.warmThreshold||30)).run();
          await env.DB.prepare(`INSERT OR REPLACE INTO ai_settings (key,value) VALUES ('qualifier_hot_threshold',?1)`).bind(String(body.hotThreshold||70)).run();
          return J({ success: true });
        } catch(e) {
          console.error("qualifier-settings save error:", e.message);
          return E("Save failed: " + e.message + (e.message.includes("no such table") ? " — run D1_SETUP.sql in your D1 console first." : ""));
        }
      }
      if (request.method === "GET") {
        try {
          const rows = await env.DB.prepare(`SELECT key,value FROM ai_settings WHERE key LIKE 'qualifier_%'`).all();
          const m = {};
          for(const r of rows.results||[]) m[r.key]=r.value;
          return J({
            prompt:         m.qualifier_prompt         || "",
            industry:       m.qualifier_industry        || "general",
            warmThreshold:  parseInt(m.qualifier_warm_threshold||"30"),
            hotThreshold:   parseInt(m.qualifier_hot_threshold||"70"),
          });
        } catch(e) { return J({ prompt:"", industry:"general", warmThreshold:30, hotThreshold:70 }); }
      }
    }

    // POST /qualify-lead — manually trigger AI scoring for a contact
    if (url.pathname === "/qualify-lead" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const { phone } = body;
      if (!phone) return E("phone required");

      try {
        // Load conversation
        const { results: msgs } = await env.DB.prepare(
          `SELECT role,content,direction FROM messages WHERE phone=?1 ORDER BY timestamp ASC LIMIT 20`
        ).bind(phone).all();
        const userMsgs = msgs.filter(m=>m.direction==="incoming");
        if (!userMsgs.length) return J({ error:"No messages to qualify" });

        const convoText = msgs.map(m=>(m.direction==="incoming"?"LEAD":"AGENT")+": "+m.content).join("\n");

        // Ensure ai_settings table exists, then load qualifier settings + OpenAI key
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_settings (key TEXT PRIMARY KEY, value TEXT)`).run().catch(()=>{});
        const rows = await env.DB.prepare(`SELECT key,value FROM ai_settings WHERE key LIKE 'qualifier_%' OR key='openai_key'`).all().catch(()=>({results:[]}));
        const cfg = {};
        for(const r of rows.results||[]) cfg[r.key]=r.value;

        // Try saved key first, then env variable
        const apiKey = cfg.openai_key?.trim() || env.OPENAI_API_KEY || null;
        console.log(`🔑 qualify-lead: apiKey=${apiKey?"found":"NOT FOUND"}`);
        const warmT  = parseInt(cfg.qualifier_warm_threshold||"30");
        const hotT   = parseInt(cfg.qualifier_hot_threshold||"70");

        // Build scoring prompt — use custom or default
        const customPrompt = cfg.qualifier_prompt?.trim();
        const industry     = cfg.qualifier_industry || "general";

        const systemPrompt = customPrompt || `You are a lead scoring AI for Indian ${industry} businesses using WhatsApp sales.
Analyze the conversation and classify the lead's buying intent.

RULES:
- HOT: clear intent — budget discussed, visit/call agreed, time slot given, "yes" to proposals
- WARM: interest shown, asking questions, engaging but not ready to commit
- COLD: vague, one-word replies, "just checking", timepass, no real intent

SCORE: 0–100 where 0=dead cold, 100=ready to sign today
HOT threshold: ${hotT}+
WARM threshold: ${warmT}–${hotT-1}
COLD: below ${warmT}

NEGATIVE signals: "just checking", "later", "not now", single word replies with no context
POSITIVE signals: budget mentioned, location given, time slot agreed, confirms call/visit, asks price

Return ONLY valid JSON:
{"score": <integer 0-100>, "status": "<cold|warm|hot>", "reason": "<max 80 chars>"}`;

        let result = null;
        let fromAI = false; // true only when GPT produced the score
        if (apiKey) {
          try {
            const r = await fetch("https://api.openai.com/v1/chat/completions",{
              method:"POST",
              headers:{ Authorization:`Bearer ${apiKey}`,"Content-Type":"application/json"},
              body: JSON.stringify({
                model:"gpt-4o-mini",
                max_tokens:80,
                temperature:0.2,
                messages:[
                  {role:"system", content:systemPrompt},
                  {role:"user", content:"Conversation to score:\n"+convoText}
                ]
              })
            });
            const d = await r.json();
            const raw = (d?.choices?.[0]?.message?.content||"").trim().replace(/```json|```/g,"").trim();
            const p = JSON.parse(raw);
            if (typeof p.score==="number" && p.status && p.reason) {
              result = { score:Math.min(Math.max(Math.round(p.score),0),100), status:p.status.toLowerCase(), reason:p.reason.slice(0,100) };
              fromAI = true;
            }
          } catch(e) { console.warn("Qualify AI error:", e.message); }
        }

        // Fallback to keyword
        if (!result) {
          const allText = " "+userMsgs.map(r=>r.content.toLowerCase()).join(" ")+" ";
          const hasBudget = /\b[5-9]\d{3,}\b|\b[1-9]\d{4,}\b|\blakh\b/.test(allText);
          const hasTime   = /\b\d+\s*(am|pm)\b|\b(tomorrow|today|morning|evening|subah|shaam)\b/.test(allText);
          const hasYes    = /\b(yes|ok|okay|haan|confirmed|done|sure)\b/.test(allText) && userMsgs.length>=3;
          const sc = (hasBudget?30:0)+(hasTime?25:0)+(hasYes?20:0)+(Math.min(userMsgs.length,5)*3);
          const s  = Math.min(sc,100);
          result = { score:s, status:s>=hotT?"hot":s>=warmT?"warm":"cold", reason:"Keyword fallback (no AI key)" };
        }

        // Guard: never downgrade acquired/disqualified tag; never go below current if hot
        const cur = await env.DB.prepare(`SELECT tag FROM contacts WHERE phone=?1`).bind(phone).first();
        const curTag = cur?.tag||"cold";
        const tagLocked = curTag==="acquired"||curTag==="disqualified";
        const finalTag  = tagLocked ? curTag : (curTag==="hot" ? "hot" : result.status);

        // Always update score + reason; only update tag if not manually locked
        const updateSql = tagLocked
          ? `UPDATE contacts SET lead_score=?1, ai_score_reason=?2, ai_scored=?3 WHERE phone=?4`
          : `UPDATE contacts SET lead_score=?1, ai_score_reason=?2, ai_scored=?3, tag=?4 WHERE phone=?5`;
        const updateArgs = tagLocked
          ? [result.score, result.reason, apiKey?1:0, phone]
          : [result.score, result.reason, apiKey?1:0, finalTag, phone];

        try {
          await env.DB.prepare(updateSql).bind(...updateArgs).run();
        } catch(e) {
          try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN ai_score_reason TEXT DEFAULT ''`).run(); } catch{}
          try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN ai_scored INTEGER DEFAULT 0`).run(); } catch{}
          await env.DB.prepare(updateSql).bind(...updateArgs).run();
        }

        console.log(`🎯 Manual qualify ${phone}: ${curTag}→${finalTag} score=${result.score} locked=${tagLocked} | ${result.reason}`);
        // Meta CAPI: QualifiedLead — AI verdict HOT, tag not manually locked (same safety rules apply inside)
        if (fromAI && !tagLocked && result.status === "hot" && finalTag === "hot" && result.score >= Math.max(hotT, CAPI_MIN_AI_SCORE)) {
          ctx.waitUntil(reportQualifiedLead(env, phone));
        }
        return J({ success:true, ...result, status:finalTag, aiUsed:!!apiKey, tagLocked, note:tagLocked?"Score updated; tag kept ("+curTag+")":null });
      } catch(e) { return E("Qualify failed: "+e.message); }
    }

    // POST /ai-analytics — AI campaign analysis
    if (url.pathname === "/ai-analytics" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      try {
        const body   = await request.json();
        const prompt = body.prompt || "";
        if (!prompt) return J({ insight: null, error: "No prompt provided" });

        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_settings (key TEXT PRIMARY KEY, value TEXT)`).run().catch(()=>{});
        const apiKey = env.OPENAI_API_KEY || await getOpenAIKey();
        if (!apiKey) return J({ insight: null, error: "No OpenAI key" });

        const r = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            max_tokens: 400,
            temperature: 0.3,
            messages: [
              { role: "system", content: "You are a WhatsApp sales analytics expert for Indian businesses. Be direct, practical, and specific. Always return valid JSON." },
              { role: "user",   content: prompt }
            ]
          })
        });
        const d = await r.json();
        const insight = d?.choices?.[0]?.message?.content?.trim() || "";
        return J({ insight });
      } catch(e) { return E("Analytics failed: "+e.message); }
    }

    // POST /summary — generate AI summary of a conversation using OpenAI
    if (url.pathname === "/summary" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body;
      try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const { convo } = body;
      if (!convo) return E("convo required");
      try {
          const apiKey = await getOpenAIKey();
          if (!apiKey) return J({ summary: "", error: "No OpenAI key configured" });
        const r = await fetch("https://api.openai.com/v1/chat/completions",{
          method:"POST",
          headers:{ Authorization:`Bearer ${apiKey}`, "Content-Type":"application/json" },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            max_tokens: 300,
            temperature: 0.2,
            messages:[{
              role:"system",
              content:`You are a CRM analyst for an Indian sales team. Analyze this WhatsApp conversation and return structured JSON.

Return ONLY valid JSON, no explanation:
{
  "headline": "<1 sentence: who they are and what they want, max 15 words>",
  "intent": "<their core buying intent in plain English, 1-2 sentences>",
  "details": {
    "industry": "<industry or null>",
    "location": "<city/area or null>",
    "budget": "<budget amount or null>",
    "timeline": "<when they want to act or null>",
    "product": "<specific product/service they want or null>"
  },
  "next_action": "<what the sales agent should do next, 1 sentence>",
  "readiness": "<hot|warm|cold>"
}`
            },{
              role:"user",
              content:"Analyze:\n"+convo
            }]
          })
        });
        const d = await r.json();
        const raw = (d?.choices?.[0]?.message?.content||"").trim().replace(/\`\`\`json|\`\`\`/g,"").trim();
        try {
          const parsed = JSON.parse(raw);
          // Also keep legacy summary field for backward compat
          const summary = parsed.headline || "";
          return J({ summary, structured: parsed });
        } catch(e) {
          // Fallback: treat as plain text
          return J({ summary: raw.slice(0,200) });
        }
      } catch(e) {
        return E("Summary failed: "+e.message, 500);
      }
    }

    // GET /debug-send
    if (url.pathname === "/debug-send" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      const phone    = url.searchParams.get("phone");
      const template = url.searchParams.get("template")||"test_plain_text1";
      if (!phone) return E("?phone= required");
      const r = await fetch(`https://graph.facebook.com/v19.0/${env.PHONE_ID}/messages`, {
        method:"POST",
        headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}`, "Content-Type":"application/json" },
        body: JSON.stringify({ messaging_product:"whatsapp", to:phone, type:"template", template:{name:template,language:{code:"en"}} })
      });
      const d = await r.json();
      return J({ http_status:r.status, ok:r.ok, meta_response:d, phone_used:phone, template_used:template });
    }

    // POST /migrate — adds new columns to old schema safely (run once after deploying v6)
    if (url.pathname === "/migrate" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      const results = [];
      // First clean up "undefined" names from past bad sends
      try {
        await env.DB.prepare(
          `UPDATE contacts SET name = phone WHERE name = 'undefined' OR name = '' OR name IS NULL`
        ).run();
      } catch(e) { console.warn("Name cleanup:", e.message); }

      const migrations = [
        `ALTER TABLE contacts ADD COLUMN source TEXT DEFAULT 'whatsapp'`,
        `ALTER TABLE contacts ADD COLUMN status TEXT DEFAULT 'new'`,
        `ALTER TABLE contacts ADD COLUMN last_user_reply_at DATETIME`,
        `ALTER TABLE contacts ADD COLUMN follow_up_sent INTEGER DEFAULT 0`,
        `ALTER TABLE contacts ADD COLUMN last_read_at DATETIME`,
        `ALTER TABLE contacts ADD COLUMN lead_score INTEGER DEFAULT 0`,
        `ALTER TABLE messages ADD COLUMN msg_id TEXT`,
        `ALTER TABLE messages ADD COLUMN status TEXT DEFAULT 'sent'`,
      ];
      for (const sql of migrations) {
        try {
          await env.DB.prepare(sql).run();
          results.push({ sql, status: "✅ done" });
        } catch(e) {
          // "duplicate column" error means already exists — that's fine
          results.push({ sql, status: e.message.includes("duplicate") ? "⏭ already exists" : `❌ ${e.message}` });
        }
      }
      return J({ migrations: results });
    }

    // GET /followup-status — see who is pending follow-up (debug)
    if (url.pathname === "/followup-status" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      const { results } = await env.DB.prepare(`
        SELECT phone, name, tag, last_user_reply_at, follow_up_sent
        FROM contacts
        WHERE last_user_reply_at IS NOT NULL
        ORDER BY last_user_reply_at DESC
        LIMIT 50
      `).all();
      return J(results);
    }


    // GET /whatsapp-profile — fetch WA Business Profile
    if (url.pathname === "/whatsapp-profile" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      try {
        const fields = "about,address,description,email,profile_picture_url,websites,vertical";
        const r = await fetch(
          `https://graph.facebook.com/v19.0/${env.PHONE_ID}/whatsapp_business_profile?fields=${fields}`,
          { headers: { Authorization: `Bearer ${env.ACCESS_TOKEN}` } }
        );
        const d = await r.json();
        // Also fetch phone display info
        const r2 = await fetch(
          `https://graph.facebook.com/v19.0/${env.PHONE_ID}?fields=display_phone_number,verified_name,quality_rating,status`,
          { headers: { Authorization: `Bearer ${env.ACCESS_TOKEN}` } }
        );
        const phone = await r2.json();
        return J({ profile: d?.data?.[0] || {}, phone_info: phone });
      } catch(e) { return E("Profile fetch failed: "+e.message); }
    }

    // POST /whatsapp-profile — update WA Business Profile
    if (url.pathname === "/whatsapp-profile" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
      try {
        const r = await fetch(
          `https://graph.facebook.com/v19.0/${env.PHONE_ID}/whatsapp_business_profile`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${env.ACCESS_TOKEN}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              address:     body.address     || "",
              description: body.description || "",
              email:       body.email       || "",
              websites:    body.websites    || [],
              vertical:    body.vertical    || "OTHER",
              about:       body.about       || "",
            })
          }
        );
        const d = await r.json();
        if (!r.ok) return E(d?.error?.message || "Update failed", r.status);
        return J({ success: true });
      } catch(e) { return E("Profile update failed: "+e.message); }
    }

    // GET /billing — fetch Meta billing summary via Graph API
    if (url.pathname === "/billing" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      try {
        // Get WABA credit balance
        const r = await fetch(
          `https://graph.facebook.com/v19.0/${env.WABA_ID}?fields=id,name,currency,message_templates_count`,
          { headers: { Authorization: `Bearer ${env.ACCESS_TOKEN}` } }
        );
        const d = await r.json();
        // Conversation billing — get usage for current month
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0,10);
        const end   = now.toISOString().slice(0,10);
        let usage = {};
        try {
          const r2 = await fetch(
            `https://graph.facebook.com/v19.0/${env.WABA_ID}/conversation_analytics?start=${start}&end=${end}&granularity=MONTHLY&dimensions=["conversation_direction","conversation_type"]`,
            { headers: { Authorization: `Bearer ${env.ACCESS_TOKEN}` } }
          );
          usage = await r2.json();
        } catch {}
        return J({ waba: d, usage, billing_url: `https://business.facebook.com/latest/billing_hub/accounts` });
      } catch(e) { return E("Billing fetch failed: "+e.message); }
    }

    // GET/POST /crm-settings — manage CRM internal settings
    if (url.pathname === "/crm-settings" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      const rows = await env.DB.prepare("SELECT key, value FROM ai_settings WHERE key IN ('crmBusinessName','crmContact','crmNotes','followup_delay','auto_qualify')").all();
      const out = {};
      (rows.results||[]).forEach(r => out[r.key]=r.value);
      return J(out);
    }
    if (url.pathname === "/crm-settings" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
      for (const [key, value] of Object.entries(body)) {
        await env.DB.prepare("INSERT OR REPLACE INTO ai_settings (key,value) VALUES (?,?)").bind(key, String(value)).run();
      }
      return J({ success: true });
    }

    // GET/POST /auto-reminders — AI reminder settings
    if (url.pathname === "/auto-reminders") {
      const denied = checkAuth(); if (denied) return denied;
      // Init table if missing
      try {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS reminder_log (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          phone TEXT, name TEXT, tag TEXT,
          sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          message TEXT, status TEXT DEFAULT 'sent'
        )`).run();
      } catch {}
      if (request.method === "GET") {
        const keys = ['remind_enabled','cold_days','warm_days','hot_days',
                      'cold_template','warm_template','hot_template',
                      'cold_template_lang','warm_template_lang',
                      'cold_daily_cap','warm_daily_cap',
                      'cold_prompt','warm_prompt','hot_prompt'];
        const rows = await env.DB.prepare(
          `SELECT key,value FROM ai_settings WHERE key IN (${keys.map(()=>'?').join(',')})`
        ).bind(...keys).all();
        const out = {remind_enabled:'false',cold_days:'7',warm_days:'3',hot_days:'2',
          cold_template:'', warm_template:'', hot_template:'',
          cold_template_lang:'en', warm_template_lang:'en',
          cold_daily_cap:'50', warm_daily_cap:'100',
          cold_prompt:'', warm_prompt:'', hot_prompt:''};
        (rows.results||[]).forEach(r => out[r.key] = r.value);
        // Also return queue counts
        const cold_count = (await env.DB.prepare(
          `SELECT COUNT(*) as c FROM contacts WHERE tag='cold' AND (last_remind_at IS NULL OR last_remind_at < datetime('now','-'||(SELECT COALESCE(value,'7') FROM ai_settings WHERE key='cold_days')||' days'))`
        ).first())?.c || 0;
        const warm_count = (await env.DB.prepare(
          `SELECT COUNT(*) as c FROM contacts WHERE tag='warm' AND (last_remind_at IS NULL OR last_remind_at < datetime('now','-'||(SELECT COALESCE(value,'3') FROM ai_settings WHERE key='warm_days')||' days'))`
        ).first())?.c || 0;
        const hot_count = (await env.DB.prepare(
          `SELECT COUNT(*) as c FROM contacts WHERE tag='hot' AND (last_remind_at IS NULL OR last_remind_at < datetime('now','-'||(SELECT COALESCE(value,'2') FROM ai_settings WHERE key='hot_days')||' days'))`
        ).first())?.c || 0;
        // Recent log (expanded with channel/error_code columns if they exist)
        let log = [];
        try {
          const r = await env.DB.prepare(
            `SELECT * FROM reminder_log ORDER BY sent_at DESC LIMIT 30`
          ).all();
          log = r.results||[];
        } catch {}
        return J({...out, queue:{cold:cold_count,warm:warm_count,hot:hot_count}, log});
      }
      if (request.method === "POST") {
        let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
        for (const [k,v] of Object.entries(body)) {
          await env.DB.prepare(`INSERT OR REPLACE INTO ai_settings (key,value) VALUES (?,?)`).bind(k,String(v)).run();
        }
        return J({success:true});
      }
    }

    // POST /run-reminders — manually trigger AI reminders now
    if (url.pathname === "/run-reminders" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      const result = await runAiReminders(env, true); // dryRun=true for preview
      return J(result);
    }

    // POST /run-reminders-now — actually send (not dry run)
    if (url.pathname === "/run-reminders-now" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      // Quick sanity check — is it even enabled?
      const enabledRow = await env.DB.prepare(`SELECT value FROM ai_settings WHERE key='remind_enabled'`).first().catch(()=>null);
      if (!enabledRow || enabledRow.value !== 'true') {
        return J({success:false, message:"Auto reminders are disabled — flip the toggle first."});
      }
      if (!env.PHONE_ID || !env.ACCESS_TOKEN) {
        return E("Missing PHONE_ID or ACCESS_TOKEN env vars — check Cloudflare Worker settings.", 500);
      }
      // Use waitUntil so the actual sends continue running even after this
      // HTTP response is returned. Without this the Worker's 30s fetch timeout
      // kills the run mid-way (e.g. after ~23 of 100 warm sends at 2s/lead).
      ctx.waitUntil(
        runAiReminders(env, false).then(r => {
          console.log(`✅ run-reminders-now complete: ${r.sent.length} sent, ${r.failed.length} failed, ${r.skipped.length} skipped`);
        }).catch(e => {
          console.error("run-reminders-now background error:", e.message);
        })
      );
      return J({success:true, message:"Reminders started — refresh the log in ~30 seconds to see results."});
    }

    // GET /reminder-insights — rich analytics for the Reminders page
    // Returns: today/yesterday/7d/30d totals split by tag×channel×status,
    // top error codes, reply conversion rate, daily-cap progress, est cost.
    if (url.pathname === "/reminder-insights" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;

      // Make sure all expected columns exist (idempotent)
      try { await env.DB.prepare(`ALTER TABLE reminder_log ADD COLUMN channel TEXT DEFAULT 'text'`).run(); } catch {}
      try { await env.DB.prepare(`ALTER TABLE reminder_log ADD COLUMN error_code TEXT`).run(); } catch {}
      try { await env.DB.prepare(`ALTER TABLE reminder_log ADD COLUMN template_name TEXT`).run(); } catch {}

      // Settings for daily caps and pricing
      const getS = async (k, def) => {
        const r = await env.DB.prepare(`SELECT value FROM ai_settings WHERE key=?`).bind(k).first();
        return r?.value || def;
      };
      const coldCap   = parseInt(await getS('cold_daily_cap', '50'));
      const warmCap   = parseInt(await getS('warm_daily_cap', '100'));
      const tplCostInr= parseFloat(await getS('template_cost_inr', '0.80')); // editable estimate

      // ── Aggregate by tag × status for 4 time windows ──
      const windows = [
        { label: 'today',     since: "datetime('now','start of day')" },
        { label: 'yesterday', since: "datetime('now','-1 day','start of day')",
                              before: "datetime('now','start of day')" },
        { label: 'week',      since: "datetime('now','-7 days')" },
        { label: 'month',     since: "datetime('now','-30 days')" },
      ];
      const breakdown = {};
      for (const w of windows) {
        const where = w.before
          ? `sent_at >= ${w.since} AND sent_at < ${w.before}`
          : `sent_at >= ${w.since}`;
        const rows = await env.DB.prepare(
          `SELECT tag, status, COALESCE(channel,'text') AS channel, COUNT(*) AS c
           FROM reminder_log WHERE ${where} GROUP BY tag, status, channel`
        ).all();
        breakdown[w.label] = {
          cold: { sent:0, failed:0, skipped:0, by_channel: {text:0, template:0} },
          warm: { sent:0, failed:0, skipped:0, by_channel: {text:0, template:0} },
          totals: { sent:0, failed:0, skipped:0, templates:0, text:0, est_cost_inr: 0 },
        };
        for (const r of (rows.results||[])) {
          const t = breakdown[w.label][r.tag] || (breakdown[w.label][r.tag] = { sent:0, failed:0, skipped:0, by_channel: {text:0, template:0} });
          if (r.status === 'sent')    t.sent    += r.c;
          if (r.status === 'failed')  t.failed  += r.c;
          if (r.status === 'skipped') t.skipped += r.c;
          if (r.status === 'sent') {
            if (r.channel === 'template') t.by_channel.template += r.c;
            else                          t.by_channel.text     += r.c;
          }
          const T = breakdown[w.label].totals;
          if (r.status === 'sent')    T.sent    += r.c;
          if (r.status === 'failed')  T.failed  += r.c;
          if (r.status === 'skipped') T.skipped += r.c;
          if (r.status === 'sent' && r.channel === 'template') T.templates += r.c;
          if (r.status === 'sent' && r.channel !== 'template') T.text      += r.c;
        }
        breakdown[w.label].totals.est_cost_inr = +(breakdown[w.label].totals.templates * tplCostInr).toFixed(2);
      }

      // ── 14-day daily series for chart (tag-stacked) ──
      const daily = await env.DB.prepare(`
        SELECT date(sent_at) AS day, tag, status, COUNT(*) AS c
        FROM reminder_log
        WHERE sent_at >= datetime('now','-14 days')
        GROUP BY day, tag, status
        ORDER BY day ASC
      `).all();
      const dailyMap = {};
      for (const r of (daily.results||[])) {
        const k = r.day;
        if (!dailyMap[k]) dailyMap[k] = { day:k, cold_sent:0, warm_sent:0, failed:0 };
        if (r.status === 'sent') dailyMap[k][`${r.tag}_sent`] = (dailyMap[k][`${r.tag}_sent`] || 0) + r.c;
        if (r.status === 'failed') dailyMap[k].failed += r.c;
      }
      const chart = Object.values(dailyMap);

      // ── Top error codes (last 7 days) ──
      const errs = await env.DB.prepare(`
        SELECT COALESCE(error_code,'(unknown)') AS code, COUNT(*) AS c, MAX(message) AS sample
        FROM reminder_log
        WHERE status='failed' AND sent_at >= datetime('now','-7 days')
        GROUP BY code ORDER BY c DESC LIMIT 5
      `).all();

      // ── Reply conversion: of reminders sent in last 14 days, how many got a user reply afterwards? ──
      const replyConv = await env.DB.prepare(`
        SELECT rl.tag,
               COUNT(*) AS sent,
               SUM(CASE WHEN c.last_user_reply_at >= rl.sent_at THEN 1 ELSE 0 END) AS replied
        FROM reminder_log rl
        LEFT JOIN contacts c ON c.phone = rl.phone
        WHERE rl.status='sent' AND rl.sent_at >= datetime('now','-14 days')
        GROUP BY rl.tag
      `).all();
      const conversion = {};
      for (const r of (replyConv.results||[])) {
        conversion[r.tag] = {
          sent: r.sent,
          replied: r.replied || 0,
          rate: r.sent > 0 ? Math.round(((r.replied||0) / r.sent) * 100) : 0,
        };
      }

      return J({
        breakdown, chart,
        top_errors:  errs.results || [],
        conversion,
        caps: { cold: coldCap, warm: warmCap },
        template_cost_inr: tplCostInr,
        // Convenience: have any templates been configured?
        templates_configured: {
          cold: !!(await getS('cold_template','')),
          warm: !!(await getS('warm_template','')),
        }
      });
    }

    // GET /reminder-health — comprehensive system status check
    // Returns an ordered list of checks, each with status: ok | warn | error
    // The frontend displays this as a top-of-page indicator on the Reminders page
    if (url.pathname === "/reminder-health" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;

      const checks = [];
      const isMissing = v => !v || v === "undefined" || String(v).trim() === "";

      const getS = async (k, def="") => {
        try {
          const r = await env.DB.prepare(`SELECT value FROM ai_settings WHERE key=?`).bind(k).first();
          return r?.value || def;
        } catch { return def; }
      };

      // ─── 1. Worker env vars ───
      const envMissing = [];
      if (isMissing(env.PHONE_ID))     envMissing.push("PHONE_ID");
      if (isMissing(env.ACCESS_TOKEN)) envMissing.push("ACCESS_TOKEN");
      if (isMissing(env.WABA_ID))      envMissing.push("WABA_ID");
      checks.push(envMissing.length === 0
        ? { label: "WhatsApp credentials", status: "ok",
            detail: "PHONE_ID, ACCESS_TOKEN, WABA_ID all set." }
        : { label: "WhatsApp credentials", status: "error",
            detail: `Missing: ${envMissing.join(", ")}. Set them in Cloudflare → Workers → Settings → Variables and Secrets, then redeploy.` }
      );

      // ─── 2. D1 database ───
      try {
        await env.DB.prepare("SELECT 1 AS ok").first();
        checks.push({ label: "D1 database", status: "ok", detail: "Connected and queryable." });
      } catch(e) {
        checks.push({ label: "D1 database", status: "error",
                      detail: "Cannot query D1: " + e.message + ". Check DB binding in Cloudflare → Settings → Bindings." });
      }

      // ─── 3. OpenAI key (for personalized in-window messages) ───
      const openAiSetting = await getS("openai_key");
      const hasOpenAI = !isMissing(openAiSetting) || !isMissing(env.OPENAI_API_KEY);
      checks.push(hasOpenAI
        ? { label: "OpenAI API key", status: "ok",
            detail: "Found — AI will personalize in-window messages." }
        : { label: "OpenAI API key", status: "warn",
            detail: "Not set. In-window messages will use generic fallback text. Add OPENAI_API_KEY in Cloudflare or AI Agent page." }
      );

      // ─── 4. Reminders enabled toggle ───
      const enabled = (await getS("remind_enabled")) === "true";
      checks.push(enabled
        ? { label: "Auto-reminders toggle", status: "ok", detail: "Enabled — cron will pick up due leads." }
        : { label: "Auto-reminders toggle", status: "warn",
            detail: "Master toggle is OFF. Flip the green switch at the top of this page to enable hourly sends." }
      );

      // ─── 5. Re-engagement templates (cold + warm) ───
      // Verify the configured template name actually exists AND is APPROVED in Meta
      let approvedTpls = [];
      let templatesError = null;
      try {
        if (!isMissing(env.WABA_ID) && !isMissing(env.ACCESS_TOKEN)) {
          const r = await fetch(
            `https://graph.facebook.com/v19.0/${env.WABA_ID}/message_templates?fields=name,status,language,components&limit=200`,
            { headers: { Authorization: `Bearer ${env.ACCESS_TOKEN}` } }
          );
          const d = await r.json();
          if (Array.isArray(d.data)) {
            approvedTpls = d.data.filter(t => (t.status||"").toUpperCase() === "APPROVED");
          } else if (d.error) {
            templatesError = d.error.message || "Meta API error";
          }
        }
      } catch(e) { templatesError = e.message; }

      const checkTpl = async (tag) => {
        const name = await getS(`${tag}_template`);
        const lang = await getS(`${tag}_template_lang`, "en");
        const label = `${tag === "cold" ? "❄️" : "🌡️"} ${tag.charAt(0).toUpperCase()+tag.slice(1)} template`;

        if (templatesError) {
          return { label, status: "error",
                   detail: `Can't fetch templates from Meta: ${templatesError}` };
        }
        if (isMissing(name)) {
          return { label, status: "error",
                   detail: `No template selected. Out-of-window ${tag} reminders will be skipped. Pick one in the Re-engagement Templates section below.` };
        }
        const found = approvedTpls.find(t => t.name === name && (lang === "en" || t.language === lang || t.language.startsWith(lang)));
        const foundAnyLang = approvedTpls.find(t => t.name === name);
        if (!foundAnyLang) {
          return { label, status: "error",
                   detail: `Template "${name}" not found in your APPROVED templates. Either it was rejected by Meta or the name has changed. Pick a different template.` };
        }
        if (!found) {
          return { label, status: "warn",
                   detail: `Template "${name}" exists but not in language "${lang}". Available languages: ${approvedTpls.filter(t=>t.name===name).map(t=>t.language).join(", ")}.` };
        }
        // Check for header media requirement
        const hComp = foundAnyLang.components?.find(c => c.type === "HEADER");
        if (hComp?.format && hComp.format !== "TEXT") {
          const storedUrl = await getS(`${name}_header_url`, "");
          if (!storedUrl) {
            return { label, status: "error",
                     detail: `Template "${name}" has a ${hComp.format} header. You must save a public media URL in AI Settings with key "${name}_header_url". Without it every reminder send is skipped.` };
          }
        }
        // Check body variable count vs what the code sends
        const bodyComp = foundAnyLang.components?.find(c => c.type === "BODY");
        const bodyVars = bodyComp?.text?.match(/\{\{\d+\}\}/g);
        const bodyVarCount = bodyVars ? bodyVars.length : 0;
        return { label, status: "ok",
                 detail: `Using "${name}" in ${foundAnyLang.language}. Approved ✓ · ${bodyVarCount} body variable${bodyVarCount===1?"":"s"} · header: ${hComp?.format||"none"}.` };
      };

      checks.push(await checkTpl("cold"));
      checks.push(await checkTpl("warm"));

      // ─── 6. Daily caps sanity ───
      const coldCap = parseInt(await getS("cold_daily_cap", "50"));
      const warmCap = parseInt(await getS("warm_daily_cap", "100"));
      if (coldCap === 0 && warmCap === 0) {
        checks.push({ label: "Daily limits", status: "error",
                      detail: "Both cold and warm caps are 0 — nothing will ever send. Set them above 0." });
      } else if (coldCap > 500 || warmCap > 500) {
        checks.push({ label: "Daily limits", status: "warn",
                      detail: `High caps (cold=${coldCap}, warm=${warmCap}). At ~₹0.80/template, that could be ₹${((coldCap+warmCap)*0.8).toFixed(0)}/day in Meta charges.` });
      } else {
        checks.push({ label: "Daily limits", status: "ok",
                      detail: `Cold cap ${coldCap}/day · Warm cap ${warmCap}/day. Estimated max ~₹${((coldCap+warmCap)*0.8).toFixed(0)}/day.` });
      }

      // ─── 7. Queue: are there any leads actually due? ───
      const coldDue = (await env.DB.prepare(
        `SELECT COUNT(*) as c FROM contacts WHERE tag='cold' AND (last_remind_at IS NULL OR last_remind_at < datetime('now','-'||(SELECT COALESCE(value,'7') FROM ai_settings WHERE key='cold_days')||' days'))`
      ).first())?.c || 0;
      const warmDue = (await env.DB.prepare(
        `SELECT COUNT(*) as c FROM contacts WHERE tag='warm' AND (last_remind_at IS NULL OR last_remind_at < datetime('now','-'||(SELECT COALESCE(value,'3') FROM ai_settings WHERE key='warm_days')||' days'))`
      ).first())?.c || 0;
      const totalDue = coldDue + warmDue;
      if (totalDue === 0) {
        checks.push({ label: "Lead queue", status: "warn",
                      detail: "No leads currently due for a reminder. Either no cold/warm leads, or they've all been reminded recently." });
      } else {
        checks.push({ label: "Lead queue", status: "ok",
                      detail: `${coldDue} cold + ${warmDue} warm = ${totalDue} leads ready to send.` });
      }

      // ─── 8. Last cron / manual run timestamp ───
      let lastRun = null;
      try {
        const r = await env.DB.prepare(
          `SELECT MAX(sent_at) as ts FROM reminder_log`
        ).first();
        lastRun = r?.ts || null;
      } catch {}
      if (!lastRun) {
        checks.push({ label: "Last run", status: "warn",
                      detail: "Reminders have never run on this worker. Click 'Run Reminders Now' to do a manual test, or wait for the next cron tick." });
      } else {
        const lastRunMs = new Date(lastRun.replace(" ", "T") + "Z").getTime();
        const ageHrs   = isNaN(lastRunMs) ? null : (Date.now() - lastRunMs) / 3600000;
        if (ageHrs === null) {
          checks.push({ label: "Last run", status: "ok", detail: `Last activity: ${lastRun}` });
        } else if (ageHrs > 25) {
          checks.push({ label: "Last run", status: "warn",
                        detail: `Last reminder activity was ${ageHrs.toFixed(1)}h ago. Cron may not be configured — add 'crons = ["0 * * * *"]' to wrangler.toml and redeploy.` });
        } else {
          checks.push({ label: "Last run", status: "ok",
                        detail: `Last activity ${ageHrs.toFixed(1)}h ago. Cron is running normally.` });
        }
      }

      // ─── Roll-up status ───
      const errorCount = checks.filter(c => c.status === "error").length;
      const warnCount  = checks.filter(c => c.status === "warn").length;
      const overall    = errorCount > 0 ? "error"
                       : warnCount > 0  ? "warn"
                                        : "ok";
      const overallMsg = errorCount > 0
        ? `${errorCount} blocker${errorCount>1?"s":""} — reminders will not work until fixed.`
        : warnCount > 0
          ? `${warnCount} warning${warnCount>1?"s":""} — system runs but with limitations.`
          : "All systems operational. Auto-reminders are working as expected.";

      return J({ overall, message: overallMsg, checks });
    }

    // ── TEAM ALERTS CRUD ──────────────────────────────────────────────────
    // GET /team-alerts — list all team members
    if (url.pathname === "/team-alerts" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      try {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS team_alerts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL, wa_phone TEXT NOT NULL,
          active INTEGER DEFAULT 1, rr_index INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`).run();
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS hot_alert_log (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          lead_phone TEXT, lead_name TEXT, score INTEGER,
          assigned_to TEXT, assigned_wa TEXT,
          sent_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`).run();
        const members = await env.DB.prepare(`SELECT * FROM team_alerts ORDER BY id ASC`).all();
        // Get last 20 alerts
        const log = await env.DB.prepare(`SELECT * FROM hot_alert_log ORDER BY sent_at DESC LIMIT 20`).all();
        // Get RR index
        let rr = 0;
        try { const r = await env.DB.prepare(`SELECT value FROM ai_settings WHERE key='team_rr_index'`).first(); rr=parseInt(r?.value||"0"); } catch {}
        return J({ members: members.results||[], log: log.results||[], rr_index: rr });
      } catch(e) { return E("team-alerts error: "+e.message); }
    }

    // POST /team-alerts — add a team member
    if (url.pathname === "/team-alerts" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const { name, wa_phone } = body;
      if (!name || !wa_phone) return E("name and wa_phone required");
      try {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS team_alerts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL, wa_phone TEXT NOT NULL,
          active INTEGER DEFAULT 1, rr_index INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`).run();
        await env.DB.prepare(`INSERT INTO team_alerts (name, wa_phone) VALUES (?,?)`).bind(name, wa_phone.replace(/[^0-9+]/g,"")||wa_phone).run();
        return J({ success: true });
      } catch(e) { return E("add team member error: "+e.message); }
    }

    // PATCH /team-alerts — toggle active/inactive
    if (url.pathname === "/team-alerts" && request.method === "PATCH") {
      const denied = checkAuth(); if (denied) return denied;
      let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const { id, active } = body;
      try {
        await env.DB.prepare(`UPDATE team_alerts SET active=?1 WHERE id=?2`).bind(active?1:0, id).run();
        return J({ success: true });
      } catch(e) { return E("toggle error: "+e.message); }
    }

    // DELETE /team-alerts?id= — remove a team member
    if (url.pathname === "/team-alerts" && request.method === "DELETE") {
      const denied = checkAuth(); if (denied) return denied;
      const id = url.searchParams.get("id");
      if (!id) return E("id required");
      try {
        await env.DB.prepare(`DELETE FROM team_alerts WHERE id=?1`).bind(parseInt(id)).run();
        return J({ success: true });
      } catch(e) { return E("delete error: "+e.message); }
    }

    // POST /team-alerts/test — send test alert to a specific member
    if (url.pathname === "/team-alerts/test" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const { wa_phone, name } = body;
      if (!wa_phone) return E("wa_phone required");
      try {
        const cleanPhone = wa_phone.replace(/[^0-9]/g, "");
        if (cleanPhone.length < 10) return E("Invalid phone number — include country code (e.g. 917340879571)");

        const msg = "✅ *Handsoff.ai — HOT Lead Alert Active!*\n\nHi " + (name||"Team") + "! 👋\n\nYou are now in the round-robin sales team. When a lead goes 🔥 HOT, you will get an instant alert here with their name, phone, score and reason.\n\n_This is a test message from Handsoff.ai CRM._";

        const r = await fetch(`https://graph.facebook.com/v19.0/${env.PHONE_ID}/messages`, {
          method: "POST",
          headers: { Authorization: `Bearer ${env.ACCESS_TOKEN}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: cleanPhone,
            type: "text",
            text: { body: msg, preview_url: false }
          })
        });
        const d = await r.json();
        // Surface the exact Meta error code + message for diagnosis
        if (!r.ok || d.error) {
          const errCode = d?.error?.code || "";
          const errMsg  = d?.error?.message || "Meta API error";
          const errUser = d?.error?.error_user_msg || "";
          // 131026 = 24hr window expired (recipient hasn't messaged business)
          // 131047 = Re-engagement message not allowed
          if (errCode === 131026 || errCode === 131047) {
            return E("24HR_WINDOW: The recipient (+"+cleanPhone+") must first send a WhatsApp message to your business number to open the conversation window. Ask them to send any message to your business WhatsApp first, then test again.", 400);
          }
          return E("Meta API Error "+errCode+": "+errMsg+(errUser?" — "+errUser:""), 400);
        }
        const msgId = d?.messages?.[0]?.id || "sent";
        return J({ success: true, message_id: msgId });
      } catch(e) { return E("test alert error: "+e.message, 500); }
    }

    // GET /team-alerts/analytics — per-member and per-day breakdown
    if (url.pathname === "/team-alerts/analytics" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      try {
        // Per member totals
        const byMember = await env.DB.prepare(`
          SELECT assigned_to, COUNT(*) as total,
            SUM(CASE WHEN date(sent_at)=date('now') THEN 1 ELSE 0 END) as today,
            SUM(CASE WHEN date(sent_at)>=date('now','-6 days') THEN 1 ELSE 0 END) as week,
            AVG(score) as avg_score
          FROM hot_alert_log
          GROUP BY assigned_to
          ORDER BY total DESC
        `).all();

        // Per day totals (last 14 days)
        const byDay = await env.DB.prepare(`
          SELECT date(sent_at) as day,
            COUNT(*) as total,
            assigned_to
          FROM hot_alert_log
          WHERE sent_at >= datetime('now','-13 days')
          GROUP BY date(sent_at), assigned_to
          ORDER BY day DESC
        `).all();

        // Overall totals
        const totals = await env.DB.prepare(`
          SELECT COUNT(*) as all_time,
            SUM(CASE WHEN date(sent_at)=date('now') THEN 1 ELSE 0 END) as today,
            SUM(CASE WHEN date(sent_at)>=date('now','-6 days') THEN 1 ELSE 0 END) as week,
            SUM(CASE WHEN date(sent_at)>=date('now','-29 days') THEN 1 ELSE 0 END) as month
          FROM hot_alert_log
        `).first();

        return J({
          byMember: byMember.results||[],
          byDay: byDay.results||[],
          totals: totals||{all_time:0,today:0,week:0,month:0}
        });
      } catch(e) { return J({ byMember:[], byDay:[], totals:{all_time:0,today:0,week:0,month:0} }); }
    }

    // GET /call-log?phone= — get call history for a contact
    if (url.pathname === "/call-log" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      const phone = url.searchParams.get("phone");
      if (!phone) return E("phone required");
      try {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS call_log (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          phone TEXT NOT NULL,
          started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          ended_at DATETIME,
          duration_sec INTEGER DEFAULT 0,
          remark TEXT,
          created_by TEXT DEFAULT 'agent'
        )`).run();
        const rows = await env.DB.prepare(
          `SELECT * FROM call_log WHERE phone=? ORDER BY started_at DESC LIMIT 20`
        ).bind(phone).all();
        return J({ calls: rows.results || [] });
      } catch(e) { return E("call log error: "+e.message); }
    }

    // POST /call-log — save a call with remark
    if (url.pathname === "/call-log" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const { phone, started_at, ended_at, duration_sec, remark } = body;
      if (!phone) return E("phone required");
      try {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS call_log (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          phone TEXT NOT NULL,
          started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          ended_at DATETIME,
          duration_sec INTEGER DEFAULT 0,
          remark TEXT,
          created_by TEXT DEFAULT 'agent'
        )`).run();
        await env.DB.prepare(
          `INSERT INTO call_log (phone, started_at, ended_at, duration_sec, remark) VALUES (?,?,?,?,?)`
        ).bind(phone, started_at||new Date().toISOString(), ended_at||new Date().toISOString(), duration_sec||0, remark||"").run();
        // Also save remark as a message in the chat for history visibility
        if (remark) {
          const note = `📞 Call ended (${duration_sec||0}s) — ${remark}`;
          await env.DB.prepare(
            `INSERT INTO messages (phone, role, type, content, direction) VALUES (?,?,?,?,?)`
          ).bind(phone, "assistant", "call_note", note, "outgoing").run();
        }
        return J({ success: true });
      } catch(e) { return E("call log save error: "+e.message); }
    }

    // ══════════════════════════════════════════════════════════
    //  META CONVERSIONS API (via the separate TECH172 CAPI worker)
    //  QualifiedLead is sent automatically from the AI qualification code (see reportQualifiedLead).
    //  Purchase has NO automatic trigger: this project has no payment/order system yet, so
    //  /capi/purchase is the integration point for a real payment confirmation. The manually
    //  assigned "acquired" tag NEVER creates a Purchase.
    // ══════════════════════════════════════════════════════════

    // Auth for the routes that can create conversions: header only (a key in a URL ends up in logs and
    // history), constant-time compare, and refused outright while DASHBOARD_KEY is weak.
    function capiAuth() {
      const k  = request.headers.get("X-Access-Key") || "";
      const dk = String(env.DASHBOARD_KEY || "");
      if (!k || !safeEqual(k, dk)) return E("Unauthorized", 401);
      if (dk.length < CAPI_MIN_DASHBOARD_KEY_LEN) return E(`DASHBOARD_KEY is too weak (needs ${CAPI_MIN_DASHBOARD_KEY_LEN}+ characters). Rotate it before using the /capi routes.`, 403);
      return null;
    }

    // GET /capi/status — setup check + delivery counters. Never returns the secret or any phone number.
    if (url.pathname === "/capi/status" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      const out = { enabled: capiEnabled(env), dryRun: capiDryRun(env), endpoint: CAPI_ENDPOINT,
                    dashboardKeyStrong: String(env.DASHBOARD_KEY || "").length >= CAPI_MIN_DASHBOARD_KEY_LEN };
      if (!out.enabled) return J(out);   // nothing configured → touch nothing, not even the database
      // First 8 hex chars of SHA-256(secret): compare with the same fingerprint of BACKEND_API_KEY to prove both match.
      out.keyFingerprint = await secretFingerprint(env.CAPI_BACKEND_API_KEY);
      try {
        await ensureCapiSchema(env);
        out.counts = (await env.DB.prepare(`SELECT event_name, status, COUNT(*) AS n FROM capi_events GROUP BY event_name, status`).all()).results || [];
        out.recent = (await env.DB.prepare(`SELECT id, event_name, status, attempts, http_status, error, created_at, sent_at FROM capi_events ORDER BY id DESC LIMIT 10`).all()).results || [];
      } catch (e) { out.error = "status error: " + e.message; }
      return J(out);
    }

    // POST /capi/test { event_name, phone, ref?, custom_data? } — send ONE test event end-to-end.
    // Works even while CAPI_DRY_RUN is on (dry-run governs only the automatic events). Refuses unless the CAPI worker itself
    // reports test_mode:true, the phone is not an existing contact — so it can never create a production conversion.
    // { preview:true } returns the payload without sending anything.
    if (url.pathname === "/capi/test" && request.method === "POST") {
      const denied = capiAuth(); if (denied) return denied;
      if (!capiEnabled(env)) return E("CAPI_BACKEND_API_KEY is not configured", 503);
      let b; try { b = await request.json(); } catch { return E("Invalid JSON"); }
      const eventName = b?.event_name;
      if (!["QualifiedLead", "Purchase"].includes(eventName)) return E("event_name must be QualifiedLead or Purchase");
      const digits = String(b?.phone || "").replace(/[^0-9]/g, "");
      if (digits.length < 8 || digits.length > 15) return E("phone required (use a number you control, with country code)");
      const payload = { event_name: eventName, user_data: { phone: "+" + digits } };
      if (b?.ref !== undefined && b?.ref !== null && b?.ref !== "") {
        const ref = String(b.ref).toUpperCase();
        if (!CAPI_REF_STRICT.test(ref)) return E("ref must match T172-XXXXXX (6 characters from A-Z and 2-9)");
        payload.ref = ref;
      }
      if (eventName === "Purchase") payload.custom_data = { value: Number(b?.custom_data?.value) || 1, currency: String(b?.custom_data?.currency || "INR").toUpperCase().slice(0, 3), order_id: String(b?.custom_data?.order_id || "TEST-" + Date.now()).slice(0, 64) };
      // Preview only: returns the payload that WOULD be sent. Nothing is sent and no health check is made.
      if (b?.preview === true) return J({ ok: true, preview: true, wouldSend: payload });

      // CAPI_DRY_RUN deliberately does NOT apply to this route. It governs only the AUTOMATIC events (QualifiedLead,
      // Purchase, cron retries), which stay in dry-run. This explicit, operator-triggered test has its own gates:

      // Gate 1 — never a real customer: refuse any phone number that exists in the contact list.
      try {
        const known = await env.DB.prepare(`SELECT 1 AS x FROM contacts WHERE phone=?1`).bind(digits).first();
        if (known) return J({ error: "Refused: this phone number belongs to an existing contact. Use a number that is not a lead, so a test can never touch a real customer." }, 409);
      } catch (e) { return E("Could not check the contact list, so no test event was sent", 500); }

      // Gate 2 — fail-closed: the CAPI worker itself must report test_mode === true right now (not "true", not missing, not an error page).
      const testModeNow = async () => { try { const h = await fetch(CAPI_HEALTH_URL); if (!h.ok) return false; return (await h.json())?.test_mode === true; } catch { return false; } };
      if (!(await testModeNow())) return J({ error: "Refused: the CAPI worker is not confirmed to be in test_mode, so no test event was sent. Turn on test_mode (with a Test Event Code) on the CAPI worker first." }, 409);

      // Exactly ONE event is sent per call. Nothing is written to the database (no idempotency row, no contact or message change).
      try {
        const r = await fetch(CAPI_EVENT_URL, { method: "POST", headers: { Authorization: `Bearer ${env.CAPI_BACKEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        let d = null; try { d = await r.json(); } catch {}
        console.log(`CAPI test ${eventName}: http ${r.status}`);
        const out = { ok: r.ok, httpStatus: r.status, capiResponse: d, testModeConfirmedBefore: true };
        if (r.status === 401 || r.status === 403) out.hint = "The CAPI worker rejected the key: CAPI_BACKEND_API_KEY here must equal BACKEND_API_KEY on the CAPI worker.";
        // Gate 3 — re-confirm after sending. If test_mode was switched off mid-test, say so loudly instead of reporting success.
        out.testModeConfirmedAfter = await testModeNow();
        if (!out.testModeConfirmedAfter) { out.ok = false; out.warning = "test_mode could not be re-confirmed after sending. Open Events Manager → Test events AND the dataset Overview and check the event did not arrive as a production event."; }
        return J(out);
      } catch (e) { return E("CAPI worker unreachable", 502); }
    }

    // POST /capi/purchase { phone, order_id, value, currency, payment_confirmed:true }
    // Call ONLY after a payment is really confirmed. Idempotent per order_id.
    if (url.pathname === "/capi/purchase" && request.method === "POST") {
      const denied = capiAuth(); if (denied) return denied;
      if (!capiEnabled(env)) return E("CAPI_BACKEND_API_KEY is not configured", 503);
      let b; try { b = await request.json(); } catch { return E("Invalid JSON"); }
      if (b?.payment_confirmed !== true) return E("payment_confirmed:true is required — only send after payment is actually confirmed");
      const orderId  = String(b?.order_id || "").trim();
      const value    = typeof b?.value === "number" ? b.value : NaN;       // a real number, not a string
      const currency = String(b?.currency || "").trim().toUpperCase();
      const digits   = String(b?.phone || "").replace(/[^0-9]/g, "");
      if (!/^[A-Za-z0-9._-]{1,64}$/.test(orderId)) return E("order_id required (letters, digits, . _ - only, max 64)");
      if (!Number.isFinite(value) || value <= 0 || value > 1e9) return E("value must be a number greater than 0 (and at most 1,000,000,000)");
      if (!/^[A-Z]{3}$/.test(currency))            return E("currency must be a 3-letter code, e.g. INR");
      if (digits.length < 8 || digits.length > 15) return E("valid phone required");
      try {
        await ensureCapiSchema(env);
        const c = await env.DB.prepare(`SELECT capi_ref FROM contacts WHERE phone=?1`).bind(digits).first();
        if (!c) return E("No contact with this phone — a purchase can only be reported for an existing lead", 404);
        const res = await sendCapiEvent(env, { eventName: "Purchase", dedupeKey: "purchase:" + orderId, phone: digits, ref: c.capi_ref || null, customData: { value, currency, order_id: orderId } });
        return J({ ok: true, status: res.status });
      } catch (e) { console.warn("capi purchase error:", e.message); return E("capi purchase error", 500); }
    }

    // ══════════════════════════════════════════════════════════
    //  AI VOICE CALLS (ElevenLabs agent on WhatsApp Calling)
    //  Completely separate from messaging: own tables (ai_calls,
    //  ai_call_turns, ai_call_followups), own routes (/calls/*).
    //  ElevenLabs sends a "post-call transcription" webhook when a
    //  call ends → we verify it, save it, summarise it with GPT,
    //  score the lead and create a follow-up task.
    // ══════════════════════════════════════════════════════════

    // POST /calls/webhook — called by ElevenLabs (NOT the dashboard).
    // Protected by HMAC signature (ELEVENLABS_WEBHOOK_SECRET), not X-Access-Key.
    if (url.pathname === "/calls/webhook" && request.method === "POST") {
      const secret = env.ELEVENLABS_WEBHOOK_SECRET;
      if (!secret) return E("ELEVENLABS_WEBHOOK_SECRET is not set on the worker", 503);
      const rawBody = await request.text();
      const okSig = await verifyElevenLabsSignature(secret, request.headers.get("ElevenLabs-Signature") || request.headers.get("elevenlabs-signature"), rawBody);
      if (!okSig) return E("Invalid signature", 401);

      let payload; try { payload = JSON.parse(rawBody); } catch { return E("Invalid JSON"); }
      // Only post-call transcripts are useful; acknowledge everything else so ElevenLabs doesn't retry.
      if (payload?.type && payload.type !== "post_call_transcription") return J({ ok: true, ignored: payload.type });

      try {
        await ensureAiCallTables(env);
        const parsed = extractCallData(payload);
        if (!parsed.conversationId) return E("conversation_id missing in payload");

        const dup = await env.DB.prepare(`SELECT id FROM ai_calls WHERE conversation_id=?1`).bind(parsed.conversationId).first();
        if (dup) return J({ ok: true, duplicate: true, id: dup.id });

        const ins = await env.DB.prepare(
          `INSERT INTO ai_calls (conversation_id, agent_id, phone, direction, status, started_at, duration_sec, el_summary, raw_payload)
           VALUES (?1,?2,?3,?4,'received',?5,?6,?7,?8)`
        ).bind(parsed.conversationId, parsed.agentId, parsed.phone, parsed.direction, parsed.startedAt, parsed.durationSec,
               parsed.elSummary, rawBody.slice(0, 20000)).run();
        const callId = ins.meta?.last_row_id;

        // Do the slow work (GPT, notifications) after replying, so ElevenLabs gets a fast 200.
        ctx.waitUntil((async () => {
          const out = await processAiCall(env, callId, parsed);
          if (out?.becameHot) { try { await notifyHotLead(out.phone, out.name, out.reason, out.score); } catch {} }
        })());
        return J({ ok: true, id: callId });
      } catch (e) {
        console.error("calls/webhook error:", e.message);
        return E("webhook error: " + e.message, 500);
      }
    }

    // GET /calls/status — quick setup check for the dashboard / you
    if (url.pathname === "/calls/status" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      let total = 0, failed = 0;
      try {
        await ensureAiCallTables(env);
        total  = (await env.DB.prepare(`SELECT COUNT(*) n FROM ai_calls`).first())?.n || 0;
        failed = (await env.DB.prepare(`SELECT COUNT(*) n FROM ai_calls WHERE status='failed'`).first())?.n || 0;
      } catch {}
      return J({
        webhookUrlPath: "/calls/webhook",
        webhookSecretSet: !!env.ELEVENLABS_WEBHOOK_SECRET,
        openaiKeySet: !!env.OPENAI_API_KEY,
        totalCalls: total, failedCalls: failed,
      });
    }

    // GET /calls?phone=&limit= — AI calls (all, or for one contact) + pending follow-ups
    if (url.pathname === "/calls" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      const phone = url.searchParams.get("phone");
      const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "20", 10) || 20, 1), 100);
      try {
        await ensureAiCallTables(env);
        const cols = `id, conversation_id, phone, direction, status, started_at, duration_sec, summary, intent,
                      caller_name, budget, timeline, lead_score, lead_tag, score_reason, next_action,
                      callback_requested, callback_time, error, created_at`;
        const rows = phone
          ? await env.DB.prepare(`SELECT ${cols} FROM ai_calls WHERE phone=?1 ORDER BY COALESCE(started_at, created_at) DESC LIMIT ?2`).bind(phone, limit).all()
          : await env.DB.prepare(`SELECT ${cols} FROM ai_calls ORDER BY COALESCE(started_at, created_at) DESC LIMIT ?1`).bind(limit).all();
        const fu = phone
          ? await env.DB.prepare(`SELECT * FROM ai_call_followups WHERE phone=?1 AND status='pending' ORDER BY due_at ASC`).bind(phone).all()
          : await env.DB.prepare(`SELECT * FROM ai_call_followups WHERE status='pending' ORDER BY due_at ASC LIMIT 100`).all();
        return J({ calls: rows.results || [], followups: fu.results || [] });
      } catch (e) { return E("calls error: " + e.message); }
    }

    // GET /calls/transcript?id= — full transcript of one call
    if (url.pathname === "/calls/transcript" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      const id = parseInt(url.searchParams.get("id") || "", 10);
      if (!id) return E("id required");
      try {
        await ensureAiCallTables(env);
        const rows = await env.DB.prepare(`SELECT seq, role, text, secs FROM ai_call_turns WHERE call_id=?1 ORDER BY seq ASC`).bind(id).all();
        return J({ turns: rows.results || [] });
      } catch (e) { return E("transcript error: " + e.message); }
    }

    // POST /calls/followup { id, status:"done"|"pending" } — tick off a follow-up task
    if (url.pathname === "/calls/followup" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const id = parseInt(body?.id, 10);
      const status = body?.status === "pending" ? "pending" : "done";
      if (!id) return E("id required");
      try {
        await ensureAiCallTables(env);
        await env.DB.prepare(`UPDATE ai_call_followups SET status=?1, done_at=?2 WHERE id=?3`)
          .bind(status, status === "done" ? new Date().toISOString() : null, id).run();
        return J({ success: true });
      } catch (e) { return E("followup error: " + e.message); }
    }

    // POST /calls/reanalyse { id } — re-run GPT + scoring on a stored call (e.g. after a failure)
    if (url.pathname === "/calls/reanalyse" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const id = parseInt(body?.id, 10);
      if (!id) return E("id required");
      try {
        await ensureAiCallTables(env);
        const row = await env.DB.prepare(`SELECT raw_payload FROM ai_calls WHERE id=?1`).bind(id).first();
        if (!row?.raw_payload) return E("call not found", 404);
        let payload; try { payload = JSON.parse(row.raw_payload); } catch { return E("stored payload is truncated or invalid — cannot re-analyse"); }
        await env.DB.prepare(`DELETE FROM ai_call_turns WHERE call_id=?1`).bind(id).run();
        const out = await processAiCall(env, id, extractCallData(payload));
        if (out?.becameHot) { try { await notifyHotLead(out.phone, out.name, out.reason, out.score); } catch {} }
        return J({ success: true, result: out });
      } catch (e) { return E("reanalyse error: " + e.message); }
    }


    // ══════════════════════════════════════════
    //  WEBHOOK
    // ══════════════════════════════════════════

    // GET / — verify (Meta verification calls always include hub.mode;
    // dashboard API GET calls never do — so gate on that instead of
    // matching every GET request, which was swallowing /notes,
    // /quick-replies and /scheduled-campaigns below and rejecting them
    // with a 403 that has no CORS headers — browsers report that to JS
    // as a generic "Failed to fetch" with zero useful detail.)
    if (request.method === "GET" && url.searchParams.has("hub.mode")) {
      const mode      = url.searchParams.get("hub.mode");
      const token     = url.searchParams.get("hub.verify_token");
      const challenge = url.searchParams.get("hub.challenge");
      if (mode==="subscribe" && token===env.VERIFY_TOKEN) return new Response(challenge,{status:200});
      return new Response("Verification failed",{status:403, headers: cors});
    }

    // ══════════════════════════════════════════════════════════
    //  BULK CONTACT OPERATIONS
    // ══════════════════════════════════════════════════════════
    if (url.pathname === "/contacts/bulk" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const { action, phones } = body; // action: "delete" | "tag" | "archive"
      if (!action || !phones?.length) return E("action and phones required");
      try {
        if (action === "delete") {
          for (const phone of phones) {
            await env.DB.prepare(`DELETE FROM contacts WHERE phone=?`).bind(phone).run();
            await env.DB.prepare(`DELETE FROM messages WHERE phone=?`).bind(phone).run();
          }
          return J({ success: true, affected: phones.length });
        }
        if (action === "tag") {
          const { tag } = body;
          if (!tag) return E("tag required");
          for (const phone of phones) {
            await env.DB.prepare(`UPDATE contacts SET tag=? WHERE phone=?`).bind(tag, phone).run();
          }
          return J({ success: true, affected: phones.length });
        }
        return E("Unknown action");
      } catch(e) { return E("Bulk operation failed: "+e.message); }
    }

    // ══════════════════════════════════════════════════════════
    //  LEAD NOTES
    // ══════════════════════════════════════════════════════════
    if (url.pathname === "/notes" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      const phone = url.searchParams.get("phone");
      if (!phone) return E("phone required");
      try {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS lead_notes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          phone TEXT NOT NULL, note TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`).run();
        const rows = await env.DB.prepare(`SELECT * FROM lead_notes WHERE phone=? ORDER BY created_at DESC`).bind(phone).all();
        return J({ notes: rows.results || [] });
      } catch(e) { return E("notes error: "+e.message); }
    }
    if (url.pathname === "/notes" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const { phone, note, id } = body;
      if (!phone || !note?.trim()) return E("phone and note required");
      try {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS lead_notes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          phone TEXT NOT NULL, note TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`).run();
        if (id) {
          await env.DB.prepare(`UPDATE lead_notes SET note=?, updated_at=CURRENT_TIMESTAMP WHERE id=? AND phone=?`).bind(note.trim(), id, phone).run();
        } else {
          await env.DB.prepare(`INSERT INTO lead_notes (phone, note) VALUES (?,?)`).bind(phone, note.trim()).run();
        }
        return J({ success: true });
      } catch(e) { return E("save note error: "+e.message); }
    }
    if (url.pathname === "/notes" && request.method === "DELETE") {
      const denied = checkAuth(); if (denied) return denied;
      const id = url.searchParams.get("id");
      if (!id) return E("id required");
      try {
        await env.DB.prepare(`DELETE FROM lead_notes WHERE id=?`).bind(parseInt(id)).run();
        return J({ success: true });
      } catch(e) { return E("delete note error: "+e.message); }
    }
    // GET /notes/search?q=... — find contacts whose notes mention q,
    // used by the chat-list search box so you can find a lead by
    // something you wrote in their notes, not just name/phone.
    if (url.pathname === "/notes/search" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      const q = (url.searchParams.get("q")||"").trim();
      if (!q || q.length < 2) return J({ matches: [] });
      try {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS lead_notes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          phone TEXT NOT NULL, note TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`).run();
        const rows = await env.DB.prepare(
          `SELECT phone, note FROM lead_notes WHERE note LIKE ?1 ORDER BY updated_at DESC LIMIT 200`
        ).bind(`%${q}%`).all();
        // Collapse to one matching snippet per phone (most recent match)
        const byPhone = {};
        for (const r of (rows.results||[])) if (!byPhone[r.phone]) byPhone[r.phone] = r.note;
        return J({ matches: Object.entries(byPhone).map(([phone,note])=>({phone,note})) });
      } catch(e) { return E("notes search error: "+e.message); }
    }

    // ══════════════════════════════════════════════════════════
    //  QUICK REPLIES
    // ══════════════════════════════════════════════════════════
    if (url.pathname === "/quick-replies" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      try {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS quick_replies (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          shortcut TEXT NOT NULL UNIQUE,
          title TEXT NOT NULL, message TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`).run();
        const rows = await env.DB.prepare(`SELECT * FROM quick_replies ORDER BY shortcut ASC`).all();
        return J({ replies: rows.results || [] });
      } catch(e) { return E("quick replies error: "+e.message); }
    }
    if (url.pathname === "/quick-replies" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const { shortcut, title, message, id } = body;
      if (!shortcut || !title || !message) return E("shortcut, title, message required");
      try {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS quick_replies (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          shortcut TEXT NOT NULL UNIQUE, title TEXT NOT NULL, message TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`).run();
        if (id) {
          await env.DB.prepare(`UPDATE quick_replies SET shortcut=?,title=?,message=? WHERE id=?`).bind(shortcut,title,message,id).run();
        } else {
          await env.DB.prepare(`INSERT INTO quick_replies (shortcut,title,message) VALUES (?,?,?)`).bind(shortcut,title,message).run();
        }
        return J({ success: true });
      } catch(e) { return E("save quick reply error: "+e.message); }
    }
    if (url.pathname === "/quick-replies" && request.method === "DELETE") {
      const denied = checkAuth(); if (denied) return denied;
      const id = url.searchParams.get("id");
      if (!id) return E("id required");
      try {
        await env.DB.prepare(`DELETE FROM quick_replies WHERE id=?`).bind(parseInt(id)).run();
        return J({ success: true });
      } catch(e) { return E("delete quick reply error: "+e.message); }
    }

    // ══════════════════════════════════════════════════════════
    //  SCHEDULED CAMPAIGNS
    // ══════════════════════════════════════════════════════════
    if (url.pathname === "/scheduled-campaigns" && request.method === "GET") {
      const denied = checkAuth(); if (denied) return denied;
      try {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS scheduled_campaigns (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT, template_name TEXT NOT NULL, contacts TEXT NOT NULL,
          scheduled_at DATETIME NOT NULL, status TEXT DEFAULT 'pending',
          sent INTEGER DEFAULT 0, failed INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`).run();
        const rows = await env.DB.prepare(`SELECT * FROM scheduled_campaigns ORDER BY scheduled_at DESC LIMIT 30`).all();
        return J({ campaigns: rows.results || [] });
      } catch(e) { return E("scheduled campaigns error: "+e.message); }
    }
    if (url.pathname === "/scheduled-campaigns" && request.method === "POST") {
      const denied = checkAuth(); if (denied) return denied;
      let body; try { body = await request.json(); } catch { return E("Invalid JSON"); }
      const { name, template_name, contacts, scheduled_at } = body;
      if (!template_name || !contacts || !scheduled_at) return E("template_name, contacts, scheduled_at required");
      try {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS scheduled_campaigns (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT, template_name TEXT NOT NULL, contacts TEXT NOT NULL,
          scheduled_at DATETIME NOT NULL, status TEXT DEFAULT 'pending',
          sent INTEGER DEFAULT 0, failed INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`).run();
        await env.DB.prepare(`INSERT INTO scheduled_campaigns (name,template_name,contacts,scheduled_at) VALUES (?,?,?,?)`)
          .bind(name||template_name, template_name, JSON.stringify(contacts), scheduled_at).run();
        return J({ success: true });
      } catch(e) { return E("schedule campaign error: "+e.message); }
    }
    if (url.pathname === "/scheduled-campaigns" && request.method === "DELETE") {
      const denied = checkAuth(); if (denied) return denied;
      const id = url.searchParams.get("id");
      try {
        await env.DB.prepare(`DELETE FROM scheduled_campaigns WHERE id=? AND status='pending'`).bind(parseInt(id)).run();
        return J({ success: true });
      } catch(e) { return E("cancel error: "+e.message); }
    }

    // POST / — incoming message
    if (request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return new Response("OK"); }

      const value = body?.entry?.[0]?.changes?.[0]?.value;

      // ── Status update (sent → delivered → read) ──
      if (value?.statuses) {
        for (const stat of value.statuses) {
          const wamid  = stat.id;
          const status = stat.status; // "sent" | "delivered" | "read" | "failed"
          if (wamid && status) {
            // One-way upgrade: sent→delivered→read using SQL CASE (no SELECT needed)
            try {
              await env.DB.prepare(`
                UPDATE messages SET status=?1
                WHERE msg_id=?2
                  AND CASE status
                    WHEN 'sent'      THEN ?1 IN ('delivered','read')
                    WHEN 'delivered' THEN ?1 = 'read'
                    ELSE 0 END
              `).bind(status, wamid).run();
            } catch(e) { console.warn("Status update failed:", e.message); }
          }
        }
        return new Response("OK");
      }

      if (!value?.messages) return new Response("OK");

      const msg   = value.messages[0];
      const phone = msg.from;
      const name  = value.contacts?.[0]?.profile?.name || "Unknown";
      const type  = msg.type;
      const wamidIncoming = msg.id; // WhatsApp message ID — unique per message

      // ── DEDUP: ignore if we've already processed this exact message ──────
      // Meta retries webhook delivery if the worker takes >5s (e.g. during AI
      // generation). Without this check the same user message triggers two AI
      // replies. Check the messages table for this msg_id before doing anything.
      if (wamidIncoming) {
        try {
          const already = await env.DB.prepare(
            `SELECT id FROM messages WHERE msg_id=?1 AND direction='incoming' LIMIT 1`
          ).bind(wamidIncoming).first();
          if (already) {
            console.log(`⏭ Duplicate webhook for msg_id ${wamidIncoming} — skipping`);
            return new Response("OK");
          }
        } catch(e) { console.warn("dedup check failed:", e.message); /* continue — safe to process */ }
      }

      // ── Skip processing if this is a team member's own number ────────────
      // Team members are in team_alerts table — their messages are not leads
      try {
        const cleanIncoming = phone.replace(/[^0-9]/g, "");
        const teamCheck = await env.DB.prepare(
          `SELECT id FROM team_alerts WHERE replace(replace(wa_phone,'+',''),' ','')=?1 LIMIT 1`
        ).bind(cleanIncoming).first();
        if (teamCheck) {
          console.log(`🔒 Skipping team member number: ${phone}`);
          return new Response("OK"); // silently ignore — it's one of our own numbers
        }
      } catch {} // If table doesn't exist yet, continue normally

      // ── Also skip if the sender IS the business phone number itself ───────
      // This happens when someone tests by messaging from the same SIM that
      // the WhatsApp Business API is registered on. Meta echoes those messages
      // back as incoming webhooks, causing the AI to reply to itself.
      // We look up our own phone number by calling the Graph /phone_numbers
      // endpoint once per request (cheap GET, no quota cost).
      try {
        const ownNumRes = await fetch(
          `https://graph.facebook.com/v19.0/${env.PHONE_ID}?fields=display_phone_number`,
          { headers: { Authorization: `Bearer ${env.ACCESS_TOKEN}` } }
        );
        if (ownNumRes.ok) {
          const ownNumData = await ownNumRes.json();
          const ownDigits = (ownNumData.display_phone_number || "").replace(/[^0-9]/g, "");
          const incomingDigits = phone.replace(/[^0-9]/g, "");
          // Match last 10 digits to handle country-code variations
          if (ownDigits && incomingDigits.endsWith(ownDigits.slice(-10))) {
            console.log(`🔒 Skipping message from own business number: ${phone}`);
            return new Response("OK");
          }
        }
      } catch(e) { console.warn("own-number check failed:", e.message); }

      await saveContact(phone, name, "whatsapp");

      let text = "";
      let mediaContent = null; // for image/video/document — stored as JSON string
      let savedType = "text";

      if (type==="text") {
        text = msg.text.body;
      } else if (type==="button") {
        text = msg.button?.payload || msg.button?.text || "";
      } else if (type==="interactive") {
        text = msg.interactive?.button_reply?.title || msg.interactive?.list_reply?.title || "";
      } else if (type==="image" || type==="video" || type==="document" || type==="audio" || type==="voice") {
        // Media message — resolve media_id to URL
        const mediaObj = msg[type] || {};
        const mediaId  = mediaObj.id;
        const caption  = mediaObj.caption || "";
        const filename = mediaObj.filename || "";
        const mime     = mediaObj.mime_type || "";
        const url      = ""; // Don't store temp WA URL — it expires in hours. Proxy uses media_id on demand.

        // Map audio/voice → audio
        savedType = (type==="voice") ? "audio" : type;

        // Store as JSON: {url, mime, filename, caption, media_id}
        mediaContent = JSON.stringify({
          url: url || "",
          media_id: mediaId || "",
          mime: mime,
          filename: filename,
          caption: caption,
        });

        // text = caption (for AI context + chat list preview)
        text = caption || "[" + savedType + "]";
      } else {
        return new Response("OK");
      }

      if (!text.trim() && !mediaContent) return new Response("OK");

      // Save message + update last_user_reply_at (resets follow-up timer)
      const saveContent = mediaContent || text;
      await saveMessage(phone, "user", savedType, saveContent, "incoming", wamidIncoming);
      await touchUserReply(phone);
      // Meta CAPI: keep the website reference (T172-XXXXXX) if the prospect's message contains one.
      // Does nothing (no DB access) unless the text actually contains a reference.
      if (savedType === "text") { try { await captureCapiRef(env, phone, text); } catch(e) { console.warn("capi ref capture failed"); } }

      // ── Status: open → cold on first user reply ───────────
      // Any reply from the lead means they've engaged — move from open to cold
      try {
        const cur = await env.DB.prepare(
          `SELECT tag FROM contacts WHERE phone=?1`
        ).bind(phone).first();
        if(cur?.tag === "open") {
          await env.DB.prepare(
            `UPDATE contacts SET tag='cold' WHERE phone=?1`
          ).bind(phone).run();
          console.log(`📱 ${phone} open→cold (first reply)`);
        }
      } catch(e) { console.warn("open→cold failed:", e.message); }

      // ── Dynamic Media Trigger Keywords (from CRM settings) ──
      // Configured via AI Agent page → 🖼️ Media Trigger Keywords
      const lower = text.toLowerCase().trim();
      try {
        const mediaTriggerRow = await env.DB.prepare(
          `SELECT value FROM ai_settings WHERE key='media_triggers'`
        ).first();
        if (mediaTriggerRow?.value) {
          const triggers = JSON.parse(mediaTriggerRow.value);
          for (const trigger of (triggers || [])) {
            const keywords = (trigger.keywords || "").toLowerCase().split(",").map(k=>k.trim()).filter(Boolean);
            const matched = keywords.some(kw => {
              if (!kw) return false;
              // Exact substring match — most reliable
              if (lower.includes(kw)) return true;
              // Multi-word keyword: ALL words in the keyword must appear in message
              // e.g. keyword "cardiac diabetic" → message must contain both "cardiac" AND "diabetic"
              const kwWords = kw.split(/\s+/).filter(w=>w.length>=3);
              if (kwWords.length > 1) {
                return kwWords.every(kword => lower.includes(kword));
              }
              // Single-word keyword: word-level match with 1-char typo tolerance (>=5 chars)
              const msgWords = lower.split(/\s+/);
              return msgWords.some(word => {
                if (word.length < 3 || kw.length < 3) return false;
                if (kw === word) return true;
                if (word.length >= 5 && kw.length >= 5) {
                  let diff = 0;
                  const minLen = Math.min(word.length, kw.length);
                  for (let i = 0; i < minLen; i++) { if (word[i] !== kw[i]) diff++; }
                  diff += Math.abs(word.length - kw.length);
                  return diff <= 1;
                }
                return false;
              });
            });
            if (matched && trigger.url) {
              const caption = trigger.caption || "";
              const type    = (trigger.type || "image").toLowerCase();
              console.log(`📸 Media trigger matched: "${keywords[0]}" for ${phone} → ${type} ${trigger.url.slice(0,60)}`);
              try {
                if (type === "document") {
                  const rawFilename = trigger.url.split("/").pop().split("?")[0] || "document.pdf";
                  const wamid = await sendDocument(phone, trigger.url, rawFilename, caption);
                  await saveMessage(phone, "assistant", "document", caption||rawFilename, "outgoing", wamid, "sent");
                } else if (type === "sequence" && Array.isArray(trigger.items)) {
                  for (const item of trigger.items) {
                    try {
                      if ((item.type||"image") === "document") {
                        const rawFn = (item.url||"").split("/").pop().split("?")[0] || "file.pdf";
                        const wid = await sendDocument(phone, item.url, rawFn, item.caption||"");
                        await saveMessage(phone,"assistant","document",item.caption||rawFn,"outgoing",wid,"sent");
                      } else {
                        const wid = await sendImage(phone, item.url, item.caption||"");
                        await saveMessage(phone,"assistant","image",item.caption||"","outgoing",wid,"sent");
                      }
                      await new Promise(r => setTimeout(r, 700));
                    } catch(e) { console.error("seq item err:", e.message); }
                  }
                } else {
                  const wid = await sendImage(phone, trigger.url, caption);
                  await saveMessage(phone, "assistant", "image", caption, "outgoing", wid, "sent");
                }
              } catch(e) {
                console.error(`❌ Media trigger send failed for "${keywords[0]}":`, e.message);
              }
              break; // only fire the first matching trigger
            }
          }
        }
      } catch(e) { console.warn("media trigger check err:", e.message); }

      // ── Auto-tag based on message intent ─────────────────
      // Run in background so it doesn't slow the response
      const tagPromise = autoTag(phone);

      // The reply (typing effect + GPT + send) runs as one job. ctx.waitUntil keeps it alive even if
      // Meta closes the webhook connection during the typing delay; we still await it so order is unchanged.
      const replyJob = (async () => {
        // ── AI reply ─────────────────────────────────────────
        let reply = null;
        // For media messages, give the AI context about what was received
        let aiInput = text;
        if (savedType !== "text" && mediaContent) {
          const m = JSON.parse(mediaContent);
          const cap = m.caption || "";
          aiInput = "[User sent a " + savedType + (m.filename ? " — " + m.filename : "") + "]" + (cap ? "\nCaption: " + cap : "");
        }
        // Only show "typing…" if the AI will actually answer (instructions + key present),
        // otherwise the customer would see typing and then nothing.
        let typingStartedAt = 0;
        try {
          const ins = await env.DB.prepare(`SELECT value FROM ai_settings WHERE key='instructions'`).first();
          const aiWillReply = !!(ins?.value && ins.value.trim().length > 20) && !!(await getOpenAIKey());
          if (aiWillReply && await sendTypingIndicator(wamidIncoming)) typingStartedAt = Date.now();
        } catch {}
        try { reply = await askAI(phone, aiInput); }
        catch(e) { console.error("AI failed:", e); }

        // If no reply (e.g., no AI instructions configured), skip sending
        if (reply) {
          // Human-like pause: ~2s for short replies, longer for long ones (GPT time counts).
          if (typingStartedAt) {
            const wanted = Math.min(TYPING_BASE_MS + Math.max(0, reply.length - TYPING_FREE_CHARS) * TYPING_PER_CHAR_MS, TYPING_MAX_MS);
            const wait = wanted - (Date.now() - typingStartedAt);
            if (wait > 0) await new Promise(r => setTimeout(r, wait));
          }
          let replyMsgId = null;
          let sendStatus = "failed";
          try {
            replyMsgId = await sendText(phone, reply);
            sendStatus = "sent";
          } catch(e) {
            console.error("❌ AI reply send failed for", phone, ":", e.message);
            // Log the failure as a visible message so it shows in chat with an error icon
            // rather than silently appearing as a sent message that was never delivered
          }
          await saveMessage(phone, "assistant", "text", reply, "outgoing", replyMsgId, sendStatus);
          if (sendStatus === "failed") {
            console.error(`⚠️ Message to ${phone} logged as FAILED. Check: 1) ACCESS_TOKEN is a permanent system user token (not temp), 2) PHONE_ID matches the correct WA Business number, 3) Token has whatsapp_business_messaging permission.`);
          }
        } else {
          console.log("Skipping AI reply — configure instructions in AI Agent page");
        }
      })();
      ctx.waitUntil(replyJob.catch(e => console.error("reply job error:", e)));
      await replyJob;

      // Wait for tag to finish before returning
      await tagPromise;

      return new Response("OK", { headers: cors });
    }

    return J({ status: "Handsoff Worker v8 ✅" });
  }
};


// ════════════════════════════════════════════════════════════
//  SCHEDULED — Auto follow-up runner
//  Called by Cloudflare Cron (every hour)
//  Finds contacts where:
//    - last_user_reply_at is older than 24 hours
//    - follow_up_sent = 0 (not yet sent)
//    - tag is warm or hot (engaged leads only, not cold)
//  Sends the FOLLOWUP_TEMPLATE and marks follow_up_sent = 1
// ════════════════════════════════════════════════════════════

async function runFollowUps(env) {
  const templateName = env.FOLLOWUP_TEMPLATE || "followup";

  // Find leads needing follow-up
  const { results } = await env.DB.prepare(`
    SELECT phone, name, tag
    FROM contacts
    WHERE
      follow_up_sent = 0
      AND tag IN ('warm','hot')
      AND last_user_reply_at IS NOT NULL
      AND last_user_reply_at < datetime('now', '-24 hours')
    LIMIT 50
  `).all();

  console.log(`📬 Follow-up check: ${results.length} leads need follow-up`);

  for (const contact of results) {
    try {
      // Look up template language
      let lang = "en";
      try {
        const tr = await fetch(
          `https://graph.facebook.com/v19.0/${env.WABA_ID}/message_templates?name=${encodeURIComponent(templateName)}&fields=name,language&limit=5`,
          { headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}` } }
        );
        const td = await tr.json();
        const match = (td.data||[]).find(t=>t.name===templateName);
        if (match?.language) lang = match.language;
      } catch {}

      // Send follow-up template
      const r = await fetch(`https://graph.facebook.com/v19.0/${env.PHONE_ID}/messages`, {
        method:"POST",
        headers:{ Authorization:`Bearer ${env.ACCESS_TOKEN}`, "Content-Type":"application/json" },
        body: JSON.stringify({
          messaging_product:"whatsapp",
          to: contact.phone,
          type:"template",
          template:{ name:templateName, language:{ code:lang } }
        })
      });
      const d = await r.json();

      if (r.ok) {
        // Mark follow-up as sent
        await env.DB.prepare(
          `UPDATE contacts SET follow_up_sent=1 WHERE phone=?1`
        ).bind(contact.phone).run();

        // Save to messages
        await env.DB.prepare(
          `INSERT INTO messages (phone,role,type,content,direction) VALUES(?1,'assistant','template',?2,'outgoing')`
        ).bind(contact.phone, `[AUTO FOLLOW-UP] ${templateName}`).run();

        console.log(`✅ Follow-up sent to ${contact.name} (${contact.phone}) tag:${contact.tag}`);
      } else {
        console.error(`❌ Follow-up failed for ${contact.phone}:`, JSON.stringify(d));
      }

      // 1.5s delay between sends
      await new Promise(r => setTimeout(r, 300));

    } catch(e) {
      console.error(`Follow-up error for ${contact.phone}:`, e.message);
    }
  }

  console.log(`📬 Follow-up run complete`);
}


// ════════════════════════════════════════════════════════════
//  AI AUTO REMINDERS — tag-based intelligent follow-up
// ════════════════════════════════════════════════════════════

async function runAiReminders(env, dryRun = false) {
  // Check if enabled
  const enabled = await env.DB.prepare(
    `SELECT value FROM ai_settings WHERE key='remind_enabled'`
  ).first();
  if (!enabled || enabled.value !== 'true') {
    return {skipped: true, reason: 'Auto reminders disabled'};
  }

  // Init / upgrade reminder_log schema — adds channel, error_code, lang for new system
  try {
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS reminder_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT, name TEXT, tag TEXT,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      message TEXT, status TEXT DEFAULT 'sent'
    )`).run();
    await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN last_remind_at DATETIME`).run();
  } catch {}
  // These ALTERs will fail if columns already exist — that's fine
  try { await env.DB.prepare(`ALTER TABLE reminder_log ADD COLUMN channel TEXT DEFAULT 'text'`).run(); } catch {}
  try { await env.DB.prepare(`ALTER TABLE reminder_log ADD COLUMN error_code TEXT`).run(); } catch {}
  try { await env.DB.prepare(`ALTER TABLE reminder_log ADD COLUMN template_name TEXT`).run(); } catch {}

  // Load settings
  const getSetting = async (k, def) => {
    const r = await env.DB.prepare(`SELECT value FROM ai_settings WHERE key=?`).bind(k).first();
    return r?.value || def;
  };

  const coldDays    = parseInt(await getSetting('cold_days', '7'));
  const warmDays    = parseInt(await getSetting('warm_days', '3'));
  const coldCap     = parseInt(await getSetting('cold_daily_cap', '50'));   // 24x7 safety on Meta spend
  const warmCap     = parseInt(await getSetting('warm_daily_cap', '100'));
  const coldTpl     = await getSetting('cold_template', '');
  const warmTpl     = await getSetting('warm_template', '');
  const coldTplLang = await getSetting('cold_template_lang', 'en');
  const warmTplLang = await getSetting('warm_template_lang', 'en');
  const apiKey   = await env.DB.prepare(`SELECT value FROM ai_settings WHERE key='openai_key'`).first();
  const openAiKey = apiKey?.value || env.OPENAI_API_KEY || null;

  // ─── Count what we've already sent TODAY per tag (daily cap enforcement) ───
  let coldSentToday = 0, warmSentToday = 0;
  try {
    const row = await env.DB.prepare(
      `SELECT tag, COUNT(*) as c FROM reminder_log
       WHERE status='sent' AND sent_at >= datetime('now','start of day')
       GROUP BY tag`
    ).all();
    for (const r of (row.results||[])) {
      if (r.tag === 'cold') coldSentToday = r.c;
      if (r.tag === 'warm') warmSentToday = r.c;
    }
  } catch {}

  // HOT leads are handled MANUALLY by sales team via Hot Lead Alerts (People page)
  // Only COLD and WARM get auto-reminders.
  //
  // SEND STRATEGY (each tag):
  //   - Check if the lead has replied within last 24h → if YES, send AI-generated
  //     free-form text (cheap, personalized, allowed by Meta inside 24h window).
  //   - If outside 24h window → send approved Meta TEMPLATE (paid, but works 24×7).
  //   - If outside 24h AND no template configured → SKIP and log "template_missing".
  //   - Each tag has a daily cap to control Meta spend.
  const tagConfig = [
    {
      tag: 'cold', days: coldDays, cap: coldCap, sentToday: coldSentToday,
      template: coldTpl, templateLang: coldTplLang, goal: 'Re-engagement',
      systemPrompt: `You are a friendly WhatsApp sales agent. The lead went cold ${coldDays} days ago.
Write a short (2-3 sentence) WhatsApp re-engagement message. Be warm, not pushy.
Reference their industry if known. End with a simple open question.
Return ONLY the message text, no quotes, no emoji overkill.`,
    },
    {
      tag: 'warm', days: warmDays, cap: warmCap, sentToday: warmSentToday,
      template: warmTpl, templateLang: warmTplLang, goal: 'Push to close',
      systemPrompt: `You are a WhatsApp closer for an Indian business (pharma/real estate/franchise/digital marketing).
The lead is WARM — interested, engaged, close to deciding. Last contact was ${warmDays}+ days ago.
Write a short push message (2-3 lines) creating gentle urgency. Reference their specific city/budget/interest if known.
Give ONE clear CTA: confirm booking, book a call, or send payment link. Be direct but friendly.
Do NOT ask open-ended questions. Push for a decision.
Return ONLY the message text, no quotes.`,
    },
    // HOT leads: skipped — handled manually by sales team via WhatsApp alert system
  ];

  const results = {sent: [], failed: [], queued: [], skipped: []};

  for (const cfg of tagConfig) {
    const {tag, days, cap, sentToday, template, templateLang, systemPrompt, goal} = cfg;

    // Daily cap check — how many more can we send today for this tag?
    const remaining = Math.max(0, cap - sentToday);
    if (remaining === 0 && !dryRun) {
      console.log(`🔔 [${tag.toUpperCase()}] daily cap (${cap}) already reached — skipping`);
      continue;
    }

    const {results: leads} = await env.DB.prepare(`
      SELECT phone, name, tag, lead_score, ai_score_reason, last_message, last_user_reply_at
      FROM contacts
      WHERE tag = ?
        AND (last_remind_at IS NULL OR last_remind_at < datetime('now', '-' || ? || ' days'))
        AND tag NOT IN ('acquired', 'disqualified')
      ORDER BY COALESCE(lead_score, 0) DESC
      LIMIT ?
    `).bind(tag, days, dryRun ? 20 : remaining).all();

    console.log(`🔔 AI Reminders [${tag.toUpperCase()}]: ${leads.length} leads due (${days}d interval, cap ${cap}, sent today ${sentToday})`);

    // ── Look up template definition ONCE per tag, not once per lead ──────
    // Doing this inside the lead loop causes 100+ Meta API calls per run,
    // which hits rate limits fast. When rate-limited the catch fires,
    // bodyVarCount stays 0, and if the template actually has {{1}} every
    // send goes out with 0 params → error 132000 on all of them.
    let tplExactLang = templateLang || 'en';
    let tplBodyVarCount = 0;
    let tplHeaderFormat = null;
    let tplHeaderUrl = '';
    if (template) {
      try {
        const tr = await fetch(
          `https://graph.facebook.com/v19.0/${env.WABA_ID}/message_templates` +
          `?name=${encodeURIComponent(template)}&fields=name,language,components&limit=10`,
          { headers: { Authorization: `Bearer ${env.ACCESS_TOKEN}` } }
        );
        const td = await tr.json();
        const match = (td.data || []).find(t => t.name === template);
        if (match?.language) tplExactLang = match.language;
        const bodyComp = match?.components?.find(c => c.type === 'BODY');
        if (bodyComp?.text) {
          const vars = bodyComp.text.match(/\{\{\d+\}\}/g);
          tplBodyVarCount = vars ? vars.length : 0;
        }
        const hComp = match?.components?.find(c => c.type === 'HEADER');
        if (hComp?.format && hComp.format !== 'TEXT') {
          tplHeaderFormat = hComp.format;
          tplHeaderUrl = await getSetting(`${template}_header_url`, '');
        }
        console.log(`📋 Template "${template}": lang=${tplExactLang}, bodyVars=${tplBodyVarCount}, header=${tplHeaderFormat||'none'}`);
      } catch(le) {
        console.warn(`[Reminders] Meta template lookup failed for "${template}":`, le.message);
      }
    }

    for (const lead of leads) {
      const name = (lead.name && lead.name !== 'undefined') ? lead.name : 'there';

      // ─── Decide channel: text (free, inside 24h) vs template (paid, 24×7) ───
      let in24hWindow = false;
      if (lead.last_user_reply_at) {
        const lastReplyMs = new Date(lead.last_user_reply_at).getTime();
        if (!isNaN(lastReplyMs) && (Date.now() - lastReplyMs) < 24*60*60*1000) {
          in24hWindow = true;
        }
      }
      const channel = in24hWindow ? 'text' : 'template';

      // Dry-run: just report what would happen
      if (dryRun) {
        results.queued.push({
          phone: lead.phone, name, tag, goal, channel,
          will_use: in24hWindow ? 'AI text (inside 24h window)' :
                    template ? `Template "${template}" (${templateLang})` :
                    'SKIP — no template configured for ' + tag,
        });
        continue;
      }

      // Template path: requires a configured & approved Meta template
      if (channel === 'template' && !template) {
        await env.DB.prepare(
          `INSERT INTO reminder_log (phone, name, tag, message, status, channel, error_code)
           VALUES (?, ?, ?, ?, 'skipped', 'template', 'no_template')`
        ).bind(lead.phone, name, tag,
          `No template configured for ${tag}. Set one in Reminders settings.`
        ).run();
        results.skipped.push({phone: lead.phone, name, tag, reason: 'no_template'});
        continue;
      }

      try {
        // Build context for AI-text path
        const context = [
          lead.ai_score_reason ? `AI insight: ${lead.ai_score_reason}` : '',
          lead.last_message    ? `Last message: ${lead.last_message.slice(0,80)}` : '',
        ].filter(Boolean).join('. ');

        const userPrompt = `Contact name: ${name}
Tag: ${tag} (${goal})
Score: ${lead.lead_score || 0}/100
Context: ${context || 'No previous AI scoring data'}
Write the follow-up WhatsApp message now:`;

        // ─── Build the Meta API payload depending on channel ───
        let sendBody;
        let messageForLog = '';
        let templateNameForLog = null;

        if (channel === 'template') {
          // Use pre-fetched template metadata (looked up once per tag above)
          const exactLang = tplExactLang;
          const bodyVarCount = tplBodyVarCount;
          const headerFormatForReminder = tplHeaderFormat;

          const components = [];
          // Header media — only send if we have a stored URL for this template
          if (headerFormatForReminder) {
            const storedUrl = tplHeaderUrl;
            if (storedUrl) {
              const mediaKey = headerFormatForReminder.toLowerCase(); // image|video|document
              components.push({
                type: 'header',
                parameters: [{ type: mediaKey, [mediaKey]: { link: storedUrl } }]
              });
            } else {
              // Skip rather than waste a paid template charge on a broken send
              await env.DB.prepare(
                `INSERT INTO reminder_log (phone,name,tag,message,status,channel,error_code)
                 VALUES (?,?,?,?,'skipped','template','no_header_media')`
              ).bind(lead.phone, name, tag,
                `Template "${template}" needs a ${headerFormatForReminder} header URL. Save "${template}_header_url" in AI settings.`
              ).run();
              results.skipped.push({phone:lead.phone,name,tag,reason:'no_header_media'});
              continue;
            }
          }
          // Body variables — only include parameters if the template actually uses {{1}} etc.
          if (bodyVarCount > 0) {
            components.push({
              type: 'body',
              parameters: [{ type: 'text', text: name.slice(0, 60) }]
            });
          }

          sendBody = {
            messaging_product: 'whatsapp',
            to: lead.phone,
            type: 'template',
            template: {
              name: template,
              language: { code: exactLang },
              ...(components.length > 0 ? { components } : {})
            }
          };
          messageForLog = `[TEMPLATE: ${template}] (re-engagement to ${name})`;
          templateNameForLog = template;
        } else {
          // Inside 24h — generate personalized AI text (free)
          let message = '';
          if (openAiKey) {
            const aiResp = await fetch('https://api.openai.com/v1/chat/completions', {
              method: 'POST',
              headers: {Authorization: `Bearer ${openAiKey}`, 'Content-Type': 'application/json'},
              body: JSON.stringify({
                model: 'gpt-4o-mini',
                max_tokens: 150,
                temperature: 0.75,
                messages: [
                  {role: 'system', content: systemPrompt},
                  {role: 'user',   content: userPrompt},
                ]
              })
            });
            const aiData = await aiResp.json();
            message = aiData?.choices?.[0]?.message?.content?.trim() || '';
          }
          if (!message) {
            // Conservative fallbacks if no AI configured
            const fallbacks = {
              cold: `Hi ${name}! 👋 Following up — would you like to know more? Reply YES.`,
              warm: `Hi ${name}! Quick check-in — ready to move forward? Reply DEMO for a quick walkthrough.`,
            };
            message = fallbacks[tag] || `Hi ${name}! Following up to see if you have any questions.`;
          }
          sendBody = {
            messaging_product: 'whatsapp',
            to: lead.phone,
            type: 'text',
            text: {body: message}
          };
          messageForLog = message;
        }

        // Send via WhatsApp
        const sendResp = await fetch(`https://graph.facebook.com/v19.0/${env.PHONE_ID}/messages`, {
          method: 'POST',
          headers: {Authorization: `Bearer ${env.ACCESS_TOKEN}`, 'Content-Type': 'application/json'},
          body: JSON.stringify(sendBody)
        });
        const sendData = await sendResp.json();

        if (sendResp.ok && !sendData.error) {
          // Update last_remind_at
          await env.DB.prepare(
            `UPDATE contacts SET last_remind_at = CURRENT_TIMESTAMP WHERE phone = ?`
          ).bind(lead.phone).run();

          // Log to messages table
          await env.DB.prepare(
            `INSERT INTO messages (phone, role, type, content, direction)
             VALUES (?, 'assistant', 'text', ?, 'outgoing')`
          ).bind(lead.phone, `[AUTO REMINDER - ${tag.toUpperCase()} - ${channel}] ${messageForLog}`).run();

          // Log to reminder_log
          await env.DB.prepare(
            `INSERT INTO reminder_log (phone, name, tag, message, status, channel, template_name)
             VALUES (?, ?, ?, ?, 'sent', ?, ?)`
          ).bind(lead.phone, name, tag, messageForLog.slice(0, 200), channel, templateNameForLog).run();

          results.sent.push({phone: lead.phone, name, tag, channel, message: messageForLog.slice(0, 80)});
          console.log(`✅ Reminder sent [${tag}/${channel}] to ${name} (${lead.phone})`);
        } else {
          const errMsg  = sendData?.error?.message || 'Send failed';
          const errCode = String(sendData?.error?.code || '');
          await env.DB.prepare(
            `INSERT INTO reminder_log (phone, name, tag, message, status, channel, error_code, template_name)
             VALUES (?, ?, ?, ?, 'failed', ?, ?, ?)`
          ).bind(lead.phone, name, tag, errMsg, channel, errCode, templateNameForLog).run();
          results.failed.push({phone: lead.phone, name, tag, channel, error: errMsg, code: errCode});
          console.error(`❌ Reminder failed [${tag}/${channel}] to ${lead.phone}: ${errCode} ${errMsg}`);
        }

        // 300ms between sends — enough to avoid Meta rate-limit (~3.3/sec)
        // while keeping 100 warm sends well within Cloudflare's 30s wall time.
        // The old 2s delay (200s for 100 leads) was causing Worker timeouts
        // which killed the run after ~23 warm sends.
        await new Promise(r => setTimeout(r, 300));

      } catch(e) {
        console.error(`Reminder error [${tag}] for ${lead.phone}:`, e.message);
        results.failed.push({phone: lead.phone, name, tag, error: e.message});
      }
    }
  }

  console.log(`🔔 AI Reminders complete: ${results.sent.length} sent, ${results.failed.length} failed, ${results.queued.length} queued`);
  return results;
}

// ════════════════════════════════════════════════════════════
//  UTILITY
// ════════════════════════════════════════════════════════════

function extractPreview(components=[]) {
  const body = components?.find(c=>c.type==="BODY");
  if (body?.text) return body.text.slice(0,90)+(body.text.length>90?"…":"");
  const header = components?.find(c=>c.type==="HEADER");
  if (header?.text) return header.text.slice(0,90);
  return "";
}


// ═══════════════════════════════════════════════════════════════
//  AI VOICE CALLS — helpers (ElevenLabs post-call webhook)
// ═══════════════════════════════════════════════════════════════
let _aiCallTablesReady = false;
async function ensureAiCallTables(env) {
  if (_aiCallTablesReady) return;
  const stmts = [
    `CREATE TABLE IF NOT EXISTS ai_calls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      conversation_id TEXT UNIQUE NOT NULL,
      agent_id TEXT,
      phone TEXT,
      direction TEXT DEFAULT 'inbound',
      status TEXT DEFAULT 'received',
      started_at DATETIME,
      duration_sec INTEGER DEFAULT 0,
      summary TEXT, intent TEXT, caller_name TEXT, budget TEXT, timeline TEXT,
      lead_score INTEGER, lead_tag TEXT, score_reason TEXT,
      next_action TEXT,
      callback_requested INTEGER DEFAULT 0,
      callback_time TEXT,
      el_summary TEXT,
      raw_payload TEXT,
      error TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE INDEX IF NOT EXISTS idx_ai_calls_phone ON ai_calls(phone)`,
    `CREATE TABLE IF NOT EXISTS ai_call_turns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      call_id INTEGER NOT NULL,
      seq INTEGER,
      role TEXT,
      text TEXT,
      secs REAL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_ai_call_turns_call ON ai_call_turns(call_id)`,
    `CREATE TABLE IF NOT EXISTS ai_call_followups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      call_id INTEGER,
      phone TEXT NOT NULL,
      action TEXT,
      due_at DATETIME,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      done_at DATETIME
    )`,
    `CREATE INDEX IF NOT EXISTS idx_ai_followups_phone ON ai_call_followups(phone, status)`,
  ];
  for (const s of stmts) await env.DB.prepare(s).run();
  _aiCallTablesReady = true;
}

// ElevenLabs signs webhooks: header "ElevenLabs-Signature: t=<unix>,v0=<hex>",
// where v0 = HMAC-SHA256(secret, "<t>.<raw body>"). Reject anything older than 30 min.
async function verifyElevenLabsSignature(secret, header, rawBody) {
  try {
    if (!header) return false;
    const parts = Object.fromEntries(header.split(",").map(p => { const i = p.indexOf("="); return [p.slice(0, i).trim(), p.slice(i + 1).trim()]; }));
    const t = parts.t, sig = parts.v0;
    if (!t || !sig) return false;
    if (Math.abs(Date.now() / 1000 - Number(t)) > 30 * 60) return false;
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${rawBody}`));
    const hex = [...new Uint8Array(mac)].map(b => b.toString(16).padStart(2, "0")).join("");
    if (hex.length !== sig.length) return false;
    let diff = 0; for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ sig.charCodeAt(i);
    return diff === 0;
  } catch { return false; }
}

// Pull the fields we need out of the ElevenLabs payload, defensively (field names can vary).
function extractCallData(payload) {
  const d = payload?.data || payload || {};
  const meta = d.metadata || {};
  const dyn  = d.conversation_initiation_client_data?.dynamic_variables || {};
  const digits = v => String(v || "").replace(/[^0-9]/g, "");

  let phone = digits(dyn.system__caller_id) || digits(meta.whatsapp?.whatsapp_user_id) || digits(meta.phone_call?.external_number) || digits(dyn.system__called_number);
  if (phone.length < 8 || phone.length > 15) phone = "";

  const started = meta.start_time_unix_secs ? new Date(meta.start_time_unix_secs * 1000).toISOString() : null;
  const turns = (Array.isArray(d.transcript) ? d.transcript : [])
    .filter(t => t && (t.message || t.text))
    .map((t, i) => ({
      seq: i,
      role: t.role === "agent" ? "agent" : "caller",
      text: String(t.message || t.text || "").slice(0, 2000),
      secs: typeof t.time_in_call_secs === "number" ? t.time_in_call_secs : null,
    }));

  return {
    conversationId: d.conversation_id || payload?.conversation_id || "",
    agentId: d.agent_id || "",
    phone,
    direction: meta.whatsapp?.direction || meta.phone_call?.direction || "inbound",
    startedAt: started,
    durationSec: Math.round(Number(meta.call_duration_secs || d.call_duration_secs || 0)) || 0,
    elSummary: d.analysis?.transcript_summary || "",
    turns,
  };
}

async function processAiCall(env, callId, p) {
  try {
    // 1. Save transcript turns
    if (p.turns.length) {
      await env.DB.batch(p.turns.map(t =>
        env.DB.prepare(`INSERT INTO ai_call_turns (call_id, seq, role, text, secs) VALUES (?1,?2,?3,?4,?5)`).bind(callId, t.seq, t.role, t.text, t.secs)
      ));
    }

    // 2. Analyse (GPT, with heuristic fallback)
    const a = await analyseAiCall(env, p);

    // 3. Contact: create if new, then update score/tag (same guards as /qualify-lead)
    let becameHot = false, name = p.phone;
    if (p.phone) {
      try {
        await env.DB.prepare(`INSERT OR IGNORE INTO contacts (phone, name, tag, source, status) VALUES (?1,'Unknown','open','whatsapp_call','new')`).bind(p.phone).run();
      } catch {
        try { await env.DB.prepare(`INSERT OR IGNORE INTO contacts (phone, name) VALUES (?1,'Unknown')`).bind(p.phone).run(); } catch {}
      }
      const cur = await env.DB.prepare(`SELECT name, tag, lead_score FROM contacts WHERE phone=?1`).bind(p.phone).first();
      const curTag = cur?.tag || "open";
      const locked = curTag === "acquired" || curTag === "disqualified";
      let newTag = a.status;
      if (curTag === "hot") newTag = "hot";
      else if (curTag === "warm" && newTag === "cold") newTag = "warm";
      const finalTag = locked ? curTag : newTag;
      const finalScore = curTag === "hot" ? Math.max(a.score, cur?.lead_score || 0) : a.score;
      becameHot = !locked && finalTag === "hot" && curTag !== "hot";
      name = (cur?.name && cur.name !== "Unknown") ? cur.name : (a.name || p.phone);

      try {
        await env.DB.prepare(`UPDATE contacts SET lead_score=?1, tag=?2, ai_score_reason=?3, ai_scored=1 WHERE phone=?4`)
          .bind(finalScore, finalTag, "📞 " + a.reason, p.phone).run();
      } catch {
        try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN ai_score_reason TEXT DEFAULT ''`).run(); } catch {}
        try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN ai_scored INTEGER DEFAULT 0`).run(); } catch {}
        try { await env.DB.prepare(`UPDATE contacts SET lead_score=?1, tag=?2, ai_score_reason=?3, ai_scored=1 WHERE phone=?4`).bind(finalScore, finalTag, "📞 " + a.reason, p.phone).run(); } catch {}
      }
      if ((!cur?.name || cur.name === "Unknown") && a.name) {
        try { await env.DB.prepare(`UPDATE contacts SET name=?1 WHERE phone=?2`).bind(a.name, p.phone).run(); } catch {}
      }
      // Show the call in the chat history (same pattern as manual call notes)
      const note = `📞 AI call (${p.durationSec}s) — ${a.summary}`;
      try { await env.DB.prepare(`INSERT INTO messages (phone, role, type, content, direction) VALUES (?1,'assistant','call_note',?2,'outgoing')`).bind(p.phone, note).run(); } catch {}
      try { await env.DB.prepare(`UPDATE contacts SET last_message=?1, last_time=?2 WHERE phone=?3`).bind(note.slice(0, 120), new Date().toISOString(), p.phone).run(); } catch {}

      // 4. Follow-up task + a note so it's visible in the existing Notes panel
      const hours = a.followupHours;
      const due = new Date(Date.now() + hours * 3600 * 1000).toISOString();
      await env.DB.prepare(`INSERT INTO ai_call_followups (call_id, phone, action, due_at) VALUES (?1,?2,?3,?4)`).bind(callId, p.phone, a.nextAction, due).run();
      try {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS lead_notes (id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT NOT NULL, note TEXT NOT NULL, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)`).run();
        await env.DB.prepare(`INSERT INTO lead_notes (phone, note) VALUES (?1,?2)`).bind(p.phone, `📞 AI call: ${a.summary} → Next: ${a.nextAction}`.slice(0, 500)).run();
      } catch {}
      a._finalTag = finalTag; a._finalScore = finalScore;
    }

    // 5. Save the analysis on the call row
    await env.DB.prepare(
      `UPDATE ai_calls SET status='analysed', summary=?1, intent=?2, caller_name=?3, budget=?4, timeline=?5,
         lead_score=?6, lead_tag=?7, score_reason=?8, next_action=?9, callback_requested=?10, callback_time=?11, error=NULL
       WHERE id=?12`
    ).bind(a.summary, a.intent, a.name, a.budget, a.timeline, a._finalScore ?? a.score, a._finalTag ?? a.status,
           a.reason, a.nextAction, a.callbackRequested ? 1 : 0, a.callbackTime, callId).run();

    return { ok: true, phone: p.phone, name, score: a._finalScore ?? a.score, reason: a.reason, becameHot };
  } catch (e) {
    console.error("processAiCall error:", e.message);
    try { await env.DB.prepare(`UPDATE ai_calls SET status='failed', error=?1 WHERE id=?2`).bind(String(e.message).slice(0, 300), callId).run(); } catch {}
    return { ok: false, error: e.message };
  }
}

async function analyseAiCall(env, p) {
  const callerTurns = p.turns.filter(t => t.role === "caller");
  const convo = p.turns.map(t => (t.role === "agent" ? "AGENT: " : "CALLER: ") + t.text).join("\n").slice(0, 12000);

  // Heuristic result, used when there is no AI key, no transcript, or GPT fails
  const heuristic = () => {
    const score = callerTurns.length === 0 ? 5
      : p.durationSec < 15 ? 10
      : Math.min(15 + callerTurns.length * 6, 45);
    return {
      summary: p.elSummary || (callerTurns[0]?.text ? `Caller said: ${callerTurns[0].text}`.slice(0, 200) : "Call with no caller speech recorded."),
      intent: "", name: "", budget: "", timeline: "",
      score, status: score >= 30 ? "warm" : "cold",
      reason: "Heuristic (no AI analysis)",
      callbackRequested: false, callbackTime: "",
      nextAction: callerTurns.length ? "Review the call and follow up on WhatsApp" : "No conversation happened — send a polite WhatsApp message",
      followupHours: score >= 30 ? 24 : 72,
    };
  };
  if (!convo || callerTurns.length === 0) return heuristic();

  let apiKey = env.OPENAI_API_KEY || null;
  try {
    const r = await env.DB.prepare(`SELECT value FROM ai_settings WHERE key='openai_key'`).first();
    if (r?.value?.trim()) apiKey = r.value.trim();
  } catch {}
  if (!apiKey) return heuristic();

  const system = `You analyse a phone call between an AI voice agent (AGENT) and a lead (CALLER) for an Indian business on WhatsApp.
Return ONLY JSON with these keys:
{"summary": "<2-3 sentences, max 300 chars>",
 "intent": "<what the caller wants, max 120 chars>",
 "name": "<caller name if stated, else empty>",
 "budget": "<budget if stated, else empty>",
 "timeline": "<when they want to start, else empty>",
 "score": <0-100 integer buying intent>,
 "status": "<cold|warm|hot>",
 "reason": "<max 80 chars>",
 "callback_requested": <true|false>,
 "callback_time": "<preferred time if stated, else empty>",
 "next_action": "<one concrete step for the sales team, max 160 chars>",
 "followup_in_hours": <integer 1-168>}
Scoring: HOT 70-100 = clear intent (budget, timeline, asks price/visit/callback). WARM 30-69 = interested but vague. COLD 0-29 = no real intent, testing, wrong number, silence.
Use only facts stated in the call. Never invent prices, names or promises. Hindi/Hinglish is fine; write the JSON values in English.`;

  try {
    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini", temperature: 0.2, max_tokens: 400,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: system }, { role: "user", content: `Call duration: ${p.durationSec}s\n\n${convo}` }],
      }),
    });
    const d = await r.json();
    const j = JSON.parse((d?.choices?.[0]?.message?.content || "").trim());
    const clamp = (n, lo, hi) => Math.min(Math.max(Math.round(Number(n) || 0), lo), hi);
    const score = clamp(j.score, 0, 100);
    const st = String(j.status || "").toLowerCase();
    return {
      summary: String(j.summary || "").slice(0, 300) || heuristic().summary,
      intent: String(j.intent || "").slice(0, 120),
      name: String(j.name || "").slice(0, 60),
      budget: String(j.budget || "").slice(0, 60),
      timeline: String(j.timeline || "").slice(0, 60),
      score,
      status: ["cold", "warm", "hot"].includes(st) ? st : (score >= 70 ? "hot" : score >= 30 ? "warm" : "cold"),
      reason: String(j.reason || "AI call analysis").slice(0, 100),
      callbackRequested: j.callback_requested === true,
      callbackTime: String(j.callback_time || "").slice(0, 60),
      nextAction: String(j.next_action || "Follow up on WhatsApp").slice(0, 200),
      followupHours: clamp(j.followup_in_hours || (score >= 70 ? 4 : score >= 30 ? 24 : 72), 1, 168),
    };
  } catch (e) {
    console.warn("analyseAiCall GPT error:", e.message);
    return heuristic();
  }
}


// ═══════════════════════════════════════════════════════════════
//  META CONVERSIONS API — helpers
//  Talks to the separate TECH172 CAPI worker. Secret: env.CAPI_BACKEND_API_KEY (Cloudflare secret; must equal
//  BACKEND_API_KEY on the CAPI worker). Optional: CAPI_DRY_RUN (see capiDryRun). Nothing here touches WhatsApp
//  messaging, and message contents are never sent to Meta.
// ═══════════════════════════════════════════════════════════════
// The destination is deliberately NOT configurable: a mistyped variable could otherwise send the secret elsewhere.
const CAPI_ENDPOINT   = "https://tech172-capi.tech172.workers.dev";
const CAPI_EVENT_URL  = CAPI_ENDPOINT + "/backend/event";
const CAPI_HEALTH_URL = CAPI_ENDPOINT + "/";      // GET / → JSON incl. test_mode (used only by /capi/test)
const CAPI_MAX_ATTEMPTS         = 12;             // hourly retries ≈ half a day
const CAPI_MIN_AI_SCORE         = 70;             // floor for QualifiedLead; configuration can raise it, never lower it
const CAPI_MIN_USER_MESSAGES    = 2;              // a one-message chat (often a pre-filled website text) is never "qualified"
const CAPI_MAX_LEAD_AGE_DAYS    = 14;             // never report old leads (bulk re-scoring cannot create stale conversions)
const CAPI_STALE_MINUTES        = 10;             // a send stuck this long has an unknown outcome
const CAPI_MIN_DASHBOARD_KEY_LEN = 24;
// Contract with the CAPI worker: T172- + exactly 6 characters from A-Z and 2-9.
const CAPI_REF_EXTRACT = /\bT172-[A-Z2-9]{6}\b/i; // finds one in free text (phone keyboards may lowercase it) …
const CAPI_REF_STRICT  = /^T172-[A-Z2-9]{6}$/;    // … and the value we store and send must match this exactly (uppercase)
let _capiSchemaReady = false;

const capiEnabled = env => typeof env.CAPI_BACKEND_API_KEY === "string" && env.CAPI_BACKEND_API_KEY.trim() !== "";
// Fail-safe dry run: ANY non-empty value switches it ON, except an explicit false/0/off/no. A typo such as
// "ture" therefore stays in dry-run instead of silently going live. To go live, delete the variable or set it to false.
const capiDryRun = env => { const v = String(env.CAPI_DRY_RUN ?? "").trim().toLowerCase(); return v !== "" && !["false", "0", "off", "no"].includes(v); };

function safeEqual(a, b) {                        // constant-time string compare
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0, n = Math.max(a.length, b.length); i < n; i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
async function secretFingerprint(secret) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(secret)));
  return [...new Uint8Array(h)].slice(0, 4).map(x => x.toString(16).padStart(2, "0")).join("");
}

// Creates capi_events and contacts.capi_ref only if missing. Never touches existing rows.
async function ensureCapiSchema(env) {
  if (_capiSchemaReady) return;
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS capi_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    dedupe_key TEXT UNIQUE NOT NULL,
    event_name TEXT NOT NULL,
    phone TEXT,
    payload TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    attempts INTEGER NOT NULL DEFAULT 0,
    http_status INTEGER,
    error TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    sent_at DATETIME
  )`).run();
  await env.DB.prepare(`CREATE INDEX IF NOT EXISTS idx_capi_events_status ON capi_events(status)`).run();
  const cols = (await env.DB.prepare(`PRAGMA table_info(contacts)`).all()).results || [];
  if (!cols.some(c => c.name === "capi_ref")) {                     // only alter when the column is really missing
    try { await env.DB.prepare(`ALTER TABLE contacts ADD COLUMN capi_ref TEXT`).run(); }
    catch (e) { if (!/duplicate column/i.test(String(e.message))) throw e; }   // another instance added it first
  }
  _capiSchemaReady = true;
}

// Save the website reference from an incoming message. Set once, never overwritten, validated against the contract.
// Does nothing at all (no database access) unless the feature is enabled and the text contains a valid reference.
async function captureCapiRef(env, phone, text) {
  if (!capiEnabled(env)) return;
  const m = String(text || "").match(CAPI_REF_EXTRACT);
  if (!m) return;
  const ref = m[0].toUpperCase();
  if (!CAPI_REF_STRICT.test(ref)) return;
  await ensureCapiSchema(env);
  await env.DB.prepare(`UPDATE contacts SET capi_ref=?1 WHERE phone=?2 AND (capi_ref IS NULL OR capi_ref='')`).bind(ref, phone).run();
}

// Called (via ctx.waitUntil) when the AI rates a lead HOT. Eligible only if: the prospect has sent
// >= CAPI_MIN_USER_MESSAGES messages, the contact is recent, and none was reported before (once per contact, ever).
async function reportQualifiedLead(env, phone) {
  try {
    if (!capiEnabled(env)) return;                       // feature stays off until the secret is set
    await ensureCapiSchema(env);
    const row = await env.DB.prepare(
      `SELECT capi_ref, (created_at >= datetime('now', ?2)) AS recent,
              (SELECT COUNT(*) FROM messages WHERE phone=?1 AND direction='incoming') AS n
       FROM contacts WHERE phone=?1`
    ).bind(phone, `-${CAPI_MAX_LEAD_AGE_DAYS} days`).first();
    if (!row || !row.recent || (row.n || 0) < CAPI_MIN_USER_MESSAGES) return;   // not eligible (yet)
    await sendCapiEvent(env, { eventName: "QualifiedLead", dedupeKey: "qualified:" + phone, phone, ref: row.capi_ref || null });
  } catch (e) { console.warn("CAPI QualifiedLead error:", e.message); }
}

// Idempotent: the UNIQUE dedupe_key row is written first, so retries / duplicate webhooks cannot double-send.
async function sendCapiEvent(env, { eventName, dedupeKey, phone, ref, customData }) {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  if (digits.length < 8 || digits.length > 15) { console.warn(`CAPI ${eventName}: skipped (invalid phone)`); return { status: "skipped" }; }
  if (ref && !CAPI_REF_STRICT.test(String(ref))) { console.warn(`CAPI ${eventName}: stored reference is invalid, sending phone only`); ref = null; }
  const payload = { event_name: eventName, user_data: { phone: "+" + digits } };
  if (ref) payload.ref = ref;
  if (customData) payload.custom_data = customData;
  if (capiDryRun(env)) { console.log(`[CAPI dry-run] ${eventName} would be sent (ref: ${ref ? "yes" : "no"})`); return { status: "dry_run" }; }
  await ensureCapiSchema(env);
  const ins = await env.DB.prepare(`INSERT OR IGNORE INTO capi_events (dedupe_key, event_name, phone, payload) VALUES (?1,?2,?3,?4)`)
    .bind(dedupeKey, eventName, digits, JSON.stringify(payload)).run();
  if (!ins.meta?.changes) { console.log(`CAPI ${eventName}: duplicate ignored`); return { status: "duplicate" }; }
  return attemptCapiSend(env, ins.meta.last_row_id);
}

// One send attempt. Outcomes:
//   sent     → CAPI worker accepted it.
//   failed   → the response PROVES it was not processed (401/403 auth, 429 rate limit, 503 unavailable) → safe to retry.
//   rejected → permanent client error (e.g. 400 bad payload) → never retried.
//   unknown  → timeout / network error / 500 / 502 / 504: Meta may already have it → NEVER auto-resent (no duplicates).
async function attemptCapiSend(env, id) {
  if (capiDryRun(env) || !capiEnabled(env)) return { status: "disabled" };   // defence in depth: dry-run can never reach fetch()
  // Atomic claim: only one sender can ever hold a row, so overlapping webhooks/cron runs cannot double-send.
  const claim = await env.DB.prepare(
    `UPDATE capi_events SET status='sending', attempts=attempts+1, updated_at=CURRENT_TIMESTAMP WHERE id=?1 AND status IN ('pending','failed')`
  ).bind(id).run();
  if (!claim.meta?.changes) return { status: "busy" };
  const row = await env.DB.prepare(`SELECT event_name, payload FROM capi_events WHERE id=?1`).bind(id).first();
  let status = "unknown", http = 0, err = null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch(CAPI_EVENT_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.CAPI_BACKEND_API_KEY}`, "Content-Type": "application/json" },
      body: row.payload,
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    http = r.status;
    if (r.ok) status = "sent";
    else {
      let msg = ""; try { const d = await r.json(); msg = String(d?.error?.message || d?.error || d?.message || ""); } catch {}
      err = (msg || `HTTP ${r.status}`).slice(0, 160);
      if ([401, 403, 429, 503].includes(r.status)) status = "failed";
      else if (r.status >= 400 && r.status < 500 && r.status !== 408) status = "rejected";
      else status = "unknown";
    }
  } catch (e) { err = e.name === "AbortError" ? "timeout (outcome unknown)" : "network error (outcome unknown)"; }
  await env.DB.prepare(
    `UPDATE capi_events SET status=?1, http_status=?2, error=?3, updated_at=CURRENT_TIMESTAMP, sent_at=CASE WHEN ?1='sent' THEN CURRENT_TIMESTAMP ELSE sent_at END WHERE id=?4`
  ).bind(status, http || null, err, id).run();
  console.log(`CAPI ${row.event_name}: ${status} (http ${http || "-"})`);   // no phone, no keys, no message text
  return { status };
}

async function retryFailedCapiEvents(env) {
  if (!capiEnabled(env) || capiDryRun(env)) return;
  await ensureCapiSchema(env);
  // A send that never finished has an unknown outcome — flag it for a human, never auto-resend it.
  await env.DB.prepare(
    `UPDATE capi_events SET status='unknown', error='interrupted mid-send (outcome unknown)', updated_at=CURRENT_TIMESTAMP
     WHERE status IN ('pending','sending') AND updated_at < datetime('now', ?1)`
  ).bind(`-${CAPI_STALE_MINUTES} minutes`).run();
  const { results } = await env.DB.prepare(
    `SELECT id FROM capi_events WHERE status='failed' AND attempts < ?1 AND created_at > datetime('now','-48 hours') ORDER BY id LIMIT 20`
  ).bind(CAPI_MAX_ATTEMPTS).all();
  for (const r of results || []) await attemptCapiSend(env, r.id);
}


// ═══════════════════════════════════════════════════════════════
//  Plain-English description of a Meta Graph API error (used by /templates and /diagnostics)
// ═══════════════════════════════════════════════════════════════
function describeMetaError(err, http) {
  const code = err?.code ?? null, sub = err?.error_subcode ?? null;
  const raw = String(err?.message || "").slice(0, 200);
  let hint;
  if (code === 190) hint = "ACCESS_TOKEN is invalid, expired or revoked. Generate a new system-user token and update ACCESS_TOKEN.";
  else if (code === 100 && (sub === 33 || /does not exist|missing permissions/i.test(raw))) hint = "WABA_ID is not a WhatsApp Business Account this token can access. In WhatsApp Manager, the asset_id in the page URL for your account is the WABA ID (the ID of a billing \"Messaging account\" is NOT a WABA ID). Also check the system user has that WhatsApp account assigned.";
  else if ([10, 200, 299].includes(code) || sub === 2018028) hint = "The token is not allowed to read this account. Assign the WhatsApp account to the system user (full control) and include the whatsapp_business_management permission.";
  else if ([4, 17, 32, 613, 80007].includes(code)) hint = "Meta is rate-limiting requests. Wait a minute and try again.";
  else if (http >= 500) hint = "Meta had a temporary problem. Try again shortly.";
  else hint = "See the Meta error code in this message.";
  const label = code != null ? `code ${code}${sub ? "/" + sub : ""}` : `HTTP ${http}`;
  return { code, subcode: sub, message: `Meta API error (${label}): ${raw || "no details"}`, hint };
}
