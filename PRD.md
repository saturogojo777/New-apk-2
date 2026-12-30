# PRD — Photo Size Fixer Pakistan

| Field | Value |
|---|---|
| Product | Photo Size Fixer Pakistan |
| Platform | Android (APK) |
| Tech | React Native with Expo (prebuild / EAS-free local Gradle build) |
| Build | GitHub Actions → `assembleRelease`/`assembleDebug` → APK artifact |
| Status | v1 scope awaiting approval |
| Owner | Repo owner |

---

## 1. Problem

People in Pakistan regularly need to submit photos and signatures in strict digital formats:

- **Pak-ID / NADRA applications** — photo must be passport-style on a plain background at a fixed size.
- **CNIC / NICOP / POC** forms — same photo and signature size + file-size limits.
- **Passport applications** — fixed photo dimensions, plain background.
- **Job applications / university forms / online portals** — portals reject uploads with messages like "photo must be under 300KB", "signature under 50KB".

Today these people:

- Pay a shop (photocopy/studio) for a simple resize.
- Use desktop websites that need internet, add watermarks, or upload their personal photos to someone else's server — a privacy problem for ID documents.
- Fail portal uploads because they have no way to hit an exact KB target on their phone.

**Gap this app fills:** an offline, no-login, no-cost Android app that crops a photo to passport size, gives a plain white/blue/red background, and compresses it to a chosen file-size limit — plus a matching signature editor — saving the result to the phone gallery.

## 2. Goals

1. Work fully offline: picking, cropping, background, compression and saving all happen on the device.
2. Hit a real file-size target (300KB / 100KB / 50KB) and prove it before saving.
3. Be usable by a non-technical person in under one minute, with no login, no ads, no upsell.
4. Keep the user's photos on the user's phone — nothing is uploaded.

## 3. Non-goals (v1)

See §7 Out of Scope.

## 4. Target user

A phone-only user in Pakistan (mid/low-end Android) preparing documents for NADRA, passport, CNIC or a job portal. Expects Urdu-friendly labels eventually, but v1 ships English UI.

## 5. MVP screens

Exactly four screens, reachable from Home. No other screens in v1.

### 5.1 Home
- App title + one-line explanation ("Resize photos & signatures for Pak-ID, CNIC, passport and job forms. Works offline.").
- Four large buttons/cards:
  1. **Photo Editor**
  2. **Signature Editor**
  3. **Saved Files**
- Optional short "How it works" line (pick → crop → choose KB → save). No settings screen.

### 5.2 Photo Editor
- Step 1: **Pick photo from gallery** (Android photo picker; no camera capture in v1).
- Step 2: **Crop to passport size** — draggable/resizable crop box locked to the passport aspect ratio, with the standard preset shown (35 × 45 mm; ~413 × 531 px @300 DPI). Output export resolution follows the preset.
- Step 3: **Background option** — White / Blue / Red. Applied as a plain solid background on the exported image (offline canvas fill; no AI segmentation in v1).
- Step 4: **Compress target** — 300KB / 100KB / 50KB. Default 300KB.
- Step 5: **Save to gallery** + show the final file size and the target, e.g. "Saved — 287KB (target 300KB)".
- Basic controls only: pick, crop, background, KB target, save, back. No filters, no stickers, no text.

### 5.3 Signature Editor
- Step 1: **Pick signature image** from gallery.
- Step 2: **Make background white** — convert near-white/transparent background to clean white and darken the strokes enough to stay legible (offline image processing, no AI API).
- Step 3: **Resize** — crop/scale to a signature aspect ratio suitable for forms (wide, thin).
- Step 4: **Compress target** — same 300KB / 100KB / 50KB options; 50KB is the practical default for signature uploads.
- Step 5: **Save to gallery** + show final file size.

### 5.4 Saved Files
- List of files the app has saved, newest first: thumbnail, type (Photo / Signature), file size, and date/time.
- Tap an item to view it full size; option to re-open/share with the system share sheet or delete the entry from the list.
- Empty state: "No saved files yet."
- This list is local app state only (see §6 data note) — no cloud, no account.

## 6. MVP features (functional requirements)

