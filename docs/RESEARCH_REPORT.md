# Geeta AI — Phase 0 Research Report (`RESEARCH_REPORT.md`)

> **Document status:** v1.0 | Phase 0 Research Complete (Pre-Engineering) | **Author:** Neon (Phase 0 Research Agent) | **Date:** 2026-12-24  
> **Baseline preserved:** Supersedes v0.1 Draft baseline (`Status: Not started. No competitor or source claims verified.`). All original baseline metadata and the Evidence Register schema are preserved and populated below.  
> **Scope boundary:** Pre-engineering research and product intelligence only. No application code, infrastructure provisioning, paid service enrollment, or specification overwrites were performed.

---

## 1. Executive Summary

Geeta AI can be built and operated on a **USD 0.00 / INR 0 recurring budget** from local development through an initial public MVP of up to **~120–155 Daily Active Users (DAU)** (at 3 conversation turns/DAU/day) using a **Cloudflare-Native Hybrid RAG** architecture (**Option B**): React + TypeScript + Vite + Tailwind CSS + shadcn/ui served via **Cloudflare Workers Static Assets** (unlimited free requests), a **Hono** API on **Cloudflare Workers**, **Cloudflare D1** (SQLite + native FTS5 lexical search + lightweight relational verse/concept graph), **Cloudflare Vectorize** (precomputed multilingual embeddings), **Workers AI** (`@cf/qwen/qwen3-30b-a3b-fp8` or `@cf/google/gemma-4-26b-a4b-it` behind a provider-independent adapter), and **Cloudflare Turnstile** (unlimited free challenges). At **1,000 DAU** (3,000 turns/day), projected monthly operating cost is **USD 23.14/month** (Qwen3-30B-A3B) to **USD 28.79/month** (Gemma-4-26B), including the USD 5.00/month Workers Paid base plan.

Four high-impact findings reshape Geeta AI's pre-engineering roadmap before **G0/G1** sign-off:

1. **Corpus licensing is the primary engineering blocker, not infrastructure.** Popular GitHub repositories (`gita/gita`, `vedicscriptures/bhagavad-gita-data`) bundle modern translations and commentaries (Gambhirananda, Adidevananda, Prabhupada, Chinmayananda, Ramsukhdas) that remain under active copyright in India (life + 60 years under the Copyright Act, 1957) and/or globally, despite permissive or GPL-3.0 code licenses on the repositories themselves. **No verified public-domain Hindi Bhagavad Gita translation was confirmed during Phase 0**, creating an immediate corpus-acquisition dependency for Hindi/Hinglish UI and grounded translations.
2. **Market differentiation lies in verifiable, non-divine, multi-tradition spiritual guidance.** Existing Bhagavad Gita AI apps frequently impersonate Lord Krishna ("Ask Krishna AI", historical GitaGPT variants), hallucinate verse citations, lock behind aggressive paywalls/ads, or collect extensive telemetry. Adopting a **Contemporary Editorial + restrained Indian aesthetic**, **strict non-divine framing**, **immutable verified verse layers**, **multi-tradition commentary separation**, and **guest-first zero-PII privacy** directly addresses every observable market failure.
3. **India's Digital Personal Data Protection (DPDP) Rules, 2025/2026 make a guest-first, zero-PII MVP a major compliance advantage.** Full corporate compliance and penalties begin **May 13, 2027** (Phase III), including mandatory verifiable parental consent for users under 18 (Rule 10 / Section 9) and up to INR 200–250 crore penalties for safeguard/breach/child-data violations. Shipping MVP as **ephemeral guest-first** (no accounts, no server-side chat logs, local browser storage only if user opts in, AI Gateway payload logging and private-chat caching **disabled**) minimizes personal-data fiduciary exposure.
4. **Existing specifications contain four concrete architectural conflicts** that must be reconciled before engineering starts: Next.js/PostgreSQL/Supabase in `TRD.md` vs. Cloudflare-first Workers/D1; `STATUS.md` claiming no repository exists while `imjarvissingh/geeta-ai` is live; guest-first privacy in `PRIVACY_AND_SECURITY.md` vs. `owner_id`/RLS assumptions in `API_CONTRACT.md` and `DATA_MODEL.md`; and sub-2-second streaming TTFT in `TRD.md` vs. pre-render citation validation in `API_CONTRACT.md`.

---

## 2. Existing Project Assessment

### 2.1 Discovery Scope and Access Verification

- **Google Drive documentation folder** (`[internal planning folder omitted from public repository]`): Inspected all **30 Markdown files** (all v0.1 Draft/baseline, dated `2026-12-24`, sizes 367–1,713 bytes).
- **GitHub repository** (`https://github.com/imjarvissingh/geeta-ai`): Inspected directly on `2026-12-24`. Repository is **Public**, contains **1 commit** with `.gitignore` and `README.md` (`# geeta-ai`), 0 stars, 0 forks, no repository description, no `LICENSE`, and no CI workflows.
- **Cloudflare account (`Voidjarvis`)**: **Blocker recorded.** No authorized Cloudflare CLI/MCP connector was available in the research environment; therefore, live account-level inspection could not be executed. All Cloudflare service limits, pricing, and billing prerequisites were verified directly against official Cloudflare documentation updated December 2026.
- **Drive in-place write limitation**: **Blocker recorded.** Available Google Drive tools support reading all files and updating metadata (`title`/`parentId`), but do not support overwriting the body of an existing `.md` file without creating a duplicate file. Per strict non-duplication instructions, this complete `RESEARCH_REPORT.md` is delivered as a standalone Markdown file ready for direct replacement in Drive and commit to Git once repository governance is initialized.

### 2.2 Confirmed Requirements vs. Unverified Assumptions

| Category | Verified / Confirmed from Docs | Unverified Assumptions / Open Decisions |
| :--- | :--- | :--- |
| **Knowledge Scope** | `ADR-001` Option B: Bhagavad Gita + authentic traditional commentaries. Other scriptures and clinical/medical advice are strictly out of scope. | Specific commentary editions and translators not yet cleared for copyright or redistribution. |
| **Product & Languages** | Responsive web/PWA; English, Hindi, and Hinglish proposed; contextual, compassionate, scripturally grounded guidance. | Exact Hindi/Hinglish scriptural translation source; whether Hinglish is user-input-only or also rendered in curated UI copy. |
| **Governance & Repo** | Public GitHub repo (`imjarvissingh/geeta-ai`); "Do not begin engineering until G0 gate. Once repository exists, keep Git canonical." (`README.md`). | All 30 docs currently live only in Google Drive; Git is not yet synchronized with canonical specs. |
| **Budget & Hosting** | Near-zero recurring infrastructure budget; Cloudflare-first wherever technically and economically appropriate; no paid services without explicit authorization. | Whether `Voidjarvis` Cloudflare account already has a payment method attached (R2 requires one; Workers/D1/Workers AI/Vectorize Free do not). |
| **Safety & Privacy** | Non-divine persona; no clinical therapy; deterministic crisis escalation; guest chat preferred where feasible (`PRIVACY_AND_SECURITY.md`, `SAFETY_AND_ESCALATION.md`). | Age eligibility (18+ vs. under-18 under India DPDP Rule 10) remains explicitly unresolved in `PRD.md` and `RISKS_AND_OPEN_QUESTIONS.md`. |
| **Evaluation Targets** | Provisional targets in `EVALUATION.md`: 100% citation resolution, 0 critical safety failures, >=90% human relevance, recall@5 >=90%, >=150 synthetic cases. | No benchmark dataset, scoring rubric weights, or domain-expert reviewer assigned yet. |

### 2.3 Documentation Inconsistencies, Gaps, and Blockers

1. **Stack Conflict (`TRD.md` vs. Phase 0 Mandate):** `TRD.md` proposes `TypeScript/Next.js, PostgreSQL with vector and lexical retrieval, managed hosting; Supabase/Vercel are candidates`, directly conflicting with the Cloudflare-first evaluation brief (`React + Vite + Tailwind + shadcn/ui + Workers Static Assets + Hono + D1 + Workers AI + Vectorize + AI Gateway + Turnstile`).
2. **Repository State Mismatch (`STATUS.md` vs. GitHub):** `STATUS.md` states *"No repository, deployment, dataset or agent run verified"*, whereas `https://github.com/imjarvissingh/geeta-ai` is now created (1 commit).
3. **Guest-First vs. Auth/RLS Architecture Mismatch (`PRIVACY_AND_SECURITY.md` vs. `API_CONTRACT.md` & `DATA_MODEL.md`):** `PRIVACY_AND_SECURITY.md` recommends ephemeral guest chat and opt-in history, whereas `API_CONTRACT.md` and `DATA_MODEL.md` assume `owner_id`, `GET /api/conversations`, `DELETE /api/account`, and database row-level security (RLS) — which SQLite/D1 does not natively provide.
4. **Streaming Latency vs. Citation Verification Tension (`TRD.md` vs. `API_CONTRACT.md`):** `TRD.md` targets first visible feedback within 2 seconds and 95% of ordinary responses within 12 seconds, while `API_CONTRACT.md` requires that the streaming protocol *"prevent unverified claims from rendering."* Pure post-hoc buffering breaks the 2-second TTFT goal unless a **two-stage grounded streaming protocol** is adopted (emit verified verse cards immediately upon retrieval, then stream constrained guidance with strict verse-ID allowlist validation).
5. **Missing Operational Specifications:** No quota-exhaustion UX (`UX_SPEC.md`), no concrete hard-cap budget policy (`COST_MODEL.md`), no DPDP age-gate/consent design (`PRIVACY_AND_SECURITY.md`), and no corpus ingestion license gate (`CORPUS_AND_LICENSING.md` confirms *"No source acquired, license validated or commentary selected"*).

### 2.4 Documentation Relationship Map (30 Google Drive Files)

| Cluster | Files Mapped | Primary Downstream Dependencies |
| :--- | :--- | :--- |
| **Governance & Control** | `README.md`, `STATUS.md`, `AGENTS.md`, `HANDOFF.md`, `ADR_LOG.md`, `RISKS_AND_OPEN_QUESTIONS.md` | Governs G0/G1 gates, agent handoffs (ChatGPT, Neon, Claude Code, Codex, Hydrogen, Grok), and canonical Git sync. |
| **Product & UX** | `VISION.md`, `PRD.md`, `UX_SPEC.md`, `RESEARCH_PLAN.md`, `RESEARCH_REPORT.md` | Drives MVP scope, user journey, multilingual UI, accessibility, and feedback flows. |
| **Corpus & Knowledge** | `CORPUS_AND_LICENSING.md`, `KNOWLEDGE_GRAPH.md`, `DATA_MODEL.md` | Governs verse/commentary schema, legal clearance, 700 vs. 701 numbering, and concept-to-verse edges. |
| **Architecture & API** | `TRD.md`, `ARCHITECTURE.md`, `API_CONTRACT.md`, `COST_MODEL.md` | Must be rewritten to Cloudflare-native Option B (or finalized ADR) before engineering starts. |
| **AI, Safety & Eval** | `AI_BEHAVIOR.md`, `SAFETY_AND_ESCALATION.md`, `EVALUATION.md`, `PRIVACY_AND_SECURITY.md` | Controls system prompt boundaries, crisis routing (Tele-MANAS), citation verification, and DPDP compliance. |
| **Delivery & Operations** | Remaining operational/checklist specs in the 30-file Drive folder (testing, deployment, contributor/process drafts) | Dependent on G1 architecture freeze and GitHub Actions CI setup. |

