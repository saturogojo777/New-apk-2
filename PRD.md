# PRD — Photo Size Fixer Pakistan

| Field | Value |
|---|---|
| Product | Photo Size Fixer Pakistan |
| Platform | Android (APK) |
| Tech | React Native with Expo (prebuild / EAS-free local Gradle build) |
| Build | GitHub Actions → `assembleRelease`/`assembleDebug` → APK artifact |
| Status | **v1 feature complete** — release APK published (v1.0.1 install fix), **device test pending** |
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

**Gap this app fills:** an offline, no-login, no-cost Android app that crops a photo to a document preset and compresses it to a chosen file-size limit — plus a matching signature editor — saving the result to the phone gallery and to the app's own folder.

*Note: changing a photo's background (white/blue/red) is **not** in v1 — see §7. A later version may do it with free on-device ML Kit segmentation.*

## 2. Goals

1. Work fully offline: picking, preset choice, cropping, compression and saving all happen on the device.
2. Hit a real file-size target (300KB / 100KB / 50KB) and prove it before saving.
3. Be usable by a non-technical person in under one minute, with no login, no ads, no upsell.
4. Keep the user's photos on the user's phone — nothing is uploaded.

## 3. Non-goals (v1)

See §7 Out of Scope.

## 4. Target user

A phone-only user in Pakistan (mid/low-end Android) preparing documents for NADRA, passport, CNIC or a job portal. **UI language is English only in v1** — no Urdu and no Roman Urdu labels.

## 5. MVP screens

Exactly four screens, reachable from Home. No other screens in v1.

### 5.1 Home
- App title + one-line explanation ("Resize photos & signatures for Pak-ID, CNIC, passport and job forms. Works offline.").
- **Three cards only**:
  1. **Photo Editor**
  2. **Signature Editor**
  3. **Saved Files**
- Optional short "How it works" line (pick → crop → choose KB → save). No settings screen.

### 5.2 Photo Editor
- Step 1: **Pick photo from gallery** (Android photo picker; no camera capture in v1).
- Step 2: **Choose preset** — user selects one **before** cropping:
  | Preset | Output size |
  |---|---|
  | Passport | 35 × 45 mm (~413 × 531 px @300 DPI) |
  | Square | 600 × 600 px (also covers 2 × 2 inch forms) |

  The crop box aspect ratio follows the chosen preset; exported resolution equals the preset's pixel size.
- Step 3: **Crop** — draggable/zoomable crop box locked to the selected preset's aspect ratio.
- Step 4: **Compress target** — 300KB / 100KB / 50KB. Default 300KB.
- Step 5: **Save** to app folder + gallery, and show the final file size against the target, e.g. "Saved — 287KB (target 300KB)".
- Inline tip on this screen: **"Use a photo with a plain background."**
- Basic controls only: pick, preset, crop, KB target, save, back. No background change, no filters, no stickers, no text.

### 5.3 Signature Editor
- Step 1: **Pick signature image** from gallery.
- Step 2: **Make background white** — convert near-white/transparent background to clean white and darken the strokes enough to stay legible (offline image processing, no AI API). **This stays in v1** — it is achievable without AI segmentation, unlike photo background replacement.
- Step 3: **Resize** — crop/scale to a signature aspect ratio suitable for forms (wide, thin).
- Step 4: **Compress target** — same 300KB / 100KB / 50KB options; 50KB is the practical default for signature uploads.
- Step 5: **Save** to app folder + gallery, and show final file size.

### 5.4 Saved Files
- Every save writes **two copies**: one in the app's own folder and one in the phone gallery (Pictures/PhotoSizeFixer). The list reads the app-folder copy, so it never breaks if the gallery file is deleted by the user.
- List of files the app has saved, newest first: thumbnail, type (Photo / Signature), file size, and date/time.
- Tap an item to view it full size; option to re-open/share with the system share sheet or delete the entry from the list (deleting removes both copies).
- Empty state: "No saved files yet."
- This list is local app state only (see §6 data note) — no cloud, no account.