| # | Feature | Requirement |
|---|---|---|
| F1 | Pick photo from gallery | Opens Android photo picker; supports common JPEG/PNG images; cancel returns cleanly to the screen. |
| F2 | Crop to passport size | Crop box fixed to passport aspect ratio (35:45); user pans/zooms the image inside it; exported image uses the preset's pixel dimensions. |
| F3 | White / blue / red background | Three options; selected color becomes the exported background. Solid color only. |
| F4 | Compress under 300KB / 100KB / 50KB | User picks one target. App encodes the image and **loops quality/scale down until the encoded file is at or below the target**, then shows the achieved size. If the target is unreachable, the app reports the smallest size it could produce instead of silently saving a bigger file. |
| F5 | Save to gallery | Writes the final file to the device gallery (Pictures/PhotoSizeFixer) via a local media library module; requires the minimal Android storage permission for the target API level. |
| F6 | Signature: pick image | Same picker as F1. |
| F7 | Signature: white background | Near-white/transparent areas become pure white; strokes preserved and slightly darkened for scan legibility. |
| F8 | Signature: resize + compress | Crop/scale to signature ratio, then the same compression loop to the chosen KB target. |
| F9 | Saved Files list | Local record of what the app saved (name, type, size, timestamp); re-open/share/delete from list. |

**Data note:** the "Saved Files" record is stored on the device only (local storage/file system). This is not a database feature and not a cloud feature — the source of truth remains the saved image in the gallery.

**Compression approach (implementation note, no paid service):** re-encode locally with an offline encoder, stepping quality down (and resolution only if required) until the byte size meets the target. Must verify actual bytes on disk, not an estimate.

## 7. OUT OF SCOPE for v1

Explicitly **not** built in v1 — do not add these:

- Login / signup / accounts / OTP.
- Payments, subscriptions, in-app purchases, paywalls, watermarks.
- Cloud storage, cloud sync, backend server, database.
- Any AI background removal API or paid image API (and no AI segmentation at all in v1).
- Ads / ad SDKs / analytics SDKs.
- Internet dependency of any kind — the app must work in airplane mode.
- Camera capture, batch processing, PDF output, print, OCR, form autofill, Urdu localization, dark mode, onboarding tour.
- iOS build.

## 8. Success check (definition of done for v1)

> I can pick a photo, choose 300KB, save it, and the saved file is under 300KB.

Concretely, v1 is accepted when, on a real Android device with the APK installed and the phone in airplane mode:

1. Open app → Photo Editor → pick a photo from gallery.
2. Crop to passport size, choose a background, choose **300KB**.
3. Tap Save.
4. The app shows the saved size, and the file in the gallery is **< 300 KB** when checked in a file manager / gallery details.
5. Repeating with 100KB and 50KB also produces files under those limits.
6. Signature flow: pick signature image → white background → 50KB → save → file in gallery is < 50 KB.
7. Saved Files lists all of the above with correct sizes.

## 9. Technical constraints

- React Native + Expo (managed config with prebuild so `android/` can be built by Gradle).
- APK produced by a **GitHub Actions** workflow (node + JDK 17 + Android SDK, cached Gradle) and uploaded as a workflow artifact / release asset.
- Only free/open-source libraries. No paid APIs, no keys, no `.env` secrets.
- Works offline: no runtime network calls in app code.
- Keep the dependency list minimal; every added package must serve a feature above.

## 10. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Hard to hit exactly 50KB for a full-size passport photo at 413×531 | Allow resolution reduction as a second step after quality, and always report the achieved size. |
| "Background" expectation may be "remove my background" | PRD explicitly states solid background fill in v1; AI removal is out of scope and must not be implied in UI copy. |
| Android storage permissions differ by API level | Use the gallery-save API appropriate for the target SDK; request only the minimum. |
| Expo/Gradle build flakiness in CI | Pin Node, JDK, Gradle and Expo SDK versions in the workflow; cache Gradle + npm. |

## 11. Delivery plan (after PRD approval)

1. **This step (done):** `PRD.md` + `AGENTS.md` only, then stop for approval.
2. Scaffold minimal Expo React Native app + navigation for the four screens (no extra screens).
3. Implement F1–F5 (photo flow) end to end.
4. Implement F6–F8 (signature flow).
5. Implement F9 (Saved Files list).
6. Add GitHub Actions APK workflow; verify artifact installs and passes §8 on a device.

## 12. Open questions for the owner

1. Default passport preset: keep 35 × 45 mm (~413 × 531 px) as the only v1 preset, or also show a plain "square" and "2 × 2 inch" option? (PRD currently: one preset only.)
2. Should Saved Files keep a copy of the image inside the app, or only list what was written to the gallery? (PRD currently: list + gallery is the source of truth.)
3. Is English-only UI acceptable for v1?
