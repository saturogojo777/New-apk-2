# AGENTS.md — Instructions for AI agents working on this repo

Read this file and `PRD.md` before doing anything. This file exists so future chats **do not rebuild the project**.

---

## Project identity

- **App:** Photo Size Fixer Pakistan
- **What it is:** an **Android APK app** — **NOT a website**. Never build a web app, web page, PWA, or Next.js/Vite/React-DOM project here.
- **Tech:** React Native with **Expo**, built to an Android **APK via GitHub Actions**.
- **Constraints:** no paid API, no login, no database, no internet needed. Everything works **offline on the phone**.
- **Current stage:** see `PRD.md` status line and the repo contents before writing code.

## HARD RULES (follow strictly)

### 1. Do NOT rebuild the whole project again. Only edit the files needed for the current task.
- Inspect the repo first (`git status`, file tree, `package.json`, `app/`, `android/`) before editing.
- Make the **smallest possible diff** that satisfies the request.
- Never regenerate, re-scaffold, wipe, or "start fresh" an existing project to solve a task.
- Never mass-rewrite files as a shortcut. Keep existing structure, naming, and style.
- Do not upgrade/change dependencies, Expo SDK, Gradle, or the CI workflow unless the task requires it.

### 2. Do NOT add features not explicitly requested.
- No "while I was in there" additions, no nice-to-have screens, no refactors for taste.
- If a feature seems useful but wasn't asked for, write it as a **suggestion** in the reply — do not implement it.
- Anything listed as OUT OF SCOPE in `PRD.md` §7 is banned in v1.

### 3. Approval gates (do not skip)
- The **first** step of this project is only `PRD.md` + `AGENTS.md`, then **stop and wait for the owner's approval**. No app code in that step.
- Rev. 2 (2026-12-30) applied six owner-approved decisions to both docs, then stopped again. **Task 1 has NOT started — do not write app code until the owner explicitly says to start Task 1.**
- After any milestone the owner asks to review, **stop and wait** before continuing.
- If a request is ambiguous or conflicts with `PRD.md`, **ask first** instead of guessing.

### 4. `PRD.md` and this file are the source of truth.
- If the owner changes a decision, update both files in the same turn and show the changed lines.
- Never let code drift from these docs; if they disagree, the docs win and the code gets fixed.

---

## Scope guardrails (from PRD)

**v1 screens — exactly four:** Home, Photo Editor, Signature Editor, Saved Files. Home has **3 cards only** (Photo Editor, Signature Editor, Saved Files). Do not add more.

**UI language — English only.** No Urdu, no Roman Urdu labels or strings in v1.

**v1 features — only these:**
- Pick photo from gallery
- Photo presets: **Passport 35 × 45 mm, Square 600 × 600** — user selects the preset **before** crop (2 × 2 inch removed in v1.0.2: same 600 × 600 output)
- Crop to the selected preset
- Compress under 300KB / 100KB / 50KB
- Save to **app folder + gallery**
- Signature: pick signature image, make background white, resize and compress

**OUT OF SCOPE for v1 — never implement:**
- **Photo background feature of any kind (white/blue/red, background removal, background replacement).** Removed from v1 by owner decision — it cannot work without segmentation. Do not add it, do not add UI for it, do not imply it in copy. Photo Editor shows the tip: **"Use a photo with a plain background."** A future version (v2) may use free on-device **ML Kit** segmentation — not now.
- Urdu / Roman Urdu UI
- Login / accounts / OTP
- Payments / subscriptions / ads / watermarks
- Cloud storage, backend, database, sync
- AI background removal API or any paid image API (no AI segmentation either)
- Analytics SDKs, internet dependency of any kind
- Camera capture, batch processing, PDF/print, OCR, dark mode, onboarding, iOS build

**Explicitly IN scope and must stay:** Signature "make background white" — it is doable with plain offline pixel processing, no AI.

**Success check that must keep passing:**
> Pick a photo, choose 300KB, save it, and the saved file is under 300KB.

## Technical ground rules

- Android output only; the deliverable is an installable `.apk` built in GitHub Actions.
- App code must make **no network requests** at runtime. Everything is on-device.
- Free/open-source packages only. No API keys, no secrets, no `.env` values.
- Compression must **verify real bytes on disk** against the chosen target; never fake or estimate the size.
- Every save writes **two copies** — the app's own folder and the gallery — and Saved Files reads the app-folder copy so entries survive gallery deletion.
- Keep dependencies minimal — every package must map to a PRD feature.
- Pin versions (Node, JDK 17, Android SDK, Expo SDK) in the CI workflow so the APK build stays reproducible.
- Keep generated artifacts (`node_modules`, `android/build`, `*.apk`, `.expo`, `dist`) out of Git.

## Working conventions

- Work only on the current branch. Do not create, switch to, or push to other branches.
- Small, focused commits with clear messages ("feat(photo): hit 300KB target", "ci: add APK workflow").
- When you finish a task, report: files changed, what was verified, and what you intentionally did **not** touch.
- If you cannot verify something (e.g. real-device behaviour), say so instead of claiming it works.

## Suggested order of work (only when approved)