## 6. MVP features (functional requirements)

| # | Feature | Requirement |
|---|---|---|
| F1 | Pick photo from gallery | Opens Android photo picker; supports common JPEG/PNG images; cancel returns cleanly to the screen. |
| F2 | Photo presets | Two presets: **Passport 35 × 45 mm** and **Square 600 × 600** (the old *2 × 2 inch* preset was dropped in v1.0.2 — it exported the same 600 × 600 pixels, so it was a duplicate choice). User selects the preset **before** cropping; it drives the crop ratio and the exported pixel size. Changing the preset after picking keeps the photo and re-crops it (centred) at save time. |
| F3 | Crop to preset size | Crop box fixed to the selected preset's aspect ratio; user pans/zooms the image inside it; exported image uses the preset's pixel dimensions. |
| F4 | Compress under 300KB / 100KB / 50KB | User picks one target. App encodes the image and **loops quality/scale down until the encoded file is at or below the target**, then shows the achieved size. If the target is unreachable, the app reports the smallest size it could produce instead of silently saving a bigger file. |
| F5 | Save (app folder + gallery) | Writes the final file to the app's private folder **and** to the device gallery (Pictures/PhotoSizeFixer) via a local media library module; requires the minimal Android storage permission for the target API level. |
| F6 | Signature: pick image | Same picker as F1. |
| F7 | Signature: white background | Near-white/transparent areas become pure white; strokes preserved and slightly darkened for scan legibility. |
| F8 | Signature: resize + compress | Crop/scale to signature ratio, then the same compression loop to the chosen KB target. |
| F9 | Saved Files list | Reads the **in-app copy** (not the gallery) so entries survive gallery deletion; local record (name, type, size, timestamp); re-open/share/delete from list. |

**Data note:** the "Saved Files" list is stored on the device only (app folder + a small local index file). This is not a database feature and not a cloud feature. Each saved image exists twice — app folder and gallery — and the app shows the app-folder copy, so the list stays valid even if the user deletes the gallery image.

**Excluded by decision:** photo background replacement (white/blue/red) is **not** a v1 feature at all — no UI, no promise. It would need segmentation; v2 may use free on-device **ML Kit** segmentation.

**Compression approach (implementation note, no paid service):** re-encode locally with an offline encoder, stepping quality down (and resolution only if required) until the byte size meets the target. Must verify actual bytes on disk, not an estimate.

## 7. OUT OF SCOPE for v1

Explicitly **not** built in v1 — do not add these:

- Login / signup / accounts / OTP.
- Payments, subscriptions, in-app purchases, paywalls, watermarks.
- Cloud storage, cloud sync, backend server, database.
- **Photo background feature of any kind — no white/blue/red background, no background removal, no UI promise.** Without AI segmentation it cannot work acceptably, so v1 ships no background feature for photos. Instead the Photo Editor shows the tip: "Use a photo with a plain background." **v2 may use free on-device ML Kit segmentation** to unlock this.
- Any AI background removal API or paid image API (and no AI segmentation at all in v1).
- Ads / ad SDKs / analytics SDKs.
- Internet dependency of any kind — the app must work in airplane mode.
- **Urdu / Roman Urdu UI or labels — English only in v1.**
- Camera capture, batch processing, PDF output, print, OCR, form autofill, dark mode, onboarding tour.
- iOS build.

## 8. Success check (definition of done for v1)

> I can pick a photo, choose 300KB, save it, and the saved file is under 300KB.

Concretely, v1 is accepted when, on a real Android device with the APK installed and the phone in airplane mode:

