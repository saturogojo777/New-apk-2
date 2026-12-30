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
- After any milestone the owner asks to review, **stop and wait** before continuing.
- If a request is ambiguous or conflicts with `PRD.md`, **ask first** instead of guessing.

---

## Scope guardrails (from PRD)

**v1 screens — exactly four:** Home, Photo Editor, Signature Editor, Saved Files. Do not add more.

**v1 features — only these:**
- Pick photo from gallery
- Crop to passport size
- White / blue / red background option (solid background, offline)
- Compress under 300KB / 100KB / 50KB
- Save to gallery
- Signature: pick signature image, make background white, resize and compress

**OUT OF SCOPE for v1 — never implement:**
- Login / accounts / OTP
- Payments / subscriptions / ads / watermarks
- Cloud storage, backend, database, sync
- AI background removal API or any paid image API (no AI segmentation either)
- Analytics SDKs, internet dependency of any kind
- Camera capture, batch processing, PDF/print, OCR, Urdu localization, dark mode, onboarding, iOS build

**Success check that must keep passing:**
> Pick a photo, choose 300KB, save it, and the saved file is under 300KB.

## Technical ground rules

- Android output only; the deliverable is an installable `.apk` built in GitHub Actions.
- App code must make **no network requests** at runtime. Everything is on-device.
- Free/open-source packages only. No API keys, no secrets, no `.env` values.
- Compression must **verify real bytes on disk** against the chosen target; never fake or estimate the size.
- Keep dependencies minimal — every package must map to a PRD feature.
- Pin versions (Node, JDK 17, Android SDK, Expo SDK) in the CI workflow so the APK build stays reproducible.
- Keep generated artifacts (`node_modules`, `android/build`, `*.apk`, `.expo`, `dist`) out of Git.

## Working conventions

- Work only on the current branch. Do not create, switch to, or push to other branches.
- Small, focused commits with clear messages ("feat(photo): hit 300KB target", "ci: add APK workflow").
- When you finish a task, report: files changed, what was verified, and what you intentionally did **not** touch.
- If you cannot verify something (e.g. real-device behaviour), say so instead of claiming it works.

## Suggested order of work (only when approved)

1. `PRD.md` + `AGENTS.md` → **stop for approval** ✅ (this step)
2. Minimal Expo RN scaffold + four-screen navigation (nothing else)
3. Photo Editor flow: pick → crop → background → 300/100/50KB → save to gallery
4. Signature Editor flow: pick → white background → resize → compress → save
5. Saved Files list
6. GitHub Actions APK workflow → verify install + success check on device