1. `PRD.md` + `AGENTS.md` → **stop for approval** ✅ (done)
2. Rev. 2 decisions applied to both docs → **stop for approval** ✅ (current state)
3. **Task 1 (not started, awaiting go-ahead):** minimal Expo RN scaffold + four-screen navigation (nothing else)
4. Photo Editor flow: pick → preset → crop → 300/100/50KB → save to app folder + gallery
5. Signature Editor flow: pick → white background → resize → compress → save
6. Saved Files list (app-folder copy)
7. GitHub Actions APK workflow → verify install + success check on device

## Decisions log

| Date | Decision |
|---|---|
| 2026-12-30 | v1 scope created (PRD + AGENTS only). |
| 2026-12-30 | Photo white/blue/red background **removed from v1** (needs segmentation); tip added; ML Kit noted for v2. |
| 2026-12-30 | English-only UI. |
| 2026-12-30 | Presets: Passport 35 × 45 mm, Square 600 × 600, 2 × 2 inch; preset chosen before crop. |
| 2026-12-30 | Home = 3 cards; 4 screens total. |
| 2026-12-30 | Saved Files keeps app-folder copy + gallery copy. |
| 2026-12-30 | Signature white background stays in v1. |
| 2026-12-31 | **Task 8 done (v1.0.3 UI refresh, concept A):** approved design `design-concepts/*-a.png` implemented as a visual-only change. New tokens in `src/theme.js` (bg `#F4F7FC`, blue `#1B5FE0`, radius 18, soft card shadow, `type` scale), `ScreenHeader` (blue Back + big title on a fixed white bar), `AppIcon` (three line icons drawn with **existing** Skia dependency — no icon library added), card-based Home with the approved labels (Photo Resize / Signature / Saved Files), white cards + chips + big blue Save on the editor screens, card rows on Saved Files. **No logic, no flow, no wording-inside-screens changes; no new libraries.** |
| 2026-12-31 | **Task 7 done (v1.0.2 save fixes):** device test on Oppo A96 found a 0-byte gallery copy and a "0KB" banner. Root cause: `File.copy()` from expo-file-system is an **async** native function (`AsyncFunction("copy")`), and `copyIntoAppFolder` never awaited it — the size was read while the file was still being written and the media library was handed the incomplete file. Now: `copyIntoAppFolder` is `async`, awaits the copy, re-reads the size from disk and throws on a 0-byte write; the gallery asset is created only after that and is verified (`Asset.getInfo`/size) with empty assets deleted; banners show real sizes. Also: preset change keeps the photo and re-crops it (`cropToPreset`), `2 × 2 inch` preset removed (duplicate of Square), photo preview capped at ~30% of the window height so Save stays visible, and the Saved Files detail back control moved into the fixed header. **No new libraries, no new features.** |
| 2026-12-31 | **Task 6 done (v1.0.1 install fix):** v1.0.0 was v2-only signed (AGP drops v1 when minSdk 24) + `extractNativeLibs=false` → OPPO/ColorOS "package appears to be invalid". Now: extractNativeLibs=true, arm64-v8a + armeabi-v7a, versionCode 3, and a CI `apksigner` re-sign step for v1+v2 (AGP 9 drops v1 at minSdk 24). **Gate v1 on `apksigner verify --min-sdk-version 23`** — plain `--verbose` reports v1 false at minSdk 24 even when signed. **Releases are create-once — never overwrite an existing release tag.** |
| 2026-12-30 | **Task 5 done:** v1 feature complete. Release APK pipeline (`assembleRelease`, arm64-v8a only, minify + shrink resources with Skia keep rules via `plugins/withReleaseBuildConfig.js`, Gradle cache, artifact `photo-size-fixer-release-apk`), **signed with the debug keystore for personal installs only — not for Play Store**, icon + adaptive icon from `scripts/generate-icons.py`, version 1.0.0 / versionCode 2, gallery-already-deleted now silent. **Device test still pending.** |
| 2026-12-30 | **Task 4 done:** Saved Files screen (index.json read newest first, thumbnails from app folder, detail view with Share/Delete, confirmation before delete, missing-file handling). New library: `expo-sharing@58.0.25` — the only addition allowed. Home / Photo Editor / Signature Editor untouched. |
| 2026-12-30 | **Task 3 done:** Signature Editor — 3:1 picker crop, offline Skia white-background shader (levels 0.35/0.75, alpha composited over white), 600×200 export, before/after preview, compression **reused** from Task 2, index record `type: "Signature"`. New library: `@shopify/react-native-skia@2.14.0` (SDK 58 bundled) — the only addition allowed. Home / Photo Editor / Saved Files untouched. |
| 2026-12-30 | **Task 2 done:** Photo Editor end to end (presets → picker crop → exact resize → quality/dimension compression loop → app folder + gallery + local index record). Only 4 approved libraries added, pinned to Expo 58. Signature Editor and Saved Files screens still placeholders. **KB is defined as 1000 bytes** for target and display. |
| 2026-12-30 | **Task 1 done:** Expo scaffold + 4 screens (3 placeholders) + GitHub Actions debug-APK workflow (artifact `photo-size-fixer-debug-apk`). CI is part of Task 1, not a later step. No photo/signature logic yet. |