1. Open app → Photo Editor → pick a photo from gallery.
2. Select the Passport preset, crop, choose **300KB**.
3. Tap Save.
4. The app shows the saved size, and the file is **< 300 KB** when checked in a file manager / gallery details.
5. Repeating with 100KB and 50KB also produces files under those limits.
6. Both presets (Passport, Square) export at their stated pixel dimensions.
7. Signature flow: pick signature image → white background → 50KB → save → file in gallery is < 50 KB.
8. Saved Files lists all of the above with correct sizes, and **still lists them after the gallery copies are deleted**.

## 9. Technical constraints

- React Native + Expo (managed config with prebuild so `android/` can be built by Gradle).
- APK produced by a **GitHub Actions** workflow (node + JDK 17 + Android SDK, cached Gradle) and uploaded as a workflow artifact / release asset.
- Only free/open-source libraries. No paid APIs, no keys, no `.env` secrets.
- Works offline: no runtime network calls in app code.
- Keep the dependency list minimal; every added package must serve a feature above.
- **Release APK (Task 5):** `assembleRelease`, **arm64-v8a only** (`-PreactNativeArchitectures=arm64-v8a`), minify + resource shrinking on with ProGuard keep rules for Skia, Gradle cache in CI, artifact **`photo-size-fixer-release-apk`**.
- **Signing (Task 5):** signed with the **Android debug keystore** — for personal sideloading only. No secrets in the repo, no Play Store signing yet. A real upload key must replace it before any store release.

## 10. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Hard to hit exactly 50KB for a full-size passport photo at 413×531 | Allow resolution reduction as a second step after quality, and always report the achieved size. |
| Users expect the app to fix a messy background | Feature removed from v1; show the tip "Use a photo with a plain background." and never imply background removal in UI copy. Revisit in v2 with free on-device ML Kit segmentation. |
| User deletes the gallery copy and loses the entry | Each save also stores a copy in the app folder; Saved Files reads that copy. |
| Android storage permissions differ by API level | Use the gallery-save API appropriate for the target SDK; request only the minimum. |
| Expo/Gradle build flakiness in CI | Pin Node, JDK, Gradle and Expo SDK versions in the workflow; cache Gradle + npm. |

## 11. Delivery plan

1. **Done:** `PRD.md` + `AGENTS.md` created, then stopped for approval.
2. **Done:** rev. 2 — owner decisions applied to both docs, stopped again for approval.
3. **Done — Task 1:** minimal Expo RN scaffold, English only, four screens (Home with 3 cards + three title-only placeholders), **and the GitHub Actions Android APK workflow as part of Task 1, not later**:
   - triggers on every push (+ manual `workflow_dispatch`)
   - pinned Node 22.22.3, JDK 17 (temurin), Expo SDK 58 (`expo@58.1.5`, RN 0.88.2)
   - `expo prebuild --platform android` → `./gradlew assembleDebug`
   - APK uploaded as workflow artifact **`photo-size-fixer-debug-apk`**
   - no signing keys, no secrets