### 2.5 Preserved Baseline Evidence Register (Populated)

| ID | URL / Edition | Date | Observation | Limitation | Requirement Impact |
| :--- | :--- | :--- | :--- | :--- | :--- |
| EV-01 | `https://github.com/imjarvissingh/geeta-ai` | 2026-12-24 | Public repo exists (1 commit: `.gitignore`, `README.md`), no license or specs yet. | Empty of specs/code. | Update `STATUS.md`; migrate 30 Drive docs to Git post-G0. |
| EV-02 | `https://developers.cloudflare.com/workers/platform/pricing/` | 2026-12-24 | Workers Free: 100k req/day; Static Assets unlimited free; D1 Free: 5M reads/day, 500 MB/DB; Paid base USD 5/mo. | Free limits reset 00:00 UTC with hard errors (no auto-bill). | Enables USD 0 MVP hosting; requires graceful quota UX (`UX_SPEC.md`). |
| EV-03 | `https://developers.cloudflare.com/workers-ai/platform/pricing/` | 2026-12-24 | Workers AI Free: 10,000 Neurons/day; `qwen3-30b-a3b-fp8` ~21.2 N/turn; `gemma-4-26b-a4b-it` ~26.9 N/turn; zero data retention default. | Daily 10k Neuron cap exhausts at ~123–157 DAU (3 turns/day). | Validates Option B up to ~150 DAU free; dictates `COST_MODEL.md`. |
| EV-04 | `https://github.com/vedicscriptures/bhagavad-gita-data` | 2026-12-24 | GPL-3.0 repo with 700/701 verses and 22 authors; README warns to check original edition terms. | Modern translations (Gambhirananda, Prabhupada, Ramsukhdas, etc.) remain copyrighted. | Blocks direct ingestion of modern translations (`CORPUS_AND_LICENSING.md`). |
| EV-05 | `https://www.houseof.faith/bible-ai-accuracy-benchmark-2026` | 2026-12-24 | Cross-faith 5-pillar benchmark: immutable public-domain text, neutrality, deterministic 988/911 crisis routing, RLS isolation, non-divine framing. | Christian scripture domain (architectural pattern transferable). | Establishes verifiable engineering standard for `AI_BEHAVIOR.md` & `EVALUATION.md`. |
| EV-06 | `https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190655` | 2026-12-24 | India DPDP Rules 2025 notified Nov 2025 (amended Oct 2026); Phase III compliance starts May 13, 2027; Rule 10 requires verifiable parental consent for <18. | Legal interpretation requires qualified Indian counsel. | Mandates guest-first zero-PII MVP and explicit age-eligibility policy (`PRIVACY_AND_SECURITY.md`). |

---

## 3. Competitor Analysis Matrix

Ten real-world products were investigated across Bhagavad Gita chatbots, Krishna-inspired apps, spiritual guidance platforms, open-source religious RAG projects, cross-faith scripture benchmarks, and AI reflection/journaling apps. **Directly observed/verified attributes** are distinguished from **marketing claims**.

| Product & Primary URL | Category & Positioning | Target Audience | Auth & Pricing / Limits | Scripture Citation & Commentary Transparency | Multilingual & Mobile UX | Emotional Safety & Privacy | Observable Strengths & Weaknesses |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. BhagavadGita.com / .io + GitaGPT** (Ved Vyas Foundation) `bhagavadgita.com` | Non-profit scripture library + AI companion (`GitaGPT`). | Global Hindu readers, students, seekers. | App free, no ads; **sign-in required** for GitaGPT (observed). | Website hosts 20+ scholar commentaries; Android app uses Swami Mukundananda (with permission). Open-source repos (`github.com/gita/*`). | 7 app languages; 500K+ Android downloads (4.8★ observed on Play Store). | Non-profit ethos; low dark-pattern pressure. | **Strength:** Trusted brand, clean reader, no ads. **Weakness:** AI gated behind login; repo data mixes unclearly licensed modern translations. |
| **2. GitaGPT (Independent Web Clones)** `gitagpt.in` / `gitagpt.org` | Krishna-persona Q&A chatbot ("Ask Krishna"). | Casual Indian & diaspora web visitors (~61% India, ~39% US traffic reported). | Freemium historically (INR 0 / 199 / 499 reported); quick web entry. | Frequently cites verses without verifying exact edition or separating commentary from AI prose (reported in 2026 reviews). | English/Hindi/Hinglish prompts supported (variable quality). | **Critical weakness:** Historically criticized (Rest of World, Devdutt Pattanaik) for Krishna impersonation, hallucinated citations, and unsafe advice on violence. | **Strength:** Frictionless web discovery. **Weakness:** High bounce rate (~65%, ~14s avg session reported), low trust, unsafe persona. |
| **3. Vedapath** `vedapath.app` | Multi-scripture AI & gamified spiritual super-app (90+ texts). | Broad spiritual & study audience. | Freemium with "Mudras" currency / Gold (USD 4.99/wk or USD 99.99/yr US App Store observed). | Claims "Scholar Mode" (sandhi/word-by-word) and 90+ texts (marketing claim); commentary licensing opaque. | Claims 31+ languages; mobile-first with Shloka Reels & comics. | **Privacy concern:** Play Store Data Safety discloses collection & 3rd-party sharing of personal, financial, and device IDs (observed). | **Strength:** Rich study tools and breadth. **Weakness:** Expensive subscription, gamified engagement loops, heavy telemetry. |
| **4. Hindu AI** `hinduai.app` | Daily Hindu guidance, Panchang/Kundli + Gita AI Q&A. | Indian & diaspora daily practitioners. | Freemium (Adhyāyī free; Sādhak/Ārya paid tiers observed). | Cites chapter/verse in Q&A; 1-min Sanskrit audio + Hindi explanations (Ch. 1–9 noted on site). | English, Hindi, Hinglish across web/iOS/Android. | Standard commercial app; bundles astrology/Kundli alongside scripture. | **Strength:** Good Hinglish accessibility and short audio. **Weakness:** Partial Gita audio coverage, diluted focus with astrology, paywalled tiers. |
| **5. Ask Krishna AI** (HNIX Innovations) Play Store `com.hnix.bhagavad_gita_ai` | Conversational Krishna-persona Android app. | Devotional Android users seeking comfort (33K installs, 4.71★ observed Dec 2026). | Free with IAP; Android-only. | User reviews note it sometimes "just gives paras from Gita"; no transparent multi-tradition commentary layer. | Multilingual Android UI. | **Critical weakness:** Explicit **divine impersonation** ("felt like talking to Shri Krishna"); some users flag it as "disrespect towards religion." | **Strength:** High emotional resonance for devotional users. **Weakness:** Encourages parasocial/divine dependency; Android-only. |
| **6. JKYog Bhagavad Gita – Krishna Bhakti** | Single-tradition devotional app + "Ask Swamiji" AI. | Followers of Swami Mukundananda / Bhakti tradition. | Free, no ads (observed). | Single-tradition commentary (Swami Mukundananda) clearly attributed. | 8 languages; iOS/Android; virtual temple & quizzes. | Clean non-profit experience; no multi-tradition balance. | **Strength:** Authentic, respectful, zero-ad UX. **Weakness:** Single-school perspective only; mobile app silo, not open-source web RAG. |
| **7. Srimad Gita AI** | ISKCON-aligned Gita AI chatbot. | Devotees & learners. | Free with ads; AI features paywalled (reported Mar 2026). | Single-tradition (ISKCON) alignment. | Mobile/online-only. | Ad-supported free tier; requires constant internet. | **Strength:** Clear lineage alignment. **Weakness:** Paywalled AI, ad clutter, single-school framing. |
| **8. GitaViśva** `github.com/HimanshuMohanty-Git24/gitaviswa` | Open-source 3D Knowledge Graph + BYOK GraphRAG companion. | Developers, researchers, curious readers. | Free, open-source (Next.js + Vercel); requires user's own Groq API key (BYOK) for AI. | 857 nodes / 5,350 edges (18 Ch., 701 verses, 67 Sanskrit concepts, 33 emotions, 22 dilemmas); 20 commentaries from 6 traditions. | Web-based, offline-capable graph; high visual complexity on mobile. | Privacy-friendly via BYOK, no account required. **Licensing risk:** pulls upstream `vedicscriptures` commentaries without cleared rights. | **Strength:** Proves Gita fits a compact, rich knowledge graph. **Weakness:** BYOK blocks mainstream users; 3D graph is noisy for distressed users; unverified commentary copyright. |
| **9. HouseOf.Faith / Bible Chat** `houseof.faith` | Cross-faith benchmark for accurate, safe scripture AI. | Christian seekers & evaluators. | Paid (USD 49.99/yr after 7-day trial observed). | **Gold-standard architecture:** immutable public-domain scripture layer, denominational neutrality, exact verse verification. | Responsive web/mobile. | **Gold-standard safety:** deterministic 988/911 crisis routing, per-user RLS journal isolation, explicit non-divine framing. | **Strength:** Best-in-class safety & grounding architecture. **Weakness:** Paid subscription; different scripture domain. |
| **10. Reflection.app & Rosebud** `reflection.app` | Privacy-first AI journaling & Socratic reflection apps. | Self-reflection & mental-wellness seekers. | Freemium (Rosebud ~USD 5.83/mo annual; Reflection free tier + paid). | N/A (non-scriptural); useful UX benchmark for guided reflection prompts. | Clean editorial web/mobile typography. | Reflection commits to **"No AI training even on free tier"**, AES-256, Private Entry toggle, JSON/PDF export. Rosebud users note occasional sycophancy. | **Strength:** Calm editorial UX, strong privacy controls, structured reflection prompts. **Weakness:** Non-scriptural; sycophancy risk without deliberate prompting. |

### Key Market Gaps Identified

1. **No open-source, legally cleared, multi-tradition Gita guidance web app exists** that works without BYOK friction or login walls.
2. **Divine impersonation is widespread** across consumer Gita chatbots, creating severe ethical, theological, and emotional-dependency risks.
3. **Citation hallucination and commentary conflation** (blending AI advice with Sanskrit verse meaning or silently adopting one sampradaya) erode user trust.
4. **Privacy and calm UX are neglected**: top mobile apps monetize via ads, streaks/Mudras, or third-party data sharing, which is inappropriate for emotionally vulnerable users.

---

## 4. UX Findings

### 4.1 Visual Direction Assessment