4. **Done — Task 2 (Photo Editor end to end):** preset (Passport 413×531 / Square 600×600 / 2×2 inch 600×600) → in-picker crop via `expo-image-picker` → exact-pixel resize via `expo-image-manipulator` → compression loop (JPEG quality 0.9 → 0.1 in 0.1 steps, real bytes checked on disk, then 10% dimension steps) → copy to app folder + `Pictures/PhotoSizeFixer` gallery album (`expo-media-library`, permission asked only on save) → local index record written for the Saved Files task. **KB = 1000 bytes**, so a 300KB target is ≤ 300,000 bytes and stays "under 300KB" in any file manager.
5. **Done — Task 3 (Signature Editor):** pick with 3:1 crop → offline white background via `@shopify/react-native-skia` (grayscale + levels stretch: luminance < 0.35 → black, > 0.75 → pure white, transparent pixels composited over white) → export 600×200 JPEG → before/after preview → target 50KB (default) / 100KB / 300KB → **reuses the Task 2 compression loop unchanged** → app folder + gallery + index record with `type: "Signature"`.
6. **Done — Task 4 (Saved Files):** reads `index.json` on open, newest first; thumbnail from the app-folder copy, type + preset/dimensions, KB (real file size when present) and date/time; empty state "No saved files yet."; tap opens a full-size view in the same screen (Back to list, Share via `expo-sharing`, Delete with confirmation); delete removes the app-folder file, the `index.json` record and the gallery asset by `galleryAssetId`, and still removes the entry if the gallery delete fails; a record whose file is gone is shown as missing and can be removed without crashing.
7. **Done — Task 5 (release APK):** workflow builds `assembleRelease` (arm64-v8a, minify + shrink resources, Skia keep rules, Gradle cache), signed with the debug keystore for personal installs, artifact `photo-size-fixer-release-apk`; app icon (blue / white photo frame / "KB") and adaptive icon added; version 1.0.0, versionCode 2; Saved Files now stays silent when a gallery asset was already deleted by the user.
8. **Done — Task 8 (UI refresh, v1.0.3):** approved visual concept A (clean white + blue, `design-concepts/home-a.png`, `photo-editor-a.png`, `signature-a.png`, `saved-files-a.png`) implemented as a **presentation-only** change: design tokens in `src/theme.js`, reusable `ScreenHeader` and `AppIcon` (icons drawn with the existing Skia dependency — no icon library), card layout and larger type on all four screens. No behaviour, flow or feature changes; version 1.0.3 / versionCode 5.
9. **Done — Task 7 (save fixes, v1.0.2):** the device test showed a 0-byte gallery copy and a 0KB banner. Root cause: `File.copy()` in expo-file-system is an async native function and was not awaited, so the size was measured mid-write and the media library was given an incomplete file. Fixed by awaiting the copy, re-reading the size from disk, verifying the gallery asset and deleting empty ones. Also in v1.0.2: preset change keeps the photo (re-cropped at save), duplicate 2 × 2 inch preset removed, shorter photo preview, Saved Files back control moved into the fixed header, banner reads "Saved - 46KB (under 300KB limit)".
9. **Done — Task 6 (install fix, v1.0.1):** the v1.0.0 APK was **v2-signature-only with `extractNativeLibs=false`** (AGP disables JAR/v1 signing when `minSdk = 24`), which OPPO/ColorOS rejects as "package appears to be invalid". Fixed by `extractNativeLibs=true` (legacy native-lib packaging) and **arm64-v8a + armeabi-v7a** via `plugins/withReleaseBuildConfig.js`, plus a CI step that re-signs the APK with `apksigner` for **v1 + v2** (AGP 9 emits only v2 when minSdk is 24). Verification must run `apksigner verify --min-sdk-version 23`, because apksig skips the JAR (v1) check at minSdk 24 and reports v1 false even when the signature is present. `versionCode 3` / `1.0.1`; minify stays on. Releases are now **create-once/immutable** in CI (v1.0.0 is frozen; v1.0.1 published separately).
8. **Pending — device test:** install the release APK and run the §8 success check on a real phone (photo 300KB, signature 50KB, Saved Files, Share, Delete).

## 12. Resolved decisions (owner-approved, 2026-12-30)

| Topic | Decision |
|---|---|
| Photo background (white/blue/red) | **Removed from v1 entirely** — no feature, no UI promise. Not feasible without segmentation. Show tip: "Use a photo with a plain background." v2 may use free on-device ML Kit segmentation. |
| UI language | **English only.** No Urdu, no Roman Urdu labels in v1. |
| Photo presets | **Passport 35 × 45 mm, Square 600 × 600.** (2 × 2 inch removed in v1.0.2 — identical 600 × 600 output.) User selects the preset before crop — not passport-only. |
| Home | **3 cards:** Photo Editor, Signature Editor, Saved Files. **4 screens total** including Home. |
| Saved Files storage | Keep a **copy inside the app folder plus the gallery copy**, so the list survives gallery deletion. |
| Signature white background | **Stays in v1** — achievable without AI, unlike photo background replacement. |

No open questions remain for v1.