| Visual Direction | Strengths | Risks for Geeta AI | Verdict |
| :--- | :--- | :--- | :--- |
| **1. Minimal Modern Spiritual** | Calm, uncluttered, fast-loading, accessible. | Can feel sterile or indistinguishable from generic wellness/SaaS chatbots. | Strong foundation, lacks subtle scriptural character. |
| **2. Traditional Indian with Restrained Symbolism** | Culturally resonant, warm, familiar to Indian users. | Heavy iconography, saffron/gold overload, or deity portraits risk implying **divine impersonation** or sectarian bias. | Use **only** as restrained accents (warm parchment/sand neutrals, subtle geometric/manuscript hairlines, zero deity avatars). |
| **3. Contemporary Editorial (Scripture-Readability First)** | Treats verses like a respected scholarly book: generous line-height, crisp Devanagari + Latin typography, clean citation cards, zero visual noise. | Can feel overly academic if tone is stiff. | **RECOMMENDED PRIMARY DIRECTION** — blend Contemporary Editorial readability with restrained warm Indian neutral tones (e.g., warm ivory/charcoal dark mode, muted terracotta/indigo accents). |

### 4.2 Core UX Principles for Emotionally Vulnerable Users

- **Guest-first, zero-friction entry:** Users in distress should land directly on a calm, respectful prompt composer with 3–4 gentle starter reflections (e.g., *"Feeling overwhelmed by an uncertain decision"*, *"Struggling with anger or resentment"*) — **no mandatory sign-up wall**.
- **Explicit non-divine, non-clinical framing:** A subtle, clear identity badge (*"AI-assisted guide grounded in the Bhagavad Gita — not a divine voice or medical/clinical advisor"*) visible on onboarding and in the footer.
- **Anti-dependency & anti-dark-pattern design:** Strictly exclude streaks, gamified coins/Mudras, push-notification guilt loops, flattering/sycophantic persona language, or anthropomorphized deity avatars.
- **Structured, scannable response anatomy:**
  1. **Grounded Compassionate Reflection** (2–4 concise paragraphs addressing the user's situation calmly, without toxic positivity or preachiness).
  2. **Verified Scripture Citation Cards** (1–3 cards, each bound to a verified `BG X.Y` ID; collapsed by default to the concise English/Hindi meaning, expandable inline to reveal **Devanagari Sanskrit**, **IAST transliteration**, **attributed translation**, and **attributed traditional commentary tabs** — e.g., Advaita / Vishishtadvaita / Dvaita where cleared).
  3. **Practical Contemplation / Next Step** (1–2 concrete, grounded reflection questions or small real-world actions).
  4. **Optional Follow-Up Chips** (2–3 neutral exploratory follow-ups, e.g., *"Explore another commentary perspective"*, *"How does this apply to my specific conflict?"*).
- **Language handling:** Auto-detect English, Hindi (Devanagari), and Hinglish (Romanized Hindi) on every turn, paired with a visible one-tap language override (`English | हिन्दी | Hinglish`). Load Noto Sans Devanagari + a crisp editorial serif/sans pairing with `>= 16px` base size and generous Devanagari line-height (`1.7+`) to prevent matra clipping.
- **Themes, Accessibility & States:**
  - Light (warm paper) and Dark (deep charcoal, never harsh pure black) modes meeting **WCAG 2.2 AA** (`>= 4.5:1` contrast), full keyboard navigation, screen-reader landmarks, and `prefers-reduced-motion` support.
  - **Streaming state:** Display a calm, non-jarring indicator (*"Reflecting on relevant verses..."*), render verified **Scripture Citation Cards immediately** once retrieval completes (~0.6–1.2s), and stream the guidance prose below.
  - **Offline & Quota-Exhaustion UX:** Because static assets and a compact read-only verse index can be cached via PWA service worker, if Workers AI daily Neurons (10,000/day) are exhausted (HTTP 429/quota error), degrade gracefully to **"Offline / Daily AI Limit Reached — Browse & Search Verified Verses"** with a clear UTC reset timer (`00:00 UTC` / `05:30 IST`) rather than a broken error screen.
  - **Privacy & Deletion Controls:** In guest-first MVP, store optional local conversation history strictly in `localStorage`/`IndexedDB` with a prominent one-tap **"Clear Session"** button and zero server-side chat retention. Include lightweight, non-PII thumbs-up/down + structured issue tags (*"Citation mismatch"*, *"Tone off"*, *"Language issue"*).

### 4.3 Minimal User Journey

```
Discovery (Calm editorial landing, zero login wall, clear AI/non-divine framing)
  -> Onboarding (1-click language choice: EN / HI / Hinglish + optional starter prompt)
  -> User describes their problem (Free-text input, Turnstile invisible check, crisis pre-screen)
  -> Contextual guidance (Staged stream: verified verse cards first, then grounded compassionate response)
  -> Verified scripture references (Expandable Devanagari, IAST, attributed translation & commentary)
  -> Practical reflection (1–2 actionable contemplation prompts)
  -> Optional follow-up (Contextual next turn, commentary comparison, or one-tap session clear)
```

---

## 5. Product Differentiation Strategy

Geeta AI will differentiate on **five verifiable engineering and ethical pillars** that no current open-source or commercial Gita app combines:

1. **Verifiable Citation Integrity (Zero Hallucinated Verses):** Every verse ID (`BG X.Y`) is retrieved from an immutable D1 database, rendered directly from verified text (never regenerated by the LLM), and enforced via strict post-retrieval allowlist validation.
2. **Strict Separation of Layers:** Visual and data-schema separation between (a) Canonical Sanskrit text, (b) Attributed Translation, (c) Attributed Traditional Commentary (multi-school where cleared), and (d) AI Contextual Synthesis.
3. **Ethical Non-Divine & Crisis-Safe Design:** Explicit rejection of Krishna impersonation, combined with a deterministic pre-LLM crisis-detection layer routing Indian users directly to **Tele-MANAS (`14416` / `1-800-891-4416`)** and emergency **112**.
4. **Radical Privacy by Architecture:** Ephemeral guest-first design with zero mandatory sign-up, zero server-side personal chat logging, disabled AI Gateway payload logging, and zero-retention Workers AI inference — built proactively for India's DPDP Rules.
5. **Open-Source, Portfolio-Grade Edge Engineering:** Transparent public GitHub repository with reproducible evals, deterministic RAG pipeline, zero-cost Cloudflare edge deployment, and clean separation of code (`Apache-2.0`) and corpus (`DATA_LICENSE.md`).

---

## 6. Recommended MVP Scope

| Tier | Included / Excluded Capabilities | Rationale |
| :--- | :--- | :--- |
| **MVP (Phase 1 Launch)** | • Guest-first responsive web app / lightweight PWA (no accounts).<br>• English, Hindi, and Hinglish input/output with auto-detect + manual toggle.<br>• Hybrid RAG (D1 FTS5 + Vectorize + lightweight relational concept/verse graph).<br>• Verified Scripture Citation Cards (Devanagari, IAST, cleared public-domain translation, expandable traditional commentary once cleared).<br>• Staged streaming response + strict verse-ID allowlist verification.<br>• Deterministic crisis detection + Tele-MANAS (`14416` / `1-800-891-4416`) escalation banner.<br>• Local-only opt-in session history + one-tap Clear Session.<br>• Light/Dark editorial themes, WCAG 2.2 AA, Turnstile anti-abuse, graceful quota-exhaustion fallback (offline verse search).<br>• Minimal anonymous feedback buttons + automated eval suite (`>= 150` synthetic cases). | Delivers full core value at **USD 0.00/month** up to ~120–155 DAU while eliminating auth/DB privacy liability and scope creep. |
| **Post-MVP (Phase 2+)** | • Optional user accounts & encrypted cross-device saved reflections (only after DPDP Phase III legal review & verifiable age-gating).<br>• Multi-sampradaya side-by-side commentary comparator (Advaita, Vishishtadvaita, Dvaita) once all three PD/licensed translations are verified.<br>• Audio Sanskrit verse recitation (open-licensed recordings).<br>• Curated multi-day guided reflection paths (non-gamified).<br>• Public read-only Verse & Concept Explorer page. | Adds depth without blocking initial launch or triggering premature DPDP/database/storage costs. |
| **Deliberately Excluded** | • **Divine/Krishna impersonation** or first-person deity roleplay.<br>• **Clinical therapy, medical diagnosis, or medication advice.**<br>• **Gamification** (streaks, points/Mudras, badges, push-notification re-engagement).<br>• **Astrology, Kundli, Panchang, or fortune-telling.**<br>• **Ingestion of unverified copyrighted modern translations/commentaries.**<br>• **Cross-user caching of private spiritual conversations.**<br>• **3D knowledge graph UI** (high mobile overhead, distracting for distressed users).<br>• **Social feeds, public forums, or user-to-user messaging.** | Protects emotional safety, scriptural authenticity, legal compliance, and lean engineering focus. |

---

## 7. Scripture Source Registry

**Critical Legal Principle:** The ancient Sanskrit Bhagavad Gita (Mahabharata, Bhishma Parva) and classical Sanskrit commentaries by Adi Shankaracharya (~8th c.), Ramanujacharya (~11th–12th c.), and Madhvacharya (~13th c.) are **public domain**. However, **modern critical editions, modern English/Hindi translations, and modern commentaries carry independent copyright** (India Copyright Act, 1957: author's life + 60 years; US: works published before 1931 are public domain as of 2026). A permissive code license on a GitHub repository does **not** grant copyright clearance for bundled translations.

| Source ID | Source Name & URL | Author / Commentator / Translator | Edition / Pub Info | Orig. / Avail. Languages | Coverage & Format | Provenance & Quality | License / Copyright Status | MVP Viability |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **SRC-01** | **Ved Vyas Foundation (`gita/gita`)** `https://github.com/gita/gita` | Various (Sanskrit + bundled modern translators: Sivananda, Purohit, Chinmayananda, Ramsukhdas, Prabhupada, etc.) | Community JSON/CSV dataset | Sanskrit, English, Hindi | 18 Ch., 700 verses; JSON/CSV | Moderate–High for Sanskrit; **warning:** commit history notes some OpenAI-assisted updates; bundled modern translations lack per-author clearance. | Repo: **The Unlicense**. Underlying modern translations: **Unclear / Copyrighted**. | **Sanskrit Devanagari: Conditional** (cross-verify vs. critical edition). **Bundled translations: BLOCKED.** |
| **SRC-02** | **Vedic Scriptures (`bhagavad-gita-data`)** `https://github.com/vedicscriptures/bhagavad-gita-data` | 22 authors (incl. Shankara, Ramanuja, Madhva Sanskrit; Gambhirananda, Adidevananda, Prabhupada, Ramsukhdas, Chinmayananda, Sivananda, Purohit) | Active repo (Dec 2026 commits) | Sanskrit, IAST, English, Hindi | 18 Ch., 700/701 verses (includes Ch. 13.1 variant); JSON | High structural cleanliness; README explicitly warns: *"Consult the original edition for the terms of each attributed translation or commentary."* | Repo: **GPL-3.0** (copyleft). Modern translations (Gambhirananda d.1988, Adidevananda d.1983, Prabhupada/BBT, Chinmayananda d.1993, Ramsukhdas d.2005): **Copyrighted**. | **BLOCKED for redistribution** (both GPL-3.0 copyleft and active translation copyrights). Reference only for schema design. |
| **SRC-03** | **IIT Kanpur Gita Supersite** `http://www.gitasupersite.iitk.ac.in/` | Multiple classical & modern scholars | Academic web portal | Sanskrit, English, Hindi | 18 Ch., 700 verses; HTML | High scholarly authority. *Access note:* opted out of automated browsing (`URL_FETCH_STATUS_GOOGLE_EXTENDED_OPT_OUT`). | Academic portal; **no permissive open redistribution license** for GitHub mirroring. | **BLOCKED pending written permission.** |
| **SRC-04** | **GRETIL (Göttingen Register of Electronic Texts in Indian Languages)** `https://gretil.sub.uni-goettingen.de/` | Critical academic transcription (BORI / classical Sanskrit) | Academic plain-text/XML | Sanskrit (IAST/Devanagari convertible) | 18 Ch., 700 verses; UTF-8 text | Very high philological accuracy; standard academic reference. | Generally CC-BY / open academic terms; **must verify exact file header** for the specific Bhagavad Gita file before ingestion. | **VIABLE (Primary Sanskrit + IAST candidate)** after file-header verification. |
| **SRC-05** | **Annie Besant Translation (1895)** (Project Gutenberg / Wikisource / Internet Archive) | Annie Besant (1847–1933) | First pub. 1895 (Theosophical Publishing Society) | English | 18 Ch., 700 verses; Text/HTML | Classic readable English; occasional archaic phrasing; requires clean verse-ID alignment. | **Verified Public Domain globally** (US pre-1931; India 1933+60 = 1993; UK/EU 1933+70 = 2003). | **VIABLE FOR MVP (Primary English Translation).** |
| **SRC-06** | **Kashinath Trimbak Telang Translation (1882)** (Sacred Books of the East, Vol. 8) | K. T. Telang (1850–1893) | Oxford Clarendon Press, 1882 | English | 18 Ch., 700 verses; Text/HTML | Scholarly, literal prose translation with classical notes. | **Verified Public Domain globally** (US pre-1931; India 1893+60 = 1953). | **VIABLE FOR MVP (Secondary Scholarly English Translation).** |
| **SRC-07** | **Edwin Arnold (*The Song Celestial*, 1885)** | Sir Edwin Arnold (1832–1904) | 1885 poetic edition | English | 18 Ch., poetic verse | Literary/poetic, not strictly verse-by-verse literal. | **Verified Public Domain globally** (US pre-1931; India 1904+60 = 1964). | **Not recommended for primary RAG** (poetic liberties distort verse alignment). |
| **SRC-08** | **Alladi Mahadeva Sastry — *Bhagavad Gita with Sri Sankaracharya's Commentary* (1897)** | Adi Shankaracharya (commentator); A. Mahadeva Sastry (translator, 1861–1926) | Original 1897 / 1901 Mysore editions | English (translating Sanskrit Advaita Bhashya) | 18 Ch., full Shankara Bhashya; OCR/Digitized | Foundational Advaita Vedanta English translation. Must source from **pre-1927 original scan**, NOT modern re-typeset Samata Books editions with added introductions. | **Public Domain in India (1926+60 = 1986) & US (pre-1931)**. Needs clean OCR proofreading & edition provenance verification. | **VIABLE FOR MVP (Advaita Commentary)** after clean pre-1927 scan/OCR QA. |
| **SRC-09** | **Alkondavilli Govindacharya — *Sri Ramanujacharya's Visishtadvaita-Commentary* (1898)** | Ramanujacharya (commentator); A. Govindacharya (translator) | 1898 Madras edition | English (translating Sanskrit Vishishtadvaita Bhashya) | 18 Ch.; OCR/Digitized | Historic Vishishtadvaita English translation. | US pre-1931 PD; **Indian author death date requires verification** before global redistribution. | **CONDITIONAL (Pending death-date & clean-scan verification).** |
| **SRC-10** | **S. Subba Rau — *Bhagavad-Gita According to Sri Madhvacharya's Bhashyas* (1906)** | Madhvacharya (commentator); S. Subba Rau (translator) | 1906 Madras edition | English (translating Sanskrit Dvaita Bhashyas) | 18 Ch.; OCR/Digitized | Historic Dvaita English translation. | US pre-1931 PD; **Indian author death date requires verification** before global redistribution. | **CONDITIONAL (Pending death-date & clean-scan verification).** |
| **SRC-11** | **Shri Purohit Swami (1935)** | Shri Purohit Swami (1882–1941) | 1935 UK publication | English | 18 Ch., 700 verses | Clear, readable modern-style English. | India PD (1941+60 = 2001), UK PD (1941+70 = 2011); **US copyright status unresolved** (1935 foreign pub subject to URAA restoration rules). | **BLOCKED / UNRESOLVED for US-hosted GitHub** until US status verified. |
| **SRC-12** | **Swami Sivananda (d. 1963)** | Swami Sivananda (1887–1963) | Divine Life Society editions | English | 18 Ch., 700 verses + commentary | Widely read, practical tone. | Entered Indian PD in 2024 (1963+60 = 2023); DLS permits free non-commercial sharing; **US/commercial status unresolved**. | **CONDITIONAL / BLOCKED** for unrestricted MIT/Apache repo redistribution. |
| **SRC-13** | **Public-Domain Hindi Translation (Gap)** | *None verified in Phase 0* | Major Hindi editions (Gita Press / Ramsukhdas d.2005 / H.P. Poddar d.1971) remain copyrighted in India. | Hindi | 18 Ch., 700 verses | **CRITICAL CORPUS GAP.** | Most widely circulated Hindi Gita texts remain under Indian copyright until 2032–2065+. | **UNRESOLVED BLOCKER for Hindi verse text.** |

---

## 8. Licensing Assessment & Minimum Viable MVP Corpus

### 8.1 Licensing Feasibility Matrix

| Rights Dimension | Verified PD (SRC-04*, 05, 06, 08*) | Conditional PD (SRC-09, 10, 12) | Modern Copyrighted / Unclear (SRC-01 trans., 02, 03, 11, 13) |
| :--- | :--- | :--- | :--- |
| **Redistribute in Public GitHub Repo** | **YES** (with edition attribution & `DATA_LICENSE.md`) | **HOLD** until death-date/US-URAA check | **NO (PROHIBITED)** |
| **Index in D1 & Vectorize RAG** | **YES** | **HOLD** | **NO (PROHIBITED)** |
| **Quote Verbatim in Generated Responses** | **YES** | **HOLD** | **NO (PROHIBITED)** |
| **Commercial / Derivative Compatibility** | **YES** | **UNCLEAR** | **NO** |

*\*SRC-04 (GRETIL) requires checking the exact file-header CC-BY terms; SRC-08 (Sastry 1897) requires using a verified pre-1927 public-domain scan without modern publisher additions.*

### 8.2 Recommended Minimum Viable MVP Corpus

1. **Canonical Sanskrit Layer:** Verified 700-verse Devanagari + IAST text from **GRETIL (SRC-04)** cross-checked against critical edition numbering, explicitly tracking the **700 vs. 701 verse edition variant** (Chapter 13, Verse 1 *arjuna uvāca* present in some recensions and absent in Shankara's 700-verse canonical numbering) via a `canonical_id` (`BG_13_01`) + `variant_flag` metadata field.
2. **Verified English Translation Layer:** **Annie Besant (1895, SRC-05)** as primary accessible English translation + **K. T. Telang (1882, SRC-06)** as secondary literal scholarly cross-reference.
3. **Verified Traditional Commentary Layer (MVP):** **Alladi Mahadeva Sastry's 1897 English translation of Adi Shankaracharya's Bhashya (SRC-08)** (after pre-1927 scan QA), with explicit UI labeling (*"Advaita Vedanta tradition — Adi Shankaracharya, trans. A. Mahadeva Sastry, 1897"*) so one philosophical school is **never** presented as the sole interpretation. Prioritize verifying **SRC-09 (Ramanuja)** and **SRC-10 (Madhva)** death dates for Phase 1.5/Phase 2 to achieve full three-acharya balance.
4. **Resolving the Hindi Corpus Gap (Action Required Before Hindi Verse Launch):** Three lawful paths exist:
   - **Path 1 (Fastest lawful MVP):** Ship Hindi/Hinglish **conversational guidance** grounded in the verified Sanskrit + English PD corpus, displaying original **Devanagari Sanskrit** + clearly labeled AI-assisted Hindi rendering of the retrieved English PD meaning (explicitly marked *"AI-assisted Hindi rendering — not a traditional Hindi translation"*), until a cleared Hindi edition is acquired.
   - **Path 2 (Best long-term):** Locate and verify a pre-1965 public-domain Hindi Gita translation (author deceased before 1966) from Internet Archive/digital libraries, or request a written open license from a non-profit trust.
   - **Path 3 (Community open-source):** Author an original CC-BY-4.0 Hindi verse translation reviewed by a qualified Sanskrit/Gita scholar.

---

## 9. Cloudflare Feasibility Assessment

All figures below are verified directly from official Cloudflare documentation updated **December 2026**. *(Note: Live inspection of the `Voidjarvis` Cloudflare account was blocked due to no Cloudflare connector in this environment and must be checked manually by the project owner.)*

| Service | Free-Tier Quotas & Eligibility | Paid Plan & Overage Pricing | Billing Prereq & Overage Behavior | Technical / Operational Constraints | Suitability for Geeta AI |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Workers Static Assets** | **Unlimited free requests**, zero egress; up to 20,000 files/version; 25 MiB max file. | Included in USD 5/mo Paid (up to 100,000 files/version). | No card needed on Free. | Static frontend SPA/PWA served globally at edge. | **IDEAL** — hosts React + Vite + Tailwind + shadcn/ui + offline verse JSON at USD 0. |
| **Cloudflare Workers** | **100,000 req/day** (resets 00:00 UTC); 10 ms CPU/invocation; 128 MB RAM; 50 subrequests. | **USD 5.00/mo base** (10M req/mo + USD 0.30/M; 30M CPU-ms/mo + USD 0.02/M; up to 5 min CPU). | No card needed on Free. Free overage returns **HTTP 429 / Error 1027** (hard stop, **no surprise bill**). | 10 ms CPU limit on Free is plenty for I/O-bound Hono API + Workers AI fetch (wall-clock wait doesn't count as CPU), but avoid heavy JS parsing in Worker. | **IDEAL** — Hono API fits comfortably inside 10 ms CPU & 128 MB RAM. |
| **Cloudflare D1 (SQLite)** | **5M rows read/day**, 100k rows written/day; **500 MB max/DB** (5 GB total across 10 DBs); **no inactivity pause**. | Included in USD 5/mo Paid (25B reads/mo + USD 0.001/M; 50M writes/mo + USD 1/M; 5 GB + USD 0.75/GB). | No card needed on Free. Hard error on daily cap (00:00 UTC reset). | Native **SQLite FTS5** (BM25) built in. Single-threaded per DB; rows read = rows scanned (indexes mandatory). **No native Postgres RLS** — enforce authz in Hono middleware if accounts are ever added. | **IDEAL** — 700 verses + commentaries + concept graph is **< 25 MB** (< 5% of 500 MB cap). |
| **Workers AI** | **10,000 Neurons/day** (resets 00:00 UTC). Explicit **Zero Data Retention** & **No Training** on standard inference. | 10k Neurons/day free + **USD 0.011 / 1,000 Neurons** beyond cap. | No card needed on Free (hard stop on cap). Certain frontier models (e.g., `kimi-k2.6`, `glm-5.x`, `deepseek-v4-*`) require paid billing method. | Model catalog rotates periodically; must wrap behind a provider-independent adapter. | **IDEAL FOR MVP** — supports ~123–157 DAU free with zero-retention privacy. |
| **Vectorize** | **30M queried dimensions/mo**, **5M stored dimensions**, 100 indexes. | Included in USD 5/mo Paid (50M queried dims/mo + USD 0.01/M; 10M stored + USD 0.05/100M). | No card needed on Free. | Queried dims formula: `(queries + stored_vectors) * dims`. For 2,800 chunks × 1,024 dims = 2.87M stored dims (< 5M free). | **VIABLE & RECOMMENDED** — fits Free tier up to ~290 DAU. |
| **AI Gateway** | Core analytics, rate limiting, fallbacks **FREE** on all plans (10 gateways Free / 20 Paid). | Logs billed via Workers Logs (for accounts after Sep 24, 2026); Guardrails (`llama-guard-3-8b`) billed as Workers AI. | Free core tier. Spend Limits (Jun 2026) return HTTP 429 (best-effort estimate). | **CRITICAL PRIVACY RULE:** Must **disable payload logging** and **disable response caching** on private user chat endpoints to preserve zero-retention privacy. | **CONDITIONAL USE** — use strictly for rate-limiting/provider routing with logging & chat caching OFF. |
| **Cloudflare Turnstile** | **Unlimited free challenges**, 20 widgets, 10 hostnames/widget, **WCAG 2.2 AAA**. | Enterprise only for custom SLAs. | No card needed. | Non-intrusive bot protection for guest-first chat endpoint. | **IDEAL** — essential to protect 10k Neurons/day Free quota from bot abuse. |
| **Cloudflare R2** | 10 GB storage, 1M Class A, 10M Class B ops/mo. | Paid beyond free tier. | **Requires payment method on file even for Free tier.** | Unnecessary for MVP (corpus fits easily in D1 + Static Assets). | **EXCLUDE FROM MVP** (avoids payment-method requirement). |
| **Spend Management & Alerts** | Budget Alerts = informational email only. Spend Management (beta Nov 2026) supports blocking **ONLY for Workers & Durable Objects**. | N/A | **CRITICAL:** Spend Management does **NOT** yet hard-block D1, Workers AI, or Vectorize, and takes ~10 min to propagate. | On **Workers Free plan**, hard daily quotas guarantee USD 0.00 spend automatically. Never upgrade to Workers Paid without explicit owner approval and app-layer daily Neuron counters. | **USE FREE PLAN HARD CAPS** for Phase 1; implement app-layer soft caps before any Paid upgrade. |

---

## 10. Infrastructure Alternatives & Architecture Options

### 10.1 External Alternatives Evaluated

| Provider | Free Tier & Pricing (Dec 2026) | Advantages | Concrete Disadvantages / Blockers for Geeta AI |
| :--- | :--- | :--- | :--- |
| **Supabase** | 500 MB Postgres + pgvector, 50k MAU auth, 5 GB egress. Pro floor: **USD 25/mo**. | Native Postgres RLS + pgvector + built-in Auth. | **Pauses after 7 days of inactivity** (unacceptable for live portfolio/public app); steep USD 25/mo paid cliff vs. Cloudflare USD 5/mo. |
| **Neon PostgreSQL** | 0.5–1 GB/project, 100 CU-hrs/mo, pgvector, scale-to-zero (auto-wakes ~300–500 ms, never pauses). Paid: usage-based (no minimum). | Strong Postgres + pgvector + RLS if relational scale grows later. | Adds cross-network latency from Cloudflare Workers vs. colocated D1; unnecessary complexity for a <25 MB corpus. |
| **Google AI Studio (Gemini API)** | Free tier (`gemini-3.8-flash` ~5 RPM, `gemini-3.5-flash-lite` ~15 RPM). Paid Tier 1 requires USD 5 prepay. | Strong Hindi/Hinglish quality. | **PRIVACY BLOCKER ON FREE TIER:** Free-tier prompts *may be used to improve Google products* — violates `PRIVACY_AND_SECURITY.md` for sensitive spiritual/emotional chats. Paid tier requires payment authorization. |
| **Groq Free Tier** | Hosted open weights (`gpt-oss-20b/120b`, `qwen3.8-27b`), no training default (up to 30-day abuse log). | Very fast inference. | Tight **8,000 TPM / 200,000 TPD** cap (with Dec 2026 tightening reports); frequent model deprecation. Viable only as optional secondary fallback behind adapter. |
| **OpenRouter `:free`** | 20 RPM, 50 RPD (<USD 10 lifetime) or 1,000 RPD (>=USD 10). | Unified API across providers. | Upstream provider data-retention varies; 50 RPD is too low for production MVP. |
| **Ollama (Local Dev)** | Free local execution (Qwen3 / Gemma 3 / Llama 3.2). | **INR 0 / USD 0** unlimited local dev & eval runs with Wrangler local D1. | Dev/CI only; cannot serve public users. |

### 10.2 Architecture Options Comparison

| Dimension | Option A: Minimal Cloudflare-Native (Workers + Static + D1 FTS5 + Workers AI) | Option B: Cloudflare-Native Hybrid RAG (Workers + Static + D1 FTS5/Graph + Vectorize + Workers AI) **[RECOMMENDED]** | Option C: Hybrid Infra (Cloudflare Frontend/API + Neon Postgres/pgvector + External LLM) |
| :--- | :--- | :--- | :--- |
| **Retrieval Quality (EN/HI/Hinglish)** | **Weak on emotional/Hinglish queries:** FTS5 lexical search fails when a user describes feelings (*"mann bahut ashant hai"*) without matching English/Sanskrit verse keywords. | **High:** Combines D1 FTS5 exact verse/keyword match + Vectorize multilingual semantic embeddings (`bge-m3`) + D1 relational concept/emotion graph via Reciprocal Rank Fusion (RRF). | **High**, equivalent to Option B, with native Postgres RLS if accounts are added later. |
| **Monthly Cost (Dev → 100 DAU)** | USD 0.00 | **USD 0.00** (all within Cloudflare Free limits) | USD 0.00 (Neon Free + Groq Free, but Groq hits 8k TPM cap quickly; Gemini Free blocked on privacy). |
| **Operational Complexity** | Lowest (single vendor). | **Low** (single vendor, single `wrangler.toml`, zero cross-cloud secrets). | Medium–High (2–3 vendors, connection pooling, cold-wake latency, separate billing). |
| **Vendor Lock-in** | Low–Medium (D1 SQLite standard; wrap Workers AI behind adapter). | **Low–Medium** (standard SQLite + generic `VectorStore` & `LLMProvider` interfaces make Neon/pgvector migration clean later). | Lower DB lock-in, higher integration/ops glue. |
| **Portfolio & Recruiter Value** | Good, but lexical-only RAG looks dated. | **Excellent** — demonstrates modern edge hybrid RAG, deterministic grounding, zero-retention AI, and sub-USD 25 scale economics. | Good, but weaker "Cloudflare-first near-zero budget" cohesion. |

**Recommendation:** Adopt **Option B (Cloudflare-Native Hybrid RAG)** with clean TypeScript interfaces (`LLMProvider`, `VectorStore`, `CorpusRepository`) so the LLM or database can be swapped without touching application logic.

---

## 11. AI Model Comparison (Workers AI — Dec 2026 Pricing)

All neuron rates below are verified from `https://developers.cloudflare.com/workers-ai/platform/pricing/` (updated Dec 14, 2026). Cost per turn assumes a realistic grounded RAG turn: **1,600 input tokens** (system prompt + last 2 turns + 4 retrieved verse/commentary chunks) + **450 output tokens** + **80 query-embedding tokens** (`@cf/baai/bge-m3`).

| Model ID (Workers AI) | Input Neurons / 1M tok | Output Neurons / 1M tok | Neurons / Turn (+ `bge-m3`) | Max Free Turns / Day (10k N cap) | Est. Max Free DAU (3 turns/day) | Multilingual (EN/HI/Hinglish) & Role Fit |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| **`@cf/qwen/qwen3-30b-a3b-fp8`** *(Primary Candidate)* | 4,625 (USD 0.051) | 30,475 (USD 0.335) | **21.20 N** | **471 turns** | **~157 DAU** | Strong multilingual reasoning & instruction following (MoE efficiency); lowest Neurons/turn among capable models. |
| **`@cf/google/gemma-4-26b-a4b-it`** *(Co-Primary Candidate)* | 9,091 (USD 0.100) | 27,273 (USD 0.300) | **26.90 N** | **371 turns** | **~123 DAU** | Strong Indic/Hindi/Hinglish fluency and nuanced tone; slightly higher input cost, lower output cost. |
| `@cf/meta/llama-3.1-8b-instruct-fp8-fast` | 4,119 (USD 0.045) | 34,868 (USD 0.384) | 22.37 N | 447 turns | ~149 DAU | Fast fallback; weaker Hindi/Hinglish nuance than Qwen3-30B or Gemma-4-26B. |
| `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | 26,668 (USD 0.293) | 204,805 (USD 2.253) | 134.92 N | 74 turns | ~24 DAU | High quality, but **6.4x more expensive** per turn — exhausts Free tier prematurely. |
| **`@cf/baai/bge-m3`** *(Primary Embedding)* | 1,075 (USD 0.012) | — | 0.09 N / query | N/A | N/A | **1,024 dims**, specifically trained for 100+ languages including **Hindi & cross-lingual retrieval** (English corpus ↔ Hindi/Hinglish query). |
| **`@cf/google/embeddinggemma-2`** *(Alt. Embedding)* | 154 (USD 0.0017) | — | 0.01 N / query | N/A | N/A | **768 dims**, 7x cheaper embedding & 25% smaller Vectorize footprint; benchmark against `bge-m3` on Hinglish eval set before freezing. |
| `@cf/baai/bge-reranker-base` *(Optional Reranker)* | 283 (USD 0.003) | — | +0.68 N / turn (2,400 tok) | 457 turns (w/ Qwen3) | ~152 DAU | Very low cost (+3.2% Neurons); enable only if Phase 1 eval shows recall@5 < 90% without it. |

**Evaluation Protocol Recommendation:** Before freezing the default model in `ADR-002`, run the Phase 1 synthetic eval suite (`>= 150` cases across English, Devanagari Hindi, Hinglish, edge-case dilemmas, and crisis prompts) comparing `@cf/qwen/qwen3-30b-a3b-fp8` vs. `@cf/google/gemma-4-26b-a4b-it` on citation fidelity, Hinglish naturalness, tone humility, and latency.

---

## 12. Retrieval & Knowledge Graph Recommendations

The Bhagavad Gita is a **small, closed, deeply interconnected corpus** (18 chapters, 700 canonical verses, ~2,100–2,800 commentary chunks). Heavy graph databases (Neo4j) or complex multi-agent RAG pipelines are **unnecessary over-engineering**.

### Recommended 3-Signal Hybrid Retrieval (D1 + Vectorize)

1. **Signal 1 — Multilingual Semantic Search (Vectorize):** Embed the user query (EN/HI/Hinglish) using `@cf/baai/bge-m3` (1,024 dims) and retrieve top-12 candidate chunks from Vectorize (`verses` + `commentaries` indexed with metadata: `verse_id`, `chapter`, `tradition`, `chunk_type`).
2. **Signal 2 — Lexical & Exact Citation Search (D1 SQLite FTS5):** Run BM25 full-text search on D1 (`verses_fts`) plus regex detection for explicit verse references (e.g., `2.47`, `BG 6:5`, `chapter 18 verse 66`) so direct lookups resolve with **100% precision**.
3. **Signal 3 — Lightweight Relational Knowledge Graph (D1 SQL Tables):** Store curated relational tables in D1 (modeled on proven Gita ontologies like GitaViśva's concept/emotion/dilemma mapping, kept lean and 2D-headless):
   - `concepts` (e.g., *Nishkama Karma*, *Sthitaprajna*, *Dharma*, *Vairagya*, *Shraddha*, *Samatva*)
   - `life_situations` / `emotions` (e.g., *grief*, *indecision*, *anxiety about outcomes*, *anger*, *self-doubt*, *duty conflict*)
   - `verse_concept_edges` (`verse_id`, `concept_id`, `weight`, `evidence_note`) and `verse_cross_refs` (`source_verse_id`, `target_verse_id`, `relation_type`: `elaborates`, `contrasts`, `prerequisite`)
   - Perform a fast 1-hop SQL expansion from top retrieved verses to surface complementary verses (e.g., pairing `BG 2.47` with `BG 2.48` *samatvam yoga uchyate*) without exposing a noisy graph UI.
4. **Fusion & Deterministic Citation Enforcement:**
   - Merge signals using **Reciprocal Rank Fusion (RRF)** to select the top **3–4 verified verse bundles** (Sanskrit + cleared translation + attributed commentary excerpt).
   - Pass ONLY those retrieved `verse_id`s to the LLM with a strict instruction: *"Cite only from the provided `ALLOWED_VERSE_IDS` list using `[BG X.Y]` markers. Never quote Sanskrit from memory."*
   - **Staged Streaming Resolution (fixing the `TRD.md` vs. `API_CONTRACT.md` conflict):** Stream an initial structured SSE `citations` event containing the **verified immutable D1 verse cards** (~0.6–1.2s TTFT, meeting the 2s target), followed by the `guidance` text stream with a lightweight streaming regex guard that strips or flags any `[BG X.Y]` token not in `ALLOWED_VERSE_IDS`.

---

## 13. Responsible AI Requirements

1. **Strict Non-Divine & Non-Clinical Persona:** The system prompt and UI must never speak in the first person as Lord Krishna, never claim divine authority, never discourage professional medical/mental-health care, and never prescribe clinical treatments.
2. **Deterministic Crisis Detection & Escalation (Pre-LLM Gate):**
   - Run a **fast deterministic keyword/pattern classifier** (covering English, Hindi, and Hinglish self-harm, suicide, domestic violence, and acute crisis expressions) **before** invoking the guidance LLM.
   - On high-confidence crisis triggers, **bypass ordinary spiritual guidance** (never tell a suicidal user to "accept their karma" or "endure suffering") and immediately return a calm, compassionate crisis-support card featuring official Indian helplines:
     - **Tele-MANAS (Ministry of Health & Family Welfare / NIMHANS, 24x7 toll-free, all 36 States/UTs, multilingual, integrated with emergency 112):** **`14416`** or **`1-800-891-4416`** (`https://telemanas.mohfw.gov.in/`).
     - **Emergency Services (India):** **`112`**.
     - **International fallback:** Direct users outside India to local emergency services or `https://findahelpline.com/` (never guess unverified country-specific numbers).
   - For ambiguous distress, optionally run `@cf/meta/llama-guard-3-8b` (44,003 N/M in — use selectively, not on every benign turn, to conserve the 10k N/day budget).
3. **Multi-Tradition Neutrality & Epistemic Humility:** Explicitly attribute every translation and commentary (`Tradition + Commentator + Translator + Year`). When only one cleared commentary is present in MVP (Shankara/Sastry), state transparently that Advaita is one classical school among others (Vishishtadvaita, Dvaita, etc.).
4. **Anti-Sycophancy & Balanced Guidance:** Prompt engineering must avoid excessive validation of harmful impulses (e.g., revenge, manipulation, avoidance of responsibility), grounding reflection in dharmic discernment, equanimity, and compassion.

---

## 14. Privacy & Security Assessment

### 14.1 India Regulatory Landscape (DPDP Act 2023 & DPDP Rules 2025/2026)

*Note: This is technical compliance research, not formal legal advice; qualified Indian legal counsel must review final privacy notices and age-gating before public launch.*

- **Current Legal Timeline (Verified via PIB / MeitY & DSCI, Dec 2026):**
  - **Phase I (13 Nov 2025):** Data Protection Board (DPB) established (`G.S.R. 846(E)`).
  - **Phase II (13 Nov 2026):** Consent Manager framework operational (amended via `S.O. 5458(E)`, Oct 2026).
  - **Phase III (13 May 2027):** **Full corporate compliance and financial penalties take effect.** Until May 13, 2027, **IT Act Section 43A and SPDI Rules 2011** remain enforceable.
- **High-Impact DPDP Obligations Relevant to Geeta AI:**
  - **Rule 3 (Notice & Consent):** Standalone, itemized plain-language consent notice in English or any Eighth Schedule language (including Hindi), with equally easy withdrawal.
  - **Rule 6 & 8(3) (Security Safeguards & Logs):** Reasonable security safeguards (up to **INR 250 crore** penalty) and 1-year processing log retention for covered Data Fiduciaries.
  - **Rule 7 (Breach Notification):** Notify affected users without delay and submit a detailed report to DPB within **72 hours** (up to **INR 200 crore** penalty).
  - **Rule 10 / Section 9 (Children Under 18):** Mandatory **verifiable parental consent** (e.g., via DigiLocker token or verified adult identity) before processing personal data of any user under 18, plus strict bans on tracking, behavioral monitoring, and targeted advertising (up to **INR 200 crore** penalty).

### 14.2 Privacy-by-Architecture Mitigations for MVP

| Risk Area | Recommended Architectural Control |
| :--- | :--- |
| **Sensitive Spiritual/Emotional Chat Data** | **Guest-first, ephemeral MVP:** Zero user accounts, zero server-side chat persistence, zero PII collection. Optional session history stays exclusively in the user's browser (`localStorage`/`IndexedDB`) with a 1-click "Clear Session" button. |
| **LLM Provider Data Retention** | Use **Workers AI** (explicit Zero Data Retention & No Training on standard inference). **Disable AI Gateway payload logging** and **disable response caching** on all `/api/chat` routes. Never use Google AI Studio free tier. |
| **Under-18 DPDP Rule 10 Exposure** | Because zero personal data is stored server-side in MVP, fiduciary exposure is minimized; still include an explicit **18+ / guardian-guidance notice** on onboarding and require legal review before ever enabling accounts or server-side history. |
| **Abuse, Prompt Injection & Quota Drain** | Protect `/api/chat` with **Cloudflare Turnstile** (invisible WCAG 2.2 AAA widget) + per-IP/session rate limiting via AI Gateway / Worker rate limiter + strict input length caps (`<= 1,500 chars`) + prompt-injection isolation (system/corpus delimiters). |
| **D1 Authorization (Post-MVP Accounts)** | Since D1 (SQLite) lacks native Postgres RLS, any future authenticated endpoints **must** enforce `WHERE owner_id = ?` inside a centralized, unit-tested Hono repository middleware layer — never raw ad-hoc queries. |

---

## 15. Cost Projections (Dev, 10, 100, and 1,000 DAU)

### 15.1 Explicit Model & Usage Assumptions

- **Architecture:** Option B (Cloudflare Workers + Static Assets + D1 + Vectorize + Workers AI + Turnstile).
- **Turn profile:** 3 conversation turns/DAU/day (Dev: 50 turns/day across testing).
- **Tokens per turn:** 1,600 input tokens + 450 output tokens + 80 query-embedding tokens (`@cf/baai/bge-m3`).
- **Neurons per turn (verified Dec 2026 rates):**
  - `@cf/qwen/qwen3-30b-a3b-fp8` + `bge-m3` = **21.20 Neurons/turn** (`(1600/1e6)*4625 + (450/1e6)*30475 + (80/1e6)*1075`).
  - `@cf/google/gemma-4-26b-a4b-it` + `bge-m3` = **26.90 Neurons/turn** (`(1600/1e6)*9091 + (450/1e6)*27273 + (80/1e6)*1075`).
- **Vectorize footprint:** 2,800 stored chunks × 1,024 dims = **2,867,200 stored dimensions** (within 5M free cap). Queried dimensions/month formula per Cloudflare docs: `(monthly_queries + 2,800) × 1,024`.
- **D1 & Workers per turn:** 2 Worker requests/turn (static assets are free/unlimited), ~150 D1 rows read/turn, ~2 D1 rows written/turn (anonymous aggregate metrics/counters only).

### 15.2 Monthly Cost & Quota Projection Table

| Scenario | Turns / Day (Month) | Worker Req / Day *(Free: 100k)* | D1 Reads / Day *(Free: 5M)* | Vectorize Queried Dims / Mo *(Free: 30M; Paid incl: 50M)* | Neurons / Day *(Free: 10k)* [Qwen3 / Gemma4] | Monthly Cost (Qwen3-30B-A3B) | Monthly Cost (Gemma-4-26B) | Plan Required |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| **Dev / Testing** | 50 (1,500) | 100 | 7,500 | 4.40M | 1,060 / 1,345 | **USD 0.00 (INR 0)** | **USD 0.00 (INR 0)** | **Cloudflare Free** (Hard cap) |
| **10 DAU** | 30 (900) | 60 | 4,500 | 3.79M | 636 / 807 | **USD 0.00 (INR 0)** | **USD 0.00 (INR 0)** | **Cloudflare Free** (Hard cap) |
| **100 DAU** | 300 (9,000) | 600 | 45,000 | 12.08M | 6,360 / 8,071 | **USD 0.00 (INR 0)** | **USD 0.00 (INR 0)** | **Cloudflare Free** (Hard cap) |
| **1,000 DAU** | 3,000 (90,000) | 6,000 | 450,000 | 95.03M *(+USD 0.45 overage)* | 63,599 / 80,713 | **USD 23.14 / mo** *(USD 5 base + USD 17.69 AI + USD 0.45 Vec)* | **USD 28.79 / mo** *(USD 5 base + USD 23.34 AI + USD 0.45 Vec)* | **Workers Paid** (Explicit approval required) |

### 15.3 Exact Free-Tier Exhaustion Thresholds

1. **First bottleneck — Workers AI 10,000 Neurons/day:** Exhausts at **471 turns/day (~157 DAU)** on Qwen3-30B-A3B, or **371 turns/day (~123 DAU)** on Gemma-4-26B.
2. **Second bottleneck — Vectorize 30M queried dims/month:** Exhausts at **~26,500 queries/month (~883 turns/day ≈ 294 DAU)** with 1,024-dim `bge-m3` (or ~36,200 queries/month ≈ **402 DAU** if switched to 768-dim `embeddinggemma-2`).
3. **Workers (100k req/day) & D1 (5M reads/day):** Remain below **10% utilization** even at 1,000 DAU.

---

## 16. Recommended Open-Source Dependencies & Project Licensing

| Layer | Recommended Library / Tool | License | Rationale |
| :--- | :--- | :--- | :--- |
| **Frontend UI** | React 19 + TypeScript + Vite + Tailwind CSS + shadcn/ui | MIT / Apache-2.0 | Fast static bundle on Workers Static Assets; shadcn/ui copies accessible Radix primitives directly into repo (zero runtime lock-in). |
| **Backend API** | Hono (`hono`) + Zod (`zod`) | MIT | Purpose-built for Cloudflare Workers (<15 KB); strict request/response schema validation. |
| **Unit & E2E Testing** | Vitest + Playwright + `@axe-core/playwright` | MIT / Apache-2.0 / MPL-2.0 | Fast TypeScript unit tests + automated WCAG 2.2 AA accessibility & streaming E2E tests. |
| **Security & CI (Free for Public Repos)** | GitHub Actions + CodeQL + Dependabot + Gitleaks + Semgrep OSS | Free (public) / MIT / LGPL-2.1 | Automated secret scanning, SAST, dependency patching, and eval-gate CI at USD 0. |
| **Codebase Graph Analysis** | **Graphify** (`Graphify-Labs/graphify`, PyPI `graphifyy`) | Apache-2.0 (changed from MIT in v0.9.25, Jul 2026) | Deterministic Tree-sitter AST graph (zero LLM for code). **Recommendation:** Unnecessary for empty/small MVP repo; adopt optionally on-demand once codebase exceeds ~50+ source files. |
| **Geeta AI Repo License** | **Apache-2.0** (recommended) or MIT + separate **`DATA_LICENSE.md` & `NOTICE`** | Apache-2.0 | Explicit patent grant + recruiter/enterprise credibility; **mandatory separation** between software license (`LICENSE`) and scripture corpus attributions (`DATA_LICENSE.md`). |

---

## 17. Risks & Unresolved Questions

| Risk / Question ID | Description | Severity | Status | Mitigation / Owner Action |
| :--- | :--- | :--- | :--- | :--- |
| **RSK-01** | **No verified public-domain Hindi Bhagavad Gita translation** found in Phase 0; major Hindi editions (Gita Press / Ramsukhdas / Poddar) remain under Indian copyright. | **Critical** | **UNRESOLVED** | Decide between Path 1 (Devanagari Sanskrit + labeled AI-assisted Hindi rendering of PD English for MVP), Path 2 (verify pre-1965 PD Hindi scan / seek trust permission), or Path 3 (author CC-BY-4.0 Hindi translation). |
| **RSK-02** | **Single-tradition bias in MVP** if only Adi Shankaracharya (Sastry 1897) is cleared before launch. | **High** | **OPEN** | Verify death dates & pre-1927 clean scans for Govindacharya (Ramanuja, 1898) and Subba Rau (Madhva, 1906) during Phase 1 corpus prep; label Shankara explicitly as Advaita in UI. |
| **RSK-03** | **`Voidjarvis` Cloudflare account capabilities unverified** (no connector available). | **Medium** | **BLOCKED** | Owner manually confirms Free plan status, zero attached payment method (if hard-zero cap desired), and Turnstile/D1/Vectorize/Workers AI availability. |
| **RSK-04** | **India DPDP Rule 10 (under-18 verifiable parental consent)** enforcement begins May 13, 2027. | **High** | **OPEN** | Keep MVP strictly ephemeral/zero-PII (no accounts/server logs); consult Indian legal counsel before Phase 2 accounts. |
| **RSK-05** | **Workers AI Spend Management does not hard-block Workers AI/D1/Vectorize** on Paid plans. | **Medium** | **MITIGATED IN MVP** | Stay on **Cloudflare Free Plan** (hard daily caps = guaranteed USD 0) during dev/MVP; build app-layer Neuron/request circuit breakers before any Paid upgrade. |
| **RSK-06** | **700 vs. 701 verse numbering discrepancy** across editions (Chapter 13, Verse 1). | **Low–Medium** | **MITIGATED** | Normalize on 700-verse canonical numbering (`BG_13_01` aligned with Shankara/critical edition) with an explicit `variant_13_1` metadata flag for cross-edition queries. |

---

## 18. Proposed Architecture (Option B — Cloudflare-Native Hybrid RAG)

### 18.1 System Components & Data Flow

1. **Client (PWA / SPA on Cloudflare Workers Static Assets):** React + TypeScript + Vite + Tailwind CSS + shadcn/ui. Bundles offline-capable read-only verse index JSON for graceful quota-exhaustion fallback. Stores optional guest session history strictly in local browser storage.
2. **Edge Security & Gateway Layer:** Cloudflare Turnstile (invisible challenge token verified per chat request) + Cloudflare AI Gateway (rate limiting & provider routing only; **payload logging OFF, private-chat caching OFF**).
3. **API Worker (Hono on Cloudflare Workers):**
   - `POST /api/chat` (SSE streaming):
     1. Validates Turnstile token + Zod input schema (`<= 1,500 chars`, language hint).
     2. Runs **Deterministic Crisis Pre-Screen** (EN/HI/Hinglish); if triggered, immediately emits `crisis` SSE event with **Tele-MANAS (`14416` / `1-800-891-4416`)** and halts LLM call.
     3. Detects language + parses explicit verse citations (`BG X.Y`).
     4. Executes parallel retrieval: **Vectorize** (`bge-m3` semantic query) + **D1 FTS5** (lexical BM25) + **D1 Relational Concept Graph** (1-hop concept/emotion expansion).
     5. Applies RRF fusion → selects top 3–4 verified verse bundles from immutable D1 tables.
     6. **Stage 1 SSE (`citations` event, ~0.6–1.2s TTFT):** Streams verified immutable Sanskrit/IAST/Translation/Commentary cards directly to client.
     7. **Stage 2 SSE (`guidance` event):** Calls `LLMProvider` (default: Workers AI `@cf/qwen/qwen3-30b-a3b-fp8` or `@cf/google/gemma-4-26b-a4b-it`) with strict `ALLOWED_VERSE_IDS` allowlist; streaming guard validates every `[BG X.Y]` marker before rendering.
   - `GET /api/verses/:chapter/:verse` — Public read-only verse & attributed commentary lookup (cacheable at edge).
   - `POST /api/feedback` — Stores anonymous non-PII thumbs + structured tag (`citation_mismatch`, `tone`, `language`) in D1.
4. **Data & Retrieval Layer:**
   - **Cloudflare D1 (`geeta_corpus`):** Immutable tables (`verses`, `translations`, `commentaries`, `concepts`, `life_situations`, `verse_concept_edges`, `verse_cross_refs`, `verses_fts` virtual table) + minimal `anonymous_feedback` table. Total MVP size **< 25 MB**.
   - **Cloudflare Vectorize (`geeta_embeddings`):** ~2,800 precomputed `bge-m3` (1,024-dim) vectors generated offline via ingestion script.

---

## 19. Documentation Impact Matrix

| Finding ID | Finding Summary | Evidence Ref | Affected File(s) | Proposed Change | Priority | Confidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **RES-001** | `TRD.md` proposes Next.js + PostgreSQL + Supabase/Vercel, conflicting with Cloudflare-first USD 0 constraint. | EV-02, Sec. 9–10 | `TRD.md`, `ARCHITECTURE.md`, `ADR_LOG.md` | Add `ADR-002` adopting **Option B (Cloudflare Workers + Static Assets + Hono + D1 + Vectorize + Workers AI)**; replace Next.js/Supabase draft references. | **P0** | High |
| **RES-002** | `STATUS.md` states no GitHub repository exists, but `imjarvissingh/geeta-ai` is live (1 commit). | EV-01 | `STATUS.md`, `README.md` | Update `STATUS.md` with repo URL and commit state; plan canonical migration of all 30 Drive docs into Git post-G0. | **P1** | High |
| **RES-003** | Popular Gita GitHub repos bundle copyrighted modern translations (Gambhirananda, Prabhupada, Ramsukhdas, Chinmayananda) and/or use GPL-3.0. | EV-04, Sec. 7–8 | `CORPUS_AND_LICENSING.md`, `RISKS_AND_OPEN_QUESTIONS.md` | Explicitly block unverified modern translations; register GRETIL (Sanskrit), Besant (1895), Telang (1882), and Sastry (1897, pre-1927 scan) as MVP baseline. | **P0** | High |
| **RES-004** | No verified public-domain Hindi Bhagavad Gita translation found; major Hindi editions remain under Indian copyright. | Sec. 7–8 | `CORPUS_AND_LICENSING.md`, `PRD.md`, `UX_SPEC.md` | Record Hindi PD blocker; adopt Path 1 (Devanagari Sanskrit + clearly labeled AI-assisted Hindi rendering) for MVP unless a pre-1965 PD Hindi edition is cleared. | **P0** | High |
| **RES-005** | `API_CONTRACT.md` & `DATA_MODEL.md` assume `owner_id` & DB RLS, conflicting with guest-first privacy in `PRIVACY_AND_SECURITY.md` and D1 (no native RLS). | Sec. 2.3, 9, 14 | `API_CONTRACT.md`, `DATA_MODEL.md`, `PRIVACY_AND_SECURITY.md` | Defer user accounts/server chat history to Post-MVP; simplify MVP API to guest-first `/api/chat`, `/api/verses/:c/:v`, `/api/feedback`; specify Hono middleware authz for Phase 2. | **P0** | High |
| **RES-006** | `API_CONTRACT.md` (no unverified claims rendered) conflicts with `TRD.md` (<=2s TTFT) if responses are buffered end-to-end. | Sec. 2.3, 12 | `API_CONTRACT.md`, `TRD.md`, `AI_BEHAVIOR.md` | Specify two-stage SSE streaming: Stage 1 emits immutable D1 verse cards (~1s), Stage 2 streams prose with `ALLOWED_VERSE_IDS` guard. | **P0** | High |
| **RES-007** | Workers AI Free (10,000 Neurons/day) supports ~157 DAU (Qwen3-30B-A3B) or ~123 DAU (Gemma-4-26B) at USD 0; 1,000 DAU costs USD 23.14–28.79/mo. | EV-03, Sec. 11, 15 | `COST_MODEL.md`, `ARCHITECTURE.md` | Populate `COST_MODEL.md` with exact Neuron/turn formulas, break-even DAU thresholds, and Paid upgrade trigger. | **P0** | High |
| **RES-008** | Cloudflare Spend Management does not hard-block Workers AI, D1, or Vectorize yet; Free plan hard caps guarantee USD 0. | Sec. 9 | `COST_MODEL.md`, `RISKS_AND_OPEN_QUESTIONS.md` | Mandate staying on Workers Free during MVP; require app-layer Neuron/request circuit breakers before any Paid plan upgrade. | **P0** | High |
| **RES-009** | AI Gateway payload logging & response caching compromise zero-retention privacy on private spiritual chats; Google AI Studio free tier allows training. | Sec. 9, 10, 14 | `PRIVACY_AND_SECURITY.md`, `ARCHITECTURE.md` | Mandate AI Gateway payload logging OFF + private-chat caching OFF; prohibit Google AI Studio free tier for user chats. | **P0** | High |
| **RES-010** | India DPDP Rules 2025/2026 Phase III begins May 13, 2027; Rule 10 requires verifiable parental consent for <18. | EV-06, Sec. 14 | `PRIVACY_AND_SECURITY.md`, `PRD.md`, `RISKS_AND_OPEN_QUESTIONS.md` | Document DPDP timeline, keep MVP zero-PII/ephemeral, add 18+/guardian notice, and gate Phase 2 accounts on legal review. | **P0** | High |
| **RES-011** | Official Indian crisis escalation should route to Tele-MANAS (`14416` / `1-800-891-4416`, integrated with `112`). | Sec. 13 | `SAFETY_AND_ESCALATION.md`, `UX_SPEC.md` | Add deterministic pre-LLM crisis classifier (EN/HI/Hinglish) routing directly to Tele-MANAS + 112 + international `findahelpline.com` fallback. | **P0** | High |
| **RES-012** | Competitor audit shows Krishna impersonation and gamified engagement harm trust and emotional safety. | Sec. 3–4 | `AI_BEHAVIOR.md`, `UX_SPEC.md`, `PRD.md` | Explicitly ban divine persona, streaks, coins/Mudras, and deity avatars; adopt Contemporary Editorial + restrained Indian visual direction. | **P1** | High |
| **RES-013** | Cloudflare Free daily quotas reset at `00:00 UTC` with hard errors; no offline/quota UX is specified. | EV-02, Sec. 4.2 | `UX_SPEC.md`, `PRD.md` | Add graceful quota-exhaustion state with offline PWA verse browser and `00:00 UTC` (`05:30 IST`) reset notice. | **P1** | High |
| **RES-014** | 700 vs. 701 verse numbering variant exists in Chapter 13 Verse 1 across Gita editions. | EV-04, Sec. 8.2 | `DATA_MODEL.md`, `KNOWLEDGE_GRAPH.md` | Add `canonical_id` (700-verse standard) + `variant_flag` metadata to verse schema. | **P1** | High |
| **RES-015** | Lightweight relational concept/emotion/dilemma graph in D1 delivers GraphRAG benefits without Neo4j or 3D UI bloat. | Sec. 3, 12 | `KNOWLEDGE_GRAPH.md`, `DATA_MODEL.md` | Define lean SQL tables (`concepts`, `life_situations`, `verse_concept_edges`, `verse_cross_refs`) for 1-hop RRF retrieval expansion. | **P1** | High |
| **RES-016** | `EVALUATION.md` lacks concrete model-comparison harness (`Qwen3-30B-A3B` vs `Gemma-4-26B`) and Hinglish retrieval benchmark (`bge-m3` vs `embeddinggemma-2`). | Sec. 11 | `EVALUATION.md` | Add dual-model & dual-embedding A/B benchmark specification before G1 model freeze. | **P1** | High |
| **RES-017** | Separate code license (`Apache-2.0`) and corpus license (`DATA_LICENSE.md`) required for public GitHub repo; Graphify unnecessary until >50 files. | Sec. 16 | `README.md`, `CORPUS_AND_LICENSING.md` | Add `LICENSE` (Apache-2.0), `DATA_LICENSE.md`, `NOTICE`, and GitHub Actions CI (`Vitest`, `Playwright`, `axe-core`, `CodeQL`, `Gitleaks`, `Semgrep`). | **P1** | High |
| **RES-018** | Cloudflare R2 requires a payment method even on Free tier and is unnecessary for a <25 MB corpus. | Sec. 9 | `TRD.md`, `COST_MODEL.md` | Exclude R2 from MVP; store corpus in D1 and static assets in Workers Static Assets. | **P2** | High |

---

## 20. Source References

| Ref | Publisher / Source | Exact URL | Pub / Updated Date | Accessed | Confidence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S-01 | Geeta AI GitHub Repository | `https://github.com/imjarvissingh/geeta-ai` | Live (1 commit) | 2026-12-24 | High (Primary) |
| S-02 | Geeta AI Google Drive Specs (30 files) | `[internal planning folder omitted from public repository]` | 2026-12-24 (v0.1) | 2026-12-24 | High (Primary) |
| S-03 | Cloudflare Workers & D1 Pricing | `https://developers.cloudflare.com/workers/platform/pricing/` | 2026-12-21 | 2026-12-24 | High (Official) |
| S-04 | Cloudflare Workers Limits | `https://developers.cloudflare.com/workers/platform/limits/` | 2026-12-22 | 2026-12-24 | High (Official) |
| S-05 | Cloudflare Workers AI Pricing | `https://developers.cloudflare.com/workers-ai/platform/pricing/` | 2026-12-14 | 2026-12-24 | High (Official) |
| S-06 | Cloudflare Workers AI Data Usage | `https://developers.cloudflare.com/workers-ai/platform/data-usage/` | 2026-10-16 | 2026-12-24 | High (Official) |
| S-07 | Cloudflare Vectorize Pricing | `https://developers.cloudflare.com/vectorize/platform/pricing/` | 2026-12-08 | 2026-12-24 | High (Official) |
| S-08 | Cloudflare AI Gateway Pricing & Limits | `https://developers.cloudflare.com/ai-gateway/reference/pricing/` | 2026-12-11 | 2026-12-24 | High (Official) |
| S-09 | Cloudflare Turnstile Plans | `https://developers.cloudflare.com/turnstile/plans/` | 2026-12-01 | 2026-12-24 | High (Official) |
| S-10 | Cloudflare Spend Management | `https://developers.cloudflare.com/billing/manage/spend-management/` | 2026-12-22 | 2026-12-24 | High (Official) |
| S-11 | Cloudflare D1 FTS5 Full-Text Search | `https://tanstackship.com/blog/cloudflare-d1-full-text-search` | 2026-06 | 2026-12-24 | Medium–High |
| S-12 | Supabase Pricing | `https://supabase.com/pricing` | 2026 | 2026-12-24 | High (Official) |
| S-13 | Neon vs Supabase Comparison | `https://klymentiev.com/blog/supabase-vs-neon` | 2026 | 2026-12-24 | Medium–High |
| S-14 | Google AI Studio Models & Pricing | `https://aistudio.google.com/docs/models` | 2026 | 2026-12-24 | High (Official) |
| S-15 | Free LLM API Tiers (Groq / OpenRouter) | `https://pecollective.com/blog/free-llm-api-tiers-compared-2026/` | 2026-12-12 | 2026-12-24 | Medium |
| S-16 | OpenRouter Pricing | `https://openrouter.ai/pricing` | 2026 | 2026-12-24 | High (Official) |
| S-17 | Vedic Scriptures Bhagavad Gita Data | `https://github.com/vedicscriptures/bhagavad-gita-data` | 2026-12 | 2026-12-24 | High (Primary) |
| S-18 | Ved Vyas Foundation Gita Repo | `https://github.com/gita/gita` | Active | 2026-12-24 | High (Primary) |
| S-19 | BhagavadGita.com App | `https://bhagavadgita.com/bhagavad-gita-app` | 2026 | 2026-12-24 | High (Primary) |
| S-20 | Vedapath App | `https://vedapath.app/` | 2026-12-08 | 2026-12-24 | High (Primary) |
| S-21 | Hindu AI Gita Apps Comparison | `https://hinduai.app/best-bhagavad-gita-apps` | 2026-11 | 2026-12-24 | Medium (Vendor) |
| S-22 | GitaGPT Accuracy & Ethics Review | `https://hindutone.com/hinduism/ai-gita-chatbots-gitagpt-accuracy-ethics/` | 2026-10-09 | 2026-12-24 | Medium |
| S-23 | GitaViśva Open-Source GraphRAG | `https://github.com/HimanshuMohanty-Git24/gitaviswa` | 2026 | 2026-12-24 | High (Primary) |
| S-24 | HouseOf.Faith Bible AI Benchmark 2026 | `https://www.houseof.faith/bible-ai-accuracy-benchmark-2026` | 2026-12-01 | 2026-12-24 | High (Primary) |
| S-25 | Reflection.app Privacy & Features | `https://www.reflection.app/` | 2026 | 2026-12-24 | High (Primary) |
| S-26 | PIB Press Release — India DPDP Rules 2025 | `https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190655` | 2025-11 | 2026-12-24 | High (Official) |
| S-27 | DSCI — DPDP Rules 2025 Full Text PDF | `https://www.dsci.in/files/content/documents/2025/Digital-Personal-Data-Protection-Rules-2025.pdf` | 2025-11 | 2026-12-24 | High (Official) |
| S-28 | Tele-MANAS Official Portal & PIB 112 Update | `https://telemanas.mohfw.gov.in/` & `https://www.pib.gov.in/PressReleasePage.aspx?PRID=2188003` | 2026 | 2026-12-24 | High (Official) |
| S-29 | Graphify Open-Source AST Graph | `https://github.com/Graphify-Labs/graphify` | 2026-07 (v0.9.25) | 2026-12-24 | High (Primary) |

---

## 21. Recommended Next Agent Assignment

Per `AGENTS.md`, **do not start application engineering yet.** The project is ready for **G0 Gate Review**, followed by two parallel pre-engineering assignments:

1. **Immediate Owner / Coordinator Action (Project Lead + ChatGPT Coordinator):**
   - Upload this `RESEARCH_REPORT.md` into Google Drive (replacing the v0.1 placeholder) and migrate the canonical specification set into `https://github.com/imjarvissingh/geeta-ai`.
   - Manually verify the `Voidjarvis` Cloudflare account status (Free plan, zero card attached, D1/Vectorize/Workers AI/Turnstile enabled).
   - Sign off on three G0 product decisions: (a) **Hindi MVP path** (Path 1 AI-assisted Hindi rendering vs. acquiring a pre-1965 PD Hindi edition), (b) **Guest-first zero-account MVP** (deferring auth/accounts to Phase 2), and (c) **Option B (Cloudflare-Native Hybrid RAG)** adoption.
2. **Next Technical Agent Assignment — Claude Code (G1 Architecture & Specification Reconciliation):**
   - Resolve `RES-001` through `RES-018` across `ADR_LOG.md`, `TRD.md`, `ARCHITECTURE.md`, `DATA_MODEL.md`, `API_CONTRACT.md`, `CORPUS_AND_LICENSING.md`, `COST_MODEL.md`, `SAFETY_AND_ESCALATION.md`, and `PRIVACY_AND_SECURITY.md`.
   - Freeze the D1 SQLite schema, Vectorize index spec, two-stage SSE streaming contract, and `LLMProvider` adapter interface, plus verify clean pre-1927 public-domain scans for Sastry (1897), Govindacharya (1898), and Subba Rau (1906).
3. **Subsequent Gate — Grok (Independent Review) before Codex / Hydrogen Implementation:**
   - Independent security, licensing, and safety audit of the reconciled G1 specifications and synthetic evaluation dataset (`>= 150` cases) before writing production application code.
