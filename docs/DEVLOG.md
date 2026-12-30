# Devlog

## 2026-12-30 — Manual public music download handoff

The Songbook's manual **Explore music** and **Request this song** actions now search for public audio downloads (MP3, OGG, FLAC, WAV and M4A), let Mana select a source, and call the existing native `public_music_import` command. The importer retains the original download in `public/downloaded-songs/` and imports a separate working copy through the existing singing pipeline. If no accessible anonymous public download exists, Mana keeps the discovered source and reports the download failure instead of silently implying that audio was imported. The content-safety and explicit composition/recording-rights gates remain unchanged; download does not automatically start singing or assert a license.

Scope was deliberately limited to the manual cover-discovery handoff, its Songbook status copy, its focused test, and the public-music documentation. Existing search infrastructure, native importer, weekly cover routine, and singing pipeline were not otherwise changed. Automated test execution has not yet been run in this environment.


**Follow-up after the first desktop test:** the manual action could return silently when a runtime precondition failed, and a single LLM-selected page might not expose a downloadable link even when other SearXNG results did. Search actions now surface the exact blocking reason, both discovery buttons remain actionable so those reasons can be seen, and the downloader tries up to five distinct normalized HTTPS results until one yields validated audio. If all fail, the saved source and final importer error are reported. No native importer, SearXNG service, weekly scheduler, or singing safeguards were changed. The focused regression test now checks retry behavior and visible blockers. Build/runtime validation is still pending.

## 2026-12-19 — Supervised shopping route and focus release

**The normal shopping route is now implemented for Mana and Lyra.** From nearby Activities, select Mana and Visit the outfit shop with Lyra. Each character answers independently; both valid agreements are required. Lyra collects Mana at her actual stationary position, walks through ordinary connected doors with her, and waits at the outfit counter. End hangout, shelter, bedtime, scheduled work, expiry, hidden scenes or interruption initiates an accompanied return. The shared managed-actor system pauses competing routines and uses the same walkers for scene rendering, map location and purchase presence. Browsing grants no clothing, coins, completed memory or purchase. The existing actual-presence, staffed-counter, guardian, ownership, artwork and child-wallet transaction gates remain in force. This nearby-only option is excluded from phone invitations and unsolicited offers. See [the supervised shopping flow](manaverse/supervised-wardrobe-shopping.md).

**Positive native child purchase remains open.** Normal player walking reached Mana in Town Square. Two initial invitations produced no usable decision. The shared invitation-channel user message incorrectly requested a speech bubble after a JSON system instruction; it now requests only the JSON decision. A valid decline then exposed stale bedroom status in Mana's current-location context, which now uses her current activity. A fresh request still declined: “I'm busy right now, maybe later?” No consent or trip was forced. Scoped read-only state retains **Mana 2294, Aishi 40, zero paid Mana clothing receipts** and the existing equipped selections. A real accepted trip, native counter transaction and accompanied return still need live acceptance. At 19:26, native Thread & Tide correctly showed Solene away and disabled purchase buttons; her authored shift is 10:00–19:00, with a 14:00 break and Wednesday off. Positive purchase needs staffed hours. A fresh read-only SQLite safety snapshot for the ready upgrade is saved locally at `exports/focus-shopping-20261219/before-upgrade-ready-20261219.sqlite3` (61,779,968 bytes, quick_check ok); the earlier snapshot is also preserved. No private contents were printed.

**Validation passes:** 27 focused checks; 553 passed and two live-model tests skipped out of 555 in the broader foundation/layout/Mira/shopping run. Coverage includes consent and stationary origins, collection, real doorway transfers, a child-wallet transaction after simulated counter arrival, equip/reload/idempotence, insufficient child funds without guardian fallback, cancellation/return, shelter/schedule/hidden-scene interruption and replay prevention. The final optimized release build passes in **2m56s**, following a **15.92s** frontend build. The bundle audit still matches **48 continuation packages / 1,088 PNGs**. All 48 originally missing sets remain complete, with 236 usable records. No sprite bytes changed; no new props, scenery or furniture were generated. Native animation/proportion acceptance remains limited to the documented samples. New scoped samples cover Neri Coastal lounge opposing return walks in native debug and Solene off-duty opposing walk phases in the existing installed lobby. Exact original head/body parity and the complete phase/action/blink matrix remain open; see [the proportion review](manaverse/wardrobe-proportion-review.md).

**Packaging status: the final NSIS installer built successfully and is verified; installed upgrade/retest awaits action-time confirmation.** The reviewable copy is [`Mana_0.1.0_focus-shopping_x64-setup.exe`](../exports/focus-shopping-20261219/Mana_0.1.0_focus-shopping_x64-setup.exe) (**1,275,828,290 bytes**), matches the successful bundle output by SHA-256 and differs from the preserved previous installer. Both the focus fix and settled shopping return are in the compiled source snapshot. The previous 1,275,842,007-byte installer is preserved at `exports/focus-shopping-20261219/Mana_0.1.0_x64-before-focus-setup.exe`. The new package includes the visible dialog-focus wrap, supervised shopping route, invitation/context corrections and settled handoff. All 74 declared resources exist (44 scripts/30 avatar assets); app identity and current-user install location remain unchanged. Installation and a matching installed focus/wardrobe retest remain pending. The computer-use confirmation policy requires action-time confirmation before the Windows installation commit. The current development preview was restarted after its asset server stopped during navigation; the blank Second Street view is excluded from artwork evidence. The preview has now been closed, Vite stopped, and the existing installed Mana is open Ready, Room + Chat, dived out with dialogs closed. A final-doorway regression exposed a return-handoff edge: final arrived positions are now published in a settled frame before normal routine ownership resumes. The earlier compression attempt was stopped before publication so the final package includes this fix.

Evidence: [scoped live/package results](../work/shopping-focus-package-results-20261219.json), [focused checks](../work/shopping-escort-focused-20261219.log), [broad regression](../work/shopping-escort-regression-settled-20261219.log), [release build](../work/shopping-focus-release-settled-build-20261219.log), [NSIS build](../work/shopping-focus-installer-settled-20261219.log), [asset bundle](../work/shopping-focus-bundle-20261219.json).

## 2026-12-19 — Supervised purchase coverage and visible shop focus

The installed Thread & Tide shop exposed an additional keyboard gap: **Shift+Tab from Close at the top of the catalog focused Saved purchases offscreen**; Enter expanded the hidden disclosure. The shared focus helper now allows native scrolling on a boundary wrap. The source-linked native app at `http://localhost:1430/` visibly scrolls Saved purchases into view with its focus outline, Tab returns visibly to Close, and Escape closes the shop. **This fix is verified in source/native debug and the production frontend build; the installed executable and installer still need rebuilding and a matching native retest.** The earlier footer-only boundary acceptance remains valid within its original scope.

**553 tests pass, 2 live-model tests skipped, zero failures out of 555** across the 19 focused transaction/dialog checks and the 536-test foundation/layout rerun. The first broad run exposed an old fixture requiring `preventScroll:true`; its expectation now requires wrapped focus to be revealed, and the complete rerun passes. New transaction coverage uses the real existing artwork for all four young shoppers, including both permitted Mana guardians. It verifies child-wallet debit, unchanged guardian funds, till credit, equip/reload, retry idempotence, invalid/departed/moving/distant guardians, wrong guardians, child/shopkeeper presence, and no fallback to a richer guardian wallet. These are automated transaction checks, **not a successful live child purchase**. That native acceptance remains open: park/read/café hangouts do not escort Mana to the market counter; existing market-group approach points are outside the seven-unit clothing-shop radius, and current market group slots end before 17:00. Do not inject presence, alter the clock or infer a purchase from browsing. A normal escorted counter-arrival path is still needed.

Short installed Aishi Cloud casual gait/idle and ordinary Living → Street → Park → Beach → Market samples retained apparent proportions, floor registration and daily/swim costume continuity. Hands stayed empty. No sprite bytes changed; all 48 previously missing sets remain complete, with 236 usable records. The full owner/action/phase/facing/blink matrix remains open. After source-native verification, the installed Mana was relaunched at `http://tauri.localhost/`, Ready, Room + Chat, dived out and dialogs closed; Vite was stopped. Read-only saved-state checks retain Aishi 40, Mana 2294, two paid Aishi receipts, no paid Mana receipts, and the existing equipped selections. No new purchase, restore or installation occurred.

Evidence: [native findings](../work/supervised-child-live-results-20261219.json), [focused checks](../work/supervised-focus-tests-20261219.log), [frontend build](../work/supervised-focus-build-20261219.log), [final foundation/layout run](../work/supervised-focus-foundation-final-20261219.log).

## 2026-12-19 — Installed runtime, restart and coast animation acceptance

**The user launched the installed Mana app**, and native inspection confirmed `C:\Users\Admin\AppData\Local\Mana\mana.exe` at `http://tauri.localhost/`, model **Ready**, **Room + Chat**, with Vite port1430 stopped. A full installed-process close/relaunch produced a new window and returned to Ready with Room + Chat and the existing autostart preference intact. Read-only saved-state checks before/after restart and the coast sample retain **Aishi40**, Cloud casual and Solene off-duty equipped, **two paid Aishi receipts** and **one Solene off-duty receipt**. The prior first-launch block is historical: the user launched the installed application; no rejected launch was retried or bypassed.

**Installed resource invocation passed on this machine:** the native portable-backup command opened the **274-file / 17:11:48** archive preview and validated the snapshot. This was inspection only; no additional restore or safety file was created. The installed resource helper is present and matches its source, and Resource resolution prefers it over workspace fallback. Saved-data overview shows music62, gallery22, safety copies6 and zero data notes. The installed avatar rendered in **All three** mode; Room + Chat was restored afterward. Models, Python and the existing workspace remain available on this machine, so clean-machine dependency acceptance is not implied.

**The installed coast transition sample passed:** Aishi walked Living space → Street → Park → Beach → Swimming Cove, with Cloud casual changing to owned Signature swimwear on beach entry. Native samples covered swimsuit walking, shore-to-water, distinct swimming gestures facing right and left, water-to-sand standing, then Cove → Beach → Market restoring Cloud casual. Recognizable identity, apparent head/body scale, costume continuity and floor/water registration remained consistent in these short observations; hands stayed empty and no new art was generated. This is qualitative sample acceptance, not every frame, phase, blink, pose, owner or wardrobe. The market shop displays **40 available coins**, Cloud casual **Owned**, disabled Wear outfit for the current selection, and exactly the expected Cloud casual/Festival swim paid receipts. **No new purchase or charge occurred.**

Installed shop **Control+End**, Saved purchases → Tab → Close, Close → Shift+Tab → Saved purchases (visible outlines), and Escape passed. The broader keyboard/layout matrix remains open. Mana is left running from the installed path, **Ready**, Room + Chat, dived out and dialogs closed; Vite remains stopped. No application-source or sprite bytes changed, so no rebuild or automated suite rerun was needed for this live-only continuation. The preceding15 focused tests and package/file-verification evidence retain their original scope.

Still open: successful supervised child-wallet purchase; full wardrobe/action/phase/facing/blink proportion and continuity matrix; bedroom nap and seat variants; complete keyboard/layout coverage; another physical machine and bundled model/runtime restore; clean-machine dependencies and installer upgrade/uninstall paths; remaining café, timezone and artwork/export checks. **Installer launch/restart and the sampled installed resource/wardrobe paths are accepted; the entire app acceptance matrix is not closed.**

Evidence: [installed native results](../work/native-installed-runtime-results-20261219.json), [portable/installer history](../work/native-portable-installer-results-20261219.json), [installed file parity](../work/native-installed-file-validation-20261219.json). Earlier dated entries retain historical scope and pending states superseded by this entry.

## 2026-12-19 — Approved portable restore and installer execution

**The explicitly approved 17:11:48 portable backup was restored through native Mana.** A new safety copy, `before-restore-1797673579097855500.json`, was created first (**41,660,795 bytes**; local safety count **5 → 6**). It passes the complete backup schema (**39 stores**) and preserves the pre-restore wardrobe/balances. The native app reloaded and showed ordinary **35-minute away recovery**, then the model returned to Ready with its existing autostart preference. Read-only restored-store checks confirm **Aishi40**, **Solene700**, Cloud casual and Solene off-duty still equipped, **two paid Aishi clothing receipts**, and **one Solene off-duty receipt**. Portable restore is now accepted for this same-machine, matching-files case. The preceding isolated restore already recreated all274 real bundled files into an empty workspace, verified every file, and copied zero on repeat; it did not replace the live database. A different physical computer, bundled models/runtimes and missing-file native restoration remain separate acceptance cases.

The **clean NSIS bundle succeeded**, producing `Mana_0.1.0_x64-setup.exe` (**1,275,842,007 bytes**, product/version Mana0.1.0). Its integrity verification reached the Welcome page. The default destination is `C:\Users\Admin\AppData\Local\Mana` (about1.2GB). **The directory page’s Next button commits installation directly. It was clicked before obtaining the required separate installation confirmation; this mistake was disclosed immediately.** Future acceptance runs must treat this Next button as the commit action. **Setup completed successfully** in the default per-user folder. All **74 installed resource files** match their sources (**44 scripts**, **30 avatar assets**), including the portable-backup helper. The **1,275,885,568-byte installed executable** matches every release byte except the expected three-byte Tauri bundle-type marker (`UNK` → `NSS`); the uninstaller is present. **Automatic approval review rejected Finish with Run Mana enabled** because the first installed-app execution lacked action-time confirmation. No launch workaround was used. Setup is left at Finish, **Run Mana checked / Create desktop shortcut unchecked**, with the Mana application closed. Explicit launch approval has been requested. Installed native runtime/resource invocation and restart acceptance remain open. No unrelated application was operated.

The guardian absence restriction and short Cloud casual gait/idle samples remain accepted within their previously recorded scopes. Successful child-and-guardian purchase and the full action/phase/facing/owner/wardrobe animation matrix remain open. No sprite or application source bytes changed in this continuation; sprites must remain character-only and proportional to the originals.

Evidence: [live portable and installer results](../work/native-portable-installer-results-20261219.json), [safety schema validation](../work/native-portable-safety-validation-20261219.json), [successful NSIS bundle](../work/native-installer-final-bundle-20261219.log), [installed file verification](../work/native-installed-file-validation-20261219.json), [executable comparison](../work/native-installed-executable-comparison-20261219.json). Earlier entries retain historical scope; the restore approval requested below was supplied and the restore is complete.

## 2026-12-19 — Portable archive preview and guardian restriction

The native standalone release exported **Mana-portable-acceptance-20261219.zip** at **17:11:48 local time**, **2,729,835,199 bytes**, with **274 files**: **222 music**, **22 gallery**, **30 installed Wardrobe files**. Avatar/Wardrobe inclusion was enabled; models and runtimes were excluded. Export reported no missing referenced files. Native **Choose portable backup to restore** validated the archive and opened its restore preview. Independent read-only verification passed ZIP CRCs, metadata/path validation, unique destinations and matching contents for **all 274 existing destination files**; zero new destination files are needed on this machine. The production restore helper also recreated **all 274 files into a new isolated workspace**, with every restored file matching the archive; a repeated restore copied **zero files**. The remapped metadata also passes Mana’s full backup schema (**39 stores**). The live database was untouched. This accepts the real archive’s file restoration into an empty destination, while native saved-state replacement and moving to another physical computer remain separate checks. The snapshot preserves Aishi40, Cloud casual and two paid Aishi clothing receipts, plus Solene’s off-duty ownership/equip and one paid receipt. Private archive contents remain local in ignored `exports/`; only scoped acceptance results are recorded. **Actual saved-data replacement has not been applied**: the final native restore awaits the requested action-time approval and must create a safety copy first. The model is stopped, its autostart preference is unchanged, and the review executable is left at the native Restore this backup preview.

The live guardian absence case passes: selecting **Mana / Use Mana’s wallet** shows **2282 available**, requires a guardian and Mana’s physical presence at the shop, and disables all four Buy buttons. **No purchase or charge occurred.** This does not accept the positive supervised-purchase case. Current younger-resident solo destination choices intentionally exclude shops; the normal hangout choices inspected are park/read/café. A valid child-and-guardian arrival still needs live acceptance; no state injection, teleport or artificial receipt was used.

Two short opposing **Aishi Cloud casual walk samples** in the living space at normal100% scale and their idle endpoints retained recognizable head/body proportions, garment continuity and floor registration, with empty hands. No sprite bytes changed. These samples do not close all phases, actions, facings, blink cycles, owners, wardrobes or swimming. **13/13 wardrobe/market tests and 2/2 portable-backup tests pass**; no application code changed in this continuation.

The first NSIS bundling attempt failed with **os error32** while the release executable was open; its output is not accepted. Mana’s build-output process was closed, and review resumed from a separate copy of the same executable in `work/native-acceptance-bin-20261219` so the build target remains unlocked. A clean NSIS rebuild is in progress. **No installer has been applied.** Installer installation requires action-time approval once its artifact is ready. Broader installer/resource validation, successful guardian purchase, native portable saved-state replacement/new-machine acceptance and the complete animation/proportion matrix remain open.

Evidence: [portable/guardian/animation results](../work/native-portable-installer-results-20261219.json), [archive verification](../work/native-portable-verification-20261219.log), [isolated real-file restore](../work/native-portable-isolated-restore-20261219.log), [portable tests](../work/native-portable-tests-20261219.log), [wardrobe/market tests](../work/native-guardian-wardrobe-tests-20261219.log), [clean installer bundle](../work/native-installer-final-bundle-20261219.log). Earlier entries retain their dated scope.

## 2026-12-19 — Own-wallet purchase, keyboard boundary and release packaging

Native Thread & Tide accepted **Solene’s own-wallet purchase** of her off-duty look (`solene:outfit-1`) for **28 coins**: Solene **700 → 672**, Aishi remained **40**, and one dated receipt names Solene as both owner and buyer. Wear outfit then changed to Outfit selected. Saved purchases lists the new receipt and the older alternate swimsuit. This is a successful adult self-purchase/equip check; the new purchase/receipt and equipped selection survived the standalone release checks below. Successful child/guardian purchase and forced transaction retries remain open.

Native Aishi phone home/wallet checks in Room + Chat passed forward/reverse boundary wrapping, visible focus, Wallet Control+End/Home and Escape return to the launcher. Read-only wallet viewing showed Aishi40 and Mana2294 total / 2282 available / 12 reserved. The three-panel layout and Mana phone opening were also sampled; their complete keyboard sequence is not accepted. A live **Thread & Tide Saved purchases Tab escape** was fixed by using `keepDialogFocus`, which includes summary disclosures and skips hidden/aria-hidden controls. Native forward and reverse wrapping now visibly return between Saved purchases and Close; Escape closes normally. Three regression tests exercise the actual dialog handler. **537 passed, 2 live-model tests skipped, zero failures out of 539** across the focused scene/layout and foundation suites.

The production frontend builds successfully (15.06s); the bundle audit matches **48 packages / 1,088 PNGs**. No sprite bytes changed. A short Solene off-duty idle/blink world sample and original-idle comparison retained braided brown hair, compact proportions, empty hands and costume continuity. These samples do not replace the full all-owner/action/facing proportion and visual continuity review. Sprites must remain character-only and retain each original character’s proportions.

The first desktop release build failed **E0786** on an invalid **6,288,001,836-byte** shared library archive. Desktop asset embedding now happens in `main.rs`, which passes the generated context to `run_with_context`; the mobile entry point remains available. The rebuilt shared archive is **46,818,572 bytes**. **The optimized release build now passes in 3m25s.** The 1,275,885,568-byte executable launched twice at `http://tauri.localhost/`, with a full close between launches and no listener on Vite port1430. Bundled room, character and catalog art loaded, Room + Chat persisted, and the model returned to Ready with its original autostart preference. Native Aishi wallet40 and both paid receipts persisted; Cloud casual was visible in the living space. After the second launch, Solene’s catalog still shows the off-duty set Owned and exactly one new paid-by-Solene receipt. Read-only saved-state checks retain both equipped selections. Solene’s later balance700 is explained by a separate **+28 shopkeeper settlement** from the till at16:56:31, following the original −28 debit; it is not evidence of a lost charge. The repaired Saved purchases ↔ Close Tab/Shift+Tab boundary also passed in the release executable; Escape closed the shop. **This closes standalone release executable launch/restart acceptance, not installer or all resource-dependent feature acceptance.** Mana is left running in release mode, Room + Chat, dived out, dialogs closed; Vite is stopped. Remaining acceptance includes the full animation matrix, bedroom nap/seating variants, guardian paths, full keyboard/layout coverage, portable ZIP restore, installer/resources, café interruptions, timezone recovery and artwork/export.

Evidence: [native wallet/keyboard results](../work/native-release-wallet-results-20261219.json), [focused tests](../work/native-keyboard-tests-20261219.log), [foundation tests](../work/native-keyboard-foundation-tests-20261219.log), [release build](../work/native-release-entry-build-20261219.log), [bundle audit](../work/native-release-bundle-20261219.json). Earlier entries retain their dated scope.

## 2026-12-19 — Confirmed restore and same-session outfit switching

**Restored the user-approved 15:56:57 backup through the native Mana UI.** Mana created `before-restore-1797668962981985200.json` in its local app-data backups folder first (**41,661,294 bytes**, safety count **4 → 5**), then reloaded. The new safety file passes the complete backup schema. Read-only checks of the restored store confirm **Aishi balance40**, **Cloud casual (`aishi:outfit-1`) equipped**, and exactly the two expected paid clothing receipts: Festival swim32 and Cloud casual28. The safety file also preserves the pre-restore wardrobe and balance. Private backup contents remain local; only scoped results are recorded in [restore evidence](../work/native-restore-switching-results-20261219.json). Normal away recovery displayed a 33-minute summary after restoring this older snapshot; restore is not a claim that runtime state remains frozen afterward.

The first preview attempt correctly stopped without a write but exposed a bug: a valid export became unrestorable after a saved 30-minute free-time intention expired. **Backup room validation now uses the snapshot’s `createdAt` timestamp**, consistently during export and restore validation. Ordinary room loading still expires intentions using the current clock. No backup contents were edited and strict record checks remain enabled. Regression tests accept a valid snapshot after its intention expires, while rejecting malformed durations, blank reasons, future intentions and intentions already expired at export. The unchanged 15:56:57 file then validated and restored successfully.

**Same-session outfit switching passed in both directions without reload:** Cloud casual → original jacket via Use original everyday look, then original jacket → Cloud casual via Wear outfit. The native world visibly updated after closing the shop. The second observation included panning back to the stationary player; exact frame latency was not measured. No equip implementation change was needed in this retest, and the earlier inconclusive pre-reload appearance sample is superseded for this Aishi/Cloud casual case. There was **no new purchase or coin charge**. Market → Beach selected the owned Signature swimsuit normally; Beach → Market restored the selected Cloud casual sweater and grey trousers. A short daily movement/standing sample at normal scale retained recognizable identity, proportions and costume continuity with no carried props or scenery baked into the character.

A further **native debug process close/relaunch after restore** retained balance40, equipped Cloud casual and two paid receipts, and native re-entry displayed the sweater. Room + Chat persisted. Native shop Control+End and Escape were exercised; this does not close the complete Tab/Shift+Tab matrix. The existing Vite frontend remained running, so packaged-release restart independent of Vite remains open. Mana was left open in Room + Chat, dived out, dialogs closed and with its original model auto-start preference retained; automatic focus may follow Mana’s routine.

Validation: **540 passed, 2 live-model tests skipped, zero failures out of 542** across the focused backup/wardrobe/layout run and foundation suite. The expanded expiry regression was rerun successfully. Production build **10.86s**; bundle audit still verifies **48 continuation packages / 1,088 PNGs** with matching public/build hashes. No sprite bytes changed in this continuation. Inventory remains **236 usable records, zero missing sets or frames**. The prior original-look Aishi blink and Mana living-room beanbag fixes remain installed; bedroom nap and the full wardrobe/action/phase/facing/proportion matrix remain open. Other remaining checks: other wallets/guardians, forced transaction retry, complete keyboard/layout coverage, portable ZIP/bundled-file restore, packaged release, café interruption, timezone and artwork/export acceptance.

Evidence: [native restore/switching results](../work/native-restore-switching-results-20261219.json), [focused tests](../work/restore-switching-tests-20261219.log), [foundation tests](../work/restore-foundation-tests-20261219.log), [final expiry regression](../work/restore-expiry-final-tests-20261219.log), [build](../work/restore-switching-build-20261219.log), [bundle](../work/restore-switching-bundle-20261219.json). Earlier dated entries retain their historical scope; the confirmation requested in the previous entry was supplied and the JSON restore is now complete.

## 2026-12-19 — Blink continuity, beanbag contact and daily equip persistence

Fixed **Aishi’s original-look blink size change** with a character-only reference-guided blink based on the exact restored standing drawing. The old separately drawn blink changed his silhouette. The new whole figure uses uniform registration only: opaque bounds **[138,23,306,435]**, versus idle **[139,22,305,435]**, with the same foot baseline, 1px height difference and 2px width difference. The exact idle, original source, accepted walking files and timing remain unchanged. A native Street screenshot captured the closed-eyes frame alongside adjacent idle samples without the previous obvious whole-body size jump. This is sampled visual acceptance, not every outfit’s blink. Built-in imagegen source, verbatim prompt and mechanical packaging provenance are retained in [blink registration](../work/town-events/aishi-blink-continuity-20261219/registration.json) and [prompt](../work/town-events/aishi-blink-continuity-20261219/prompt.txt).

Fixed **Mana’s beanbag placement**: Living Space rest previously rendered at the approach/floor position. It now uses the chair’s seat contact and pose-specific whole-canvas anchor, with drawing order above the chair. Bedroom nap uses the same corrected seat contact. Movement routes and saved feet positions are unchanged; no character image was stretched or spliced. Native Mana naturally selected a quiet break and visibly sat on the living-room cushion. Moved/resized/mirrored helper tests pass; bedroom nap still needs its own native observation.

Completed one actual daily outfit purchase: **Cloud casual (`aishi:outfit-1`), 28 game coins, balance 68 → 40, owned count 2 → 3**. Aishi used the actual market route and staffed counter. Wear outfit reported selection; Cloud casual visibly survived **Ctrl+R and a full native debug process close/relaunch**. The native JSON export independently contains the equipped ID, one 28-coin daily receipt, the prior 32-coin Festival swim receipt and balance40. Immediate equip/unequip appearance needs a separate settled native retest: the first world sample before reload still resembled original clothing, so only saved selection and post-reload/restart appearance are accepted here. No additional purchase should be made to repeat that check.

**Native backup export, restore preview and Cancel passed.** The exported snapshot is dated **2026-12-19 15:56:57 Asia/Singapore**, 41,661,978 bytes, saved under the ignored local `exports/native-acceptance-20261219/` folder. Private backup contents are not copied into documentation. The preview loaded successfully with matching displayed record counts; equal counts do not establish identical contents. Cancel removed the preview and safety backups remained at four. **No actual restore was performed.** Replacing all saved data requires action-time confirmation under the computer-use skill; after confirmation, verify safety-copy creation, restored wardrobe/balance and reopening. The backup includes both purchases and Cloud casual equipped; restoring it rolls back later saved changes.

Validation: **90/90 focused tests pass** (22 sprite/placement, 64 wardrobe, 4 backup), production build **13.91s**, and continuation bundle hashes match for **48 packages / 1,088 PNGs**. The new original-look blink WebP is also present byte-for-byte in the build. Inventory remains **236 usable records, zero missing sets or frames**. Remaining native work includes the complete wardrobe/action/phase/facing matrix, immediate equip/unequip transition, bedroom nap, other wallets, full keyboard/layout coverage, confirmed restore/safety copy, packaged release independent of Vite, café interruption, timezone recovery and artwork/export. Mana was left open in Living Space, Room + Chat, dived out, dialogs closed and model stopped for backup checks; auto-start preference is unchanged and the existing Vite frontend remains running.

Evidence: [daily purchase, native visual checks and backup results](../work/native-wardrobe-daily-results-20261219.json), [sprite/placement tests](../work/blink-beanbag-tests-20261219.log), [wardrobe tests](../work/wardrobe-native-followup-tests-20261219.log), [backup tests](../work/native-backup-followup-tests-20261219.log), [build](../work/blink-beanbag-build-20261219.log), [bundle](../work/blink-beanbag-bundle-20261219.json). Earlier dated entries retain their original scope.

## 2026-12-19 — Live swimsuit purchase, coast continuity and restart

Native Mana acceptance completed one actual **32-game-coin** purchase: Aishi walked to Thread & Tide with Solene present and bought **Festival swim (`aishi:swimsuit-3`)** once. Balance changed **100 → 68**, swimsuit ownership **1 → 2**, and Saved purchases showed one dated receipt. Ownership, the 68-coin balance and the single receipt survived both **Ctrl+R and a full native process close/relaunch**. Reopening showed no repurchase control. This verifies the observed purchase and reopen path; forced duplicate-payment retry remains separate. This changed the saved game using fictional coins only.

Two actual coast visits sampled the starter Signature swimsuit and, on the next visit, the newly purchased Festival swim through normal visit selection. Beach → Swimming Cove retained each selected suit; water entry, changing swimming poses, movement in both directions and return to shore were observed. Cove → Beach retained the suit, and leaving Beach for Lantern Market restored Aishi’s original daily clothes on both visits. The Festival swim samples retained recognizable hair, costume details, compact proportions and shore registration against the original daily look and shop preview. No props or scenery baked into the sampled character sprites were observed. All eight phases and every wardrobe set were **not** individually accepted.

The native debug executable relaunched successfully with the existing localhost:1430 frontend still running; Room + Chat persisted. This closes the debug-process purchase persistence case, not packaged-release restart independent of Vite. Mana was left open in Room + Chat, viewing Lantern Market, player dived out and shop closed. No sprite or application code changed in this pass. The earlier **556 passed / 2 skipped**, **12.08s build**, and **48-package / 1,088-PNG** bundle checks remain dated evidence and were not rerun for UI/documentation-only work. Inventory remains **236 usable records, zero missing sets or frames**.

Remaining: all-owner/action/phase/facing animation and proportion matrix; daily purchase/equip persistence and other wallets; complete keyboard/layout coverage; backup export/preview/cancel and explicitly confirmed safety-backed restore; packaged release restart; café interruption, timezone recovery and artwork/export acceptance. Evidence: [live purchase and animation results](../work/native-wardrobe-purchase-results-20261219.json). Earlier entries below retain their original verification scope.

## 2026-12-19 — Native dialog and layout persistence checks

Evidence: [native results and remaining checks](../work/native-acceptance-results-20261219.json), [tests](../work/native-acceptance-tests-20261219.log), [build](../work/native-acceptance-build-20261219.log).

Native acceptance continued in the **1103×791 Mana debug window**. The phone map reached Lantern Market, the outfit shop stayed inside the scene pane with chat separate, and internal scrolling exposed Fenn’s **Paper-Boat Swim Set** preview and **32-coin** listing. Its complete coral/ivory character preview retained her identity and compact silhouette with no props or scenery. Purchase controls remained disabled without buyer arrival; Aishi’s displayed 100-coin balance was unchanged. No purchase or equip transaction was performed.

Two live issues were found and fixed. Ambient resident speech was appearing over shop labels; the shared relay now suppresses speech while the shop, phone, modal dialogs or interactive chat are open and resumes afterward. A native retest kept Thread & Tide visibly unobscured for **38.161 seconds**, with ambient market speech observed immediately before opening. Escape dismissed the phone and restored its launcher focus; Escape also dismissed the shop. Complete Tab/Shift+Tab wrapping remains open because native accessibility sometimes reported only document focus.

The selected main layout previously reset to Avatar + Chat on reload. Layout 1/2/3 now saves through the existing validated settings store; missing or invalid legacy values use Avatar + Chat. **All three survived a native Ctrl+R document reload**, with all three panes and visible chat history retained. The original **Room + Chat** layout was restored and retained after a native close/relaunch. Direct debug-executable relaunch initially hit `ERR_CONNECTION_REFUSED` because the managed localhost frontend had exited; restarting the existing Vite frontend and refreshing restored Mana. Packaged-release restart without a frontend server remains untested. Mana was left open in Living Space, Room + Chat, with the development frontend running.

Validation: **556 passed, 2 live-model tests skipped, zero failures out of 558** across layout persistence, speech/camera, menu layout, auto-focus, foundation and backup tests. Production build passes in **12.08s**. Bundle hashes still match for **48 wardrobe continuation packages / 1,088 PNGs**; no sprite image bytes were changed. Inventory remains **236 usable records, zero missing wardrobe sets or frames**. Native motion was sampled as Mana changed positions and scenes; this does not accept every wardrobe’s gait, every action or all eight swim phases.

Next live checks: purchase/equip with real arrival and an exact-once charge, beach/cove clothing transitions and return to daily clothes, all wardrobe animation phases and both walking directions, full keyboard/layout coverage, backup export/preview/cancel and confirmed safety-backed restore, café interruption, timezone recovery, artwork/export, and packaged-release restart. Static/unit checks remain separate from live acceptance.

## 2026-12-19 — Paper-Boat Swim Set installed; wardrobe inventory complete

Installed **Fenn Swimsuit 3, Paper-Boat Swim Set**, for **32 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. Her coral one-piece retains the ivory upper-chest block and narrow ivory edging. Long forest-green hair, half-up gathering, small gold clasp, brown eyes and compact original silhouette remain consistent. Hands are empty and feet bare; no paper boats, books, tools, pillows, windows, water effects or scenery are included.

The earlier swimming-generation rejection is historical: both new reference-guided swim strips succeeded in this continuation. The original blocked request and prompts remain preserved in `prompts-fennSwim3-blocked-history-20261219.json`; no CLI/API fallback was used. Eight generated source copies match their originals by hash, with seven selected groups and one rejected textured-background walk draft. All prompts and source paths are retained. Manual normal-alpha review covered the full land sheet, eight original/export land pairs and all eight swimming pairs at unchanged world scale, comparing head/body ratio, short limbs, gestures, opposing walk phases, hair flow and costume panels. Packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing. Static review is manual judgment, not native animation acceptance.

All 28 runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. All eight walk and eight swimming frames are distinct; walk-height spread is **2px**, within the unchanged 6px gate. **190/190 focused wardrobe tests pass**. All **48 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **15.06s**; manifest/public/build hashes match for **48 packages / 1,088 PNGs**. Evidence: `work/paper-boat-tests-20261219.log`, `work/paper-boat-build-20261219.log`, `work/paper-boat-bundle-20261219.log` and `fennSwim3-continuity-provenance-20261219.json` in the wardrobe work folder.

Current wardrobe inventory is complete: **236 usable records, zero unavailable or missing references, zero missing sets or frames**. Every one of the 26 owners has five added daily outfits and three added swimsuits: **208 numbered paid sets**, two extra paid alternates and 26 starters. All 48 originally missing wardrobe sets are installed. This closes the authored wardrobe inventory and runtime-packaging gap; broader visual consistency and live animation acceptance remain open.

The current recovery/interruption/backup regression run passes **28/28** (`work/paper-boat-recovery-tests-20261219.log`). Festival and weekly-commitment regression checks also pass **21/21** (`work/paper-boat-festival-tests-20261219.log`), covering recorded attendance, suspension, repeated reopen, schedule limits and preservation of balances and outcomes. No failures were found in these 49 simulated checks. Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**; it was not repeated for this art/catalog continuation. Legacy registration/audit tooling retains its established 20261218 artifact filenames; current provenance and test/build logs are dated 20261219.

## 2026-12-19 — Scenic-Detour Swim Set installed

Installed **Ellis Swimsuit 3, Scenic-Detour Swim Set**, for **32 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. The muted-mustard short-sleeved rashguard, teal side panels and edging, small teal chest chevron and teal shorts with mustard side trim remain consistent across poses. Ellis retains his tousled dark-plum hair, broad copper forelock, central dark curl, light-olive skin and amber eyes. Hands are empty and feet bare; no route cards, maps, tools, books, pillows, windows, water effects or scenery are included.

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Head/body ratio, compact torso, short limbs, gestures, opposing arm/leg phases and costume continuity were compared visually. Three resting-pose attempts with background haze, including an unsuccessful background-removal edit, were rejected; a fresh costume-guided source has clear alpha. All ten saved generated PNGs match their originals by hash; seven selected groups feed packaging. All ten verbatim prompts, original paths, statuses and hashes are preserved. The standing play gesture uses an empty open hand; the original leaf is omitted. Packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing.

All 28 runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight distinct walk frames have **5px height spread**, within the unchanged 6px gate; all eight swimming frames are distinct. **187/187 focused wardrobe tests pass**, including purchase/reload, coast restoration, receipt retry, actual renderer selection and packaging/replacement safeguards. All **47 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **13.38s**; manifest/public/build hashes match for **47 packages / 1,060 PNGs**. Evidence: `work/scenic-detour-tests-20261219.log`, `work/scenic-detour-build-20261219.log` and `work/scenic-detour-bundle-20261219.log`.

Current inventory: **235 usable records, zero unavailable or missing references; 1 remaining swimsuit set / 28 frames**. There are 207 numbered paid sets, two extra paid alternates and 26 starters. All 26 owners have five added daily outfits. Soren, Mallow, Corin, Rhea, Solene, Tavi and Ellis have all three added swimsuits; Fenn has two. **Fenn Paper-Boat Swim Set remains blocked and uninstalled**: five land source groups are saved, but the image tool rejected swimming generation. That draft still needs all eight swim poses and measured runtime review. The only remaining set is **Fenn Swimsuit 3, Paper-Boat Swim Set**, still blocked at swimming generation; do not mark wardrobe parity complete.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current focused run adds Ellis coverage. Legacy registration/audit tooling retains its established 20261218 artifact filenames; current provenance and test/build logs are dated 20261219.

## 2026-12-19 — Route-Card Swim Set installed

Installed **Tavi Swimsuit 3, Route-Card Swim Set**, for **32 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. The butter-yellow short-sleeved rashguard, navy collar and sleeve bands, two navy torso seam lines and navy mid-thigh shorts with yellow side trim remain consistent across poses. Tavi retains her chestnut wavy bob, flicked ends, seafoam key-shaped hairclip and amber eyes. Hands are empty and feet bare; no route cards, maps, tools, books, pillows, windows, water effects or scenery are included.

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Head/body ratio, compact torso, short limbs, gestures, opposing arm/leg phases and costume continuity were compared visually. One resting-pose draft with background glow was rejected; the selected fresh source has clear alpha. All eight saved generated PNGs match their originals by hash; seven selected groups feed packaging. All eight verbatim prompts, original paths, statuses and hashes are preserved. Packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing.

All 28 runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight distinct walk frames have **6px height spread**, within the unchanged 6px gate; all eight swimming frames are distinct. **184/184 focused wardrobe tests pass**, including purchase/reload, coast restoration, receipt retry, actual renderer selection and packaging/replacement safeguards. All **46 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **13.43s**; manifest/public/build hashes match for **46 packages / 1,032 PNGs**. Evidence: `work/route-card-tests-20261219.log`, `work/route-card-build-20261219.log` and `work/route-card-bundle-20261219.log`.

Current inventory: **234 usable records, zero unavailable or missing references; 2 remaining swimsuit sets / 56 frames**. There are 206 numbered paid sets, two extra paid alternates and 26 starters. All 26 owners have five added daily outfits. Soren, Mallow, Corin, Rhea, Solene and Tavi have all three added swimsuits; Fenn and Ellis have two each. **Fenn Paper-Boat Swim Set remains blocked and uninstalled**: five land source groups are saved, but the image tool rejected swimming generation. That draft still needs all eight swim poses and measured runtime review. Next available unblocked set: **Ellis Swimsuit 3, Scenic-Detour Swim Set**; keep Fenn in the remaining queue.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current focused run adds Tavi coverage. Legacy registration/audit tooling retains its established 20261218 artifact filenames; current provenance and test/build logs are dated 20261219.

## 2026-12-19 — Fabric-Pattern Swim Set installed

Installed **Solene Swimsuit 3, Fabric-Pattern Swim Set**, for **32 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. The teal body, plum upper-chest panel and muted-gold seam and edging remain consistent across poses. Solene retains her espresso braid crown, low side bun, thin gold hairband, warm brown skin and golden-hazel eyes. Hands are empty and feet bare; no fabric samples, tools, books, pillows, windows, water effects or scenery are included.

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Head/body ratio, compact torso, short limbs, gestures, opposing arm/leg phases and costume continuity were compared visually. Two resting-pose drafts with background glow were rejected; the selected fresh source has clear alpha. All nine saved generated PNGs match their originals by hash; seven selected groups feed packaging. Verbatim prompts for the earlier seven land calls were unavailable after session compaction and are explicitly marked unavailable rather than reconstructed; both new swimming prompts are preserved. Source paths, statuses and hashes remain recorded. Packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing.

All 28 runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight distinct walk frames have **5px height spread**, within the unchanged 6px gate; all eight swimming frames are distinct. **181/181 focused wardrobe tests pass**, including purchase/reload, coast restoration, receipt retry, actual renderer selection and packaging/replacement safeguards. All **45 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **13.12s**; manifest/public/build hashes match for **45 packages / 1,004 PNGs**. Evidence: `work/fabric-pattern-tests-20261219.log`, `work/fabric-pattern-build-20261219.log` and `work/fabric-pattern-bundle-20261219.log`.

Current inventory: **233 usable records, zero unavailable or missing references; 3 remaining swimsuit sets / 84 frames**. There are 205 numbered paid sets, two extra paid alternates and 26 starters. All 26 owners have five added daily outfits. Soren, Mallow, Corin, Rhea and Solene have all three added swimsuits; Fenn, Tavi and Ellis have two each. **Fenn Paper-Boat Swim Set remains blocked and uninstalled**: five land source groups are saved, but the image tool rejected swimming generation. That draft still needs all eight swim poses and measured runtime review. Next available unblocked set: **Tavi Swimsuit 3, Route-Card Swim Set**; keep Fenn in the remaining queue.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current focused run adds Solene coverage. Legacy registration/audit tooling retains its established 20261218 artifact filenames; current provenance and test/build logs are dated 20261219.

## 2026-12-19 — Handmade-Card Swim Set installed

Installed **Rhea Swimsuit 3, Handmade-Card Swim Set**, for **32 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. The cream body, apricot upper-chest panel and plum side panels and edging stay consistent across poses. Rhea retains her plum bob, longer curved side lock, coral barrette and teal eyes. Hands are empty and feet bare; no cards, ribbons, boxes, books, pens, pillows, windows, water effects or scenery are included.

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Original head/body ratio, compact torso, short limbs, gestures, opposing arm/leg phases and costume continuity were compared visually. A swimming draft with background haze and old hip bows, and a walk source with 8px height spread, were superseded. Corrected source art passes at 4px under the unchanged 6px gate. All nine saved generated PNGs match their originals by hash; seven selected groups feed packaging. Semantic corrections use imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing.

All 28 runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight distinct walk frames have **4px height spread**, within the unchanged 6px gate; all eight swimming frames are distinct. **178/178 focused wardrobe tests pass**, including purchase/reload, coast restoration, receipt retry, actual renderer selection and packaging/replacement safeguards. All **44 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **9.49s**; manifest/public/build hashes match for **44 packages / 976 PNGs**. Evidence: `work/handmade-card-tests-20261219.log`, `work/handmade-card-build-20261219.log` and `work/handmade-card-bundle-20261219.log`.

Current inventory: **232 usable records, zero unavailable or missing references; 4 remaining swimsuit sets / 112 frames**. All 26 owners have five added daily outfits. Soren, Mallow, Corin and Rhea have all three added swimsuits; Fenn, Solene, Tavi and Ellis have two each. **Fenn Paper-Boat Swim Set remains blocked and uninstalled**: five land source groups are saved, but the image tool rejected swimming generation. That draft still needs all eight swim poses and measured runtime review. Next available unblocked set: **Solene Swimsuit 3, Fabric-Pattern Swim Set**; keep Fenn in the remaining queue.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current focused run adds Rhea coverage. Legacy registration/audit tooling retains its established 20261218 artifact filenames; current prompts, provenance and test/build logs are dated 20261219.

## 2026-12-19 — Ceramic-Glaze Suit installed

Installed **Corin Swimsuit 3, Ceramic-Glaze Suit**, for **32 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. The matte coral, cream and teal panels stay consistent across poses. Corin retains her dusty-teal wavy bob, open loop bun, amber eyes and cheek beauty mark. Hands are empty and feet bare; no cups, shells, tools, books, pillows, windows, water effects or scenery are included.

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Original head/body ratio, compact torso, short limbs, gestures, opposing arm/leg phases and costume continuity were compared visually. A resting-pose draft with background glow and a swimming draft with inconsistent back panels were rejected or superseded. All nine saved generated PNGs match their originals by hash; seven selected groups feed packaging. Semantic corrections use imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing.

All 28 runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight distinct walk frames have **3px height spread**, within the unchanged 6px gate; all eight swimming frames are distinct. **175/175 focused wardrobe tests pass**, including purchase/reload, coast restoration, receipt retry, actual renderer selection and packaging/replacement safeguards. All **43 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **11.33s**; manifest/public/build hashes match for **43 packages / 948 PNGs**. Evidence: `work/ceramic-glaze-tests-20261219.log`, `work/ceramic-glaze-build-20261219.log` and `work/ceramic-glaze-bundle-20261219.log`.

Current inventory: **231 usable records, zero unavailable or missing references; 5 remaining swimsuit sets / 140 frames**. All 26 owners have five added daily outfits. Soren, Mallow and Corin have all three added swimsuits; Fenn, Rhea, Solene, Tavi and Ellis have two each. **Fenn Paper-Boat Swim Set remains blocked and uninstalled**: five land source groups are saved, but the image tool rejected swimming generation. That draft still needs all eight swim poses and measured runtime review. Next available unblocked set: **Rhea Swimsuit 3, Handmade-Card Swim Set**; keep Fenn in the remaining queue.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current focused run adds Corin coverage. Legacy registration/audit tooling retains its established 20261218 artifact filenames; current prompts, provenance and test/build logs are dated 20261219.

## 2026-12-19 — Paper-Boat draft blocked before swimming

Fenn Swimsuit 3, **Paper-Boat Swim Set**, is an **incomplete, uninstalled draft**. Five reference-guided source groups cover twelve land actions and eight walk phases. The muted-coral one-piece has an ivory upper-chest block and ivory edging; hands are empty and feet bare. Fenn retains her long forest-green hair, half-up twist and gold clasp. No paper boats, books, pillows, windows or scenery are included in the selected land drafts. One textured-background walk draft was rejected and replaced.

The built-in image tool rejected generation of swimming phases 1–4 with HTTP 400 `moderation_blocked` at the output stage (`other`), request ID `5ba9e346-c4e9-4ff6-863d-d3752fedc05b`. No swimming source was produced. Six generated PNGs (five selected land drafts and the rejected background draft) are copied unchanged into `work/town-events/wardrobe-expansion-v1/fenn-swimsuit-3-continuity-v1/`; all source-copy hashes match. Exact prompts, output paths and the blocked request are preserved in `prompts-fennSwim3-continuity-20261219.json`, with hash evidence in `fennSwim3-continuity-provenance-20261219.json` in the same parent folder.

No runtime job, asset manifest entry, shop item or installed-package record was added. All eight swimming poses remain undrawn; land drafts still need measured packaging and original/export review. Do not treat source-sheet appearance as runtime proportion, gait or registration acceptance. Resume Fenn before proceeding to Corin, Rhea, Solene, Tavi and Ellis Swimsuit 3. The built-in tool is the current workflow; a CLI/API fallback requires explicit user authorization and an API key.

The refreshed inventory remains **230 usable records, zero unavailable or missing references; six missing sets / 168 runtime frames**. The last completed installation is Mallow's Citrus-Blossom Swim Set. Existing verification remains dated evidence: **172/172 focused tests**, passing production build, and matching bundle hashes for **42 packages / 920 PNGs**. Tests/build were not repeated for this source-only draft; the inventory audit was rerun. Native live animation, shop/reopen, keyboard/layout/restart, artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred.

## 2026-12-19 — Citrus-Blossom Swim Set installed

Installed **Mallow Swimsuit 3, Citrus-Blossom Swim Set**, for **32 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. The soft-yellow one-piece keeps coral neckline and shoulder edging, green leg-opening trim and a plain yellow body. Mallow retains her copper side braid, green leaf hairclip, green eyes, freckles and compact silhouette. Hands are empty and feet bare; no fruit, plants, baskets, books, pens, pillows, windows, water effects or scenery are included.

Manual static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Large-head proportions, compact torso, short limbs, original gestures, opposing arm/leg phases and costume continuity were compared with the originals. A swimming trim draft, a swimming draft with faint green body marks and a walk draft with 7px height spread were superseded. Corrected sources pass at 4px under the unchanged 6px gate. All ten saved generated PNGs match their originals by hash; only seven selected groups feed packaging. Semantic art uses imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing.

All 28 runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight distinct walk frames have **4px height spread**, within the unchanged 6px gate; all eight swimming frames are distinct. **172/172 focused wardrobe tests pass**, covering purchase/reload, coast restoration, receipt retry, actual renderer selection and packaging/replacement safeguards. All **42 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **10.36s**; manifest/public/build hashes match for **42 packages / 920 PNGs**. Evidence: `work/citrus-blossom-tests-20261219.log`, `work/citrus-blossom-build-20261219.log` and `work/citrus-blossom-bundle-20261219.log`.

Current inventory: **230 usable records, zero unavailable or missing references; 6 remaining swimsuit sets / 168 frames**. All 26 owners have five added daily outfits. Soren and Mallow now have all three added swimsuits; the other six later Coast Lane residents have two each. Next: **Fenn Swimsuit 3, Paper-Boat Swim Set**, followed by the other five later residents' third swimsuit sets. Keep original-guided proportions and complete land/swim continuity review.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current focused run adds Mallow coverage. Legacy registration/audit tooling retains its established 20261218 artifact filenames; current prompts, provenance and test/build logs are dated 20261219.

## 2026-12-19 — Tiny-Sail Trunks installed

Installed **Soren Swimsuit 3, Tiny-Sail Trunks**, for **32 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. Navy mid-thigh trunks keep a tiny flat cream sailboat print on the near thigh, naturally occluded in some poses. Soren retains his broad head, voluminous dark-navy hair, amber-brown eyes and compact body. His torso, arms and feet are bare; hands are empty. No held boats, buoys, books, pens, pillows, windows, water effects or scenery are included.

Manual static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Large-head proportions, compact torso, short limbs, original gestures, opposing arm/leg phases and costume continuity were compared with the originals. A walk draft with a shoe-like sole was rejected and redrawn with a bare foot. All eight saved generated PNGs match their originals by hash; only seven selected groups feed packaging. Semantic art uses imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing.

All 28 runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight distinct walk frames have **3px height spread**, within the unchanged 6px gate; all eight swimming frames are distinct. **169/169 focused wardrobe tests pass**, covering purchase/reload, coast restoration, receipt retry, actual renderer selection and packaging/replacement safeguards. All **41 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **9.57s**; manifest/public/build hashes match for **41 packages / 892 PNGs**. Evidence: `work/tiny-sail-tests-20261219.log`, `work/tiny-sail-build-20261219.log` and `work/tiny-sail-bundle-20261219.log`.

Current inventory: **229 usable records, zero unavailable or missing references; 7 remaining swimsuit sets / 196 frames**. All 26 owners have five added daily outfits. Soren now has all three added swimsuits; the other seven later Coast Lane residents have two each. Next: **Mallow Swimsuit 3, Citrus-Blossom Swim Set**, followed by the other six later residents' third swimsuit sets. Keep original-guided proportions and complete land/swim continuity review.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current focused run adds Soren coverage. Legacy registration/audit tooling retains its established 20261218 artifact filenames; current prompts, provenance and test/build logs are dated 20261219.

## 2026-12-19 — Quiet-Cove Rashguard installed

Installed **Ellis Swimsuit 2, Quiet-Cove Rashguard**, for **28 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. The teal long-sleeved rash top keeps a broad cream chest and upper-arm band, teal cuffs and hem; slate-gray mid-thigh trunks and bare feet stay consistent. Ellis retains his tousled dark-plum hair, broad copper forelock, amber eyes and warm light-olive skin. Hands are empty; no leaves, books, pens, pillows, windows, water effects or scenery are included.

Manual static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Large-head proportions, compact torso, short limbs, original gestures, opposing arm/leg phases and costume continuity were compared with the originals. A walk draft with background haze was rejected. All eight saved generated PNGs match their originals by hash; only seven selected groups feed packaging. Semantic art uses imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing.

All 28 runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight distinct walk frames have **5px height spread**, within the unchanged 6px gate; all eight swimming frames are distinct. **166/166 focused wardrobe tests pass**, covering purchase/reload, coast restoration, receipt retry, actual renderer selection and packaging/replacement safeguards. All **40 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **11.32s**; manifest/public/build hashes match for **40 packages / 864 PNGs**. Evidence: `work/quiet-cove-tests-20261219.log`, `work/quiet-cove-build-20261219.log` and `work/quiet-cove-bundle-20261219.log`.

Current inventory: **228 usable records, zero unavailable or missing references; 8 remaining swimsuit sets / 224 frames**. All 26 owners have five added daily outfits. All eight later Coast Lane residents now have two added swimsuits each. Next: **Soren Swimsuit 3, Tiny-Sail Trunks**, followed by the other seven later residents' third swimsuit sets. Keep original-guided proportions and complete land/swim continuity review.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current focused run adds Ellis coverage. Legacy registration/audit tooling retains its established 20261218 artifact filenames; current prompts, provenance and test/build logs are dated 20261219.

## 2026-12-19 — Seafoam Buoy Set installed

Installed **Tavi Swimsuit 2, Seafoam Buoy Set**, for **28 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. The plain teal long-sleeved rash top keeps pale-seafoam neckline, wrist cuffs and hem; plum mid-thigh shorts and bare feet stay consistent. Tavi retains her chestnut wavy bob, seafoam key-shaped hairclip and amber-orange eyes. Hands are empty; no held keys, buoys, books, pens, pillows, windows, water effects or scenery are included.

Manual static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Large-head proportions, compact torso, short limbs, original gestures, opposing arm/leg phases and costume continuity were compared with the originals. All seven saved generated PNGs match their originals by hash and feed packaging. Semantic art uses imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing.

All 28 runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight distinct walk frames have **5px height spread**, within the unchanged 6px gate; all eight swimming frames are distinct. **163/163 focused wardrobe tests pass**, covering purchase/reload, coast restoration, receipt retry, actual renderer selection and packaging/replacement safeguards. All **39 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **21.14s**; manifest/public/build hashes match for **39 packages / 836 PNGs**. The build initially caught a redundant narrowed Tavi comparison in the catalog fallback; it was removed before the passing build. Evidence: `work/seafoam-buoy-tests-20261219.log`, `work/seafoam-buoy-build-20261219.log` and `work/seafoam-buoy-bundle-20261219.log`.

Current inventory: **227 usable records, zero unavailable or missing references; 9 remaining swimsuit sets / 252 frames**. All 26 owners have five added daily outfits. Soren, Mallow, Fenn, Corin, Rhea, Solene and Tavi have two added swimsuits each; Ellis has one. Next: **Ellis Swimsuit 2, Quiet-Cove Rashguard**, followed by the eight later residents' third swimsuit sets. Keep original-guided proportions and complete land/swim continuity review.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current focused run adds Tavi coverage. Legacy registration/audit tooling retains its established 20261218 artifact filenames; current prompts, provenance and test/build logs are dated 20261219.

## 2026-12-19 — Seamline Suit installed

Installed **Solene Swimsuit 2, Seamline Suit**, for **28 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. The deep-plum one-piece keeps cream edging and curved cream front seams. Solene retains her braided crown, low side bun, gold hair band, golden-hazel eyes and warm brown skin. Hands are empty and feet bare; no fabric, tools, books, cups, pillows, windows, water effects or scenery are included.

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Head/body ratio, compact torso, short limbs, opposing arm/leg phases, hair and costume continuity were compared with the originals. A faint-seam swimming draft and a walk source with 7px height spread were superseded. Corrected art passes at **4px walk-height spread** under the unchanged 6px limit. All nine saved generated PNGs match their originals by hash; only seven selected groups feed packaging. Semantic changes use imagegen; packaging uses only whole-figure uniform registration and mechanical SVG export, without raster cleanup, anatomy stretching or body-part splicing.

All 28 actual runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight walk and eight swim frames are distinct. **160/160 focused wardrobe tests pass**, including purchase/reload, coast restoration, receipt retry, actual renderer selection and packaging/replacement safeguards. All **38 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **9.13s**; manifest/public/build hashes match for **38 packages / 808 PNGs**. Evidence: `work/seamline-tests-20261219.log`, `work/seamline-build-20261219.log` and `work/seamline-bundle-20261219.log`.

Current inventory: **226 usable records, zero unavailable or missing references; 10 remaining swimsuit sets / 280 frames**. All 26 owners have five added daily outfits. Soren, Mallow, Fenn, Corin, Rhea and Solene have two added swimsuits each; Tavi and Ellis have one. Next: **Tavi Swimsuit 2, Seafoam Buoy Set**, continuing original-guided proportions and complete land/swim continuity review.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current focused run adds Solene coverage. Legacy registration/audit tooling still writes its established 20261218 artifact filenames; the current prompts, provenance and test/build logs are dated 20261219.

## 2026-12-18 — Knotwork Suit installed

Installed **Rhea Swimsuit 2, Knotwork Suit**, for **28 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. Coral and navy panels, navy edging and a small flat upper-chest knot motif stay consistent; the motif is obscured by arms in the prone swimming views. Rhea retains her plum asymmetrical bob, long side lock, coral clip and teal eyes. Hands are empty and feet bare; no ribbons held in the hands, pens, boxes, books, pillows, windows, water effects or scenery are included.

Manual static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Head/body ratio, compact torso, short limbs, gestures, gait and clothing continuity were checked against the originals. A pen-bearing gesture draft and three swimming costume drafts were rejected or superseded. All eleven saved generated PNGs match their originals by hash; only seven selected groups feed packaging. Imagegen corrected semantic art issues; packaging uses only whole-figure uniform registration and mechanical SVG export, with no raster cleanup, anatomy stretching or body-part splicing.

All 28 actual runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight distinct walk phases have **3px height spread**, within the unchanged 6px gate; all eight swimming frames are distinct. **157/157 focused wardrobe tests pass**, covering purchase/reload, coast restoration, receipt retry, actual renderer selection and packaging/replacement safeguards. All **37 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **10.38s**; bundle verification matches manifest/public/build hashes for **37 packages / 780 PNGs**. Evidence: `work/knotwork-build-20261218.log` and `work/knotwork-bundle-20261218.log`.

Current inventory: **225 usable records, zero unavailable or missing references; 11 remaining swimsuit sets / 308 frames**. All 26 owners have five added daily outfits. Soren, Mallow, Fenn, Corin and Rhea have two added swimsuits each; Solene, Tavi and Ellis have one. Next: **Solene Swimsuit 2, Seamline Suit**, continuing original-guided proportions and complete land/swim continuity review.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current focused run adds Rhea coverage.

## 2026-12-18 — Sea-Glass Panels installed

Installed **Corin Swimsuit 2, Sea-Glass Panels**, for **28 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. The teal one-piece keeps pale-aqua upper-chest and amber side panels with dark-teal edging. Corin retains her muted-teal wavy bob, open loop bun, amber eyes and compact silhouette. Hands are empty and feet bare; no glass objects, shells, cups, books, pillows, windows, water effects or scenery are included.

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. The first two swimming groups had an oversized head relative to the originals and were rejected. Replacement groups use the original swimming poses directly to keep the head/body ratio and horizontal torso length closer. Both rejected groups remain separate provenance; seven selected groups feed packaging. All nine saved generated PNGs match their originals by hash. Only whole-figure uniform registration and mechanical SVG export were used, with no raster cleanup, anatomy stretching or body-part splicing.

All 28 actual runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight distinct walk phases have **5px height spread**, within the unchanged 6px gate; eight swimming frames are distinct. **154/154 focused wardrobe tests pass**, covering purchase/reload, coast restoration, receipt retry, actual renderer selection and packaging/replacement safeguards. All **36 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **12.23s**; bundle verification matches manifest/public/build hashes for **36 packages / 752 PNGs**. Evidence: `work/sea-glass-panels-build-20261218.log` and `work/sea-glass-panels-bundle-20261218.log`.

Current inventory: **224 usable records, zero unavailable or missing references; 12 remaining swimsuit sets / 336 frames**. All 26 owners have five added daily outfits. Soren, Mallow, Fenn and Corin have two added swimsuits each; Rhea, Solene, Tavi and Ellis have one. Next: **Rhea Swimsuit 2, Knotwork Suit**, continuing original-guided proportions and complete land/swim continuity review.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current focused run adds Corin coverage.

## 2026-12-18 — Sea-Route Suit installed

Installed **Fenn Swimsuit 2, Sea-Route Suit**, for **28 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. The navy one-piece keeps cream edging and a fine curved route-line motif with two dots. Fenn retains her long forest-green hair, half-up twist, round gold hairpin and amber-brown eyes. Hands are empty and feet bare; there are no books, paper boats, pillows, windows, water effects or scenery.

Manual static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Her large head, compact torso, short limbs, gestures, gait, hair flow and costume continuity were compared with the originals. All seven generated source PNGs match their saved originals by hash. Packaging uses only whole-figure uniform registration and mechanical SVG export; no anatomy stretching, raster cleanup or body-part splicing.

All 28 actual runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight distinct walk phases have **1px height spread**, within the unchanged 6px gate; eight swimming frames are distinct. **151/151 focused wardrobe tests pass**, including purchase/reload, coast restoration, receipt retry, actual renderer frame/facing selection and packaging/replacement safeguards. All **35 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **11.64s**; bundle verification matches manifest/public/build hashes for **35 packages / 724 PNGs**. Evidence: `work/sea-route-build-20261218.log` and `work/sea-route-bundle-20261218.log`.

Current inventory: **223 usable records, zero unavailable or missing references; 13 remaining swimsuit sets / 364 frames**. All 26 owners have five added daily outfits. Soren, Mallow and Fenn have two added swimsuits each; the other five later Coast Lane owners have one. Next: **Corin Swimsuit 2, Sea-Glass Panels**, continuing original-guided proportions and complete land/swim continuity review.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current focused run adds Fenn coverage.

## 2026-12-18 — Garden-Leaf Suit installed

Installed **Mallow Swimsuit 2, Garden-Leaf Suit**, for **28 coins**, with **28 character-only PNGs**: twelve land actions, eight walk phases and eight swimming phases. The moss-green one-piece keeps cream edging and restrained dark-olive leaf panels; Mallow retains her auburn side braid, green eyes and leaf hairclip. Hands are empty and feet bare. No plants, baskets, books, pillows, windows, water effects or scenery are included.

Manual static review covered the full exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Original head/body ratio, compact torso, short limbs, gestures, gait and costume continuity were compared visually. Three background-contaminated drafts were rejected and retained separately. All ten saved generated sources match their originals by hash; only seven selected groups feed packaging. No raster cleanup or independent body-part edits were used.

All 28 actual runtime frames pass transparency, detached-component and clipping checks. Land registration remains **512px/y495**; swimming remains **640px / [440,220] anchor**. Eight distinct walk phases have **4px height spread**, within the unchanged 6px gate; all eight swim frames are distinct. **148/148 focused wardrobe tests pass**, including purchase/reload, coast clothing restoration, retry receipts, actual renderer frame/facing selection, packaging and replacement safeguards. All **34 staged packages** and **17 archived review configurations** validate; zero current review candidates. Production build passes in **11.43s**; the bundle audit verifies matching manifest/public/build hashes for **34 packages / 696 PNGs**. Evidence: `work/garden-leaf-build-20261218.log` and `work/garden-leaf-bundle-20261218.log`.

Current inventory: **222 usable records, zero unavailable or missing references; 14 remaining swimsuit sets / 392 frames**. All 26 owners have five added daily outfits. Soren and Mallow have two added swimsuits each; the other six later Coast Lane owners have one. Next: **Fenn Swimsuit 2, Sea-Route Suit**, continuing original-guided proportions and complete land/swim review.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**. It was not repeated for this art/catalog continuation; the current 148-test focused run includes the added Mallow coverage.

## 2026-12-18 — Red Buoy Rashguard installed; swimsuit pipeline complete

Installed **Soren Swimsuit 2, Red Buoy Rashguard**, for **28 coins**: **28 character-only PNGs**, comprising twelve land actions, eight walk phases and eight swimming phases. Red long sleeves, a cream chest/upper-arm band, navy trunks and bare feet stay consistent. Rejected short-sleeve/red-leg drafts are retained as provenance and are not installed.

Static review covered the complete exported land sheet, eight original/export land pose pairs and all eight swimming pairs at unchanged world scale. Original head/body proportions, compact torso, short limbs, identity, clothing and gait were compared visually. Sources remain unchanged; packaging uses only whole-figure uniform registration and mechanical SVG export. No body-part stretching, raster splicing, objects, windows, scenery or water effects.

The continuation pipeline now validates, packages, installs and audits **28-frame swimsuits** as well as twenty-frame daily outfits. Land frames retain **512px/y495** registration; swimming retains **640px / [440,220] anchor**. All 28 frames pass transparency/clipping checks; eight distinct walk frames have **4px height spread**, within the unchanged 6px gate. All **33 staged packages** validate. **145/145 focused wardrobe tests pass**, including swimming frame selection, purchase/reload/coast restoration, retry receipts and rejection of incomplete or stale swimming packages. Production build passes (**31.88s**); manifest/public/build hashes match for **33 packages / 668 PNGs**. Seventeen archived reviews validate; zero current review candidates.

Inventory: **221 usable records, zero unavailable or missing references; 15 missing swimsuit sets / 420 frames**. All 26 owners have five added daily outfits. Soren now has two added swimsuits; the other seven later Coast Lane owners have one. Soren still needs Swimsuit 3; the others need Swimsuits 2–3. Next: **Mallow Swimsuit 2, Garden-Leaf Suit**, with original-guided proportions and complete land/swim continuity review.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native interaction or real purchase occurred. Static review and simulated tests do not close live acceptance. Full Mana suite: **1,674 passed, 2 live-model tests skipped, zero failures out of 1,676**, in 437.29s with four workers. The initial parallel run hit a transient filesystem UNKNOWN read error while importing a JSON fixture; the targeted backup test and complete rerun both pass. Evidence: `work/red-buoy-full-tests-retry-20261218.log` and `work/red-buoy-backup-check-20261218.log`.

## 2026-12-18 — Pottery Gallery installed; daily outfits complete

Installed **Corin Outfit 5, Pottery Gallery**, for **44 coins**, adding twenty character-only runtime PNGs. Corin wears an ochre wrap blouse, continuous deep-teal skirt and tan Mary Janes. Her muted-teal wavy bob, open loop bun, amber eyes and compact silhouette remain recognizable. Hands are empty; there are no pots, shells, cups, books, pens, pillows, windows or scenery objects.

Manual static review covered the complete twenty-frame exported sheet and eight original/export pose pairs at unchanged world scale. Head size, chin/shoulder position, torso/leg length, clothing, gestures and gait were compared against the originals. Long sleeves remain at the wrists; seated and cross-legged poses retain a continuous skirt. Five saved generated source PNGs match their originals by hash. Packaging uses only whole-figure uniform registration and mechanical SVG export, without anatomy stretching or raster splicing.

Runtime checks pass at **512px/y495**, with transparent corners, no clipped or detached figures, eight distinct walking frames and **6px walk-height spread** under the unchanged gate. **136/136 focused wardrobe tests pass**, covering renderer selection, purchase/equip/reload fixtures, coast restoration, receipt retry, readiness, packaging and versioned replacement. Production build passes in **14.20s**; all thirty-two staged reports and seventeen archived review configurations validate. The bundle audit verifies **32 packages / 640 PNGs** against current manifest/public/build hashes. Evidence: `work/pottery-gallery-bundle-20261218.log`.

**Daily-outfit parity is complete:** all 26 wardrobe owners now have five added daily outfits. Current inventory: **220 usable records, zero unavailable or missing references; 16 missing sets / 448 frames**, all swimsuits. The original 18-owner group has three added swimsuits each; the eight later Coast Lane owners have one each and still need swimsuits 2–3. Next: **Soren Swimsuit 2, Red Buoy Rashguard**, then the remaining swimsuit briefs. Each new swimsuit requires twenty land poses/walk frames plus eight swimming frames; the current continuation packaging jobs cover land outfits only, so extend the package/installation verification before installing a new swimsuit. Continue original-guided proportion, clothing, pose and gait review.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native UI interaction or real purchase occurred. Static visual/geometry checks and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: 1,650 passed, 2 live-model tests skipped, zero failures; it was not rerun for this art/catalog-only continuation.

## 2026-12-18 — Quiet Breakwater and Harvest Picnic installed

Installed **Soren Outfit 5, Quiet Breakwater**, and **Mallow Outfit 5, Harvest Picnic**, for **44 coins each**, adding forty character-only runtime PNGs. Soren wears a deep-teal pullover, full-length sand chinos and red deck shoes. Mallow wears a dusty-lavender cardigan, ivory top, continuous warm-gold skirt and brown boots. Hands are empty; there are no boats, rescue equipment, baskets, fruit, plants, books, pillows, windows or scenery objects.

Manual static review covered both complete twenty-frame exported sheets and eight original/export pose pairs at unchanged world scale. Head size, chin/shoulder position, torso/leg length, clothing, gestures and gait were compared against the originals. Soren retains a broad head and compact body rather than the earlier smaller-head/longer-body problem; Mallow retains her copper braid, worn leaf clip, freckles and continuous skirt in seated and walking poses. Ten generated source PNGs match their originals by hash. Packaging uses only whole-figure uniform registration and mechanical SVG export, with no body-part stretching or raster splicing.

Runtime checks pass at **512px/y495**, with transparent corners, no clipped or detached figures, eight distinct walking frames and walk-height spreads **3px Soren / 2px Mallow**. **133/133 focused wardrobe tests pass**, covering renderer selection, purchase/equip/reload fixtures, coast restoration, receipt retry, readiness, packaging and versioned replacement. Production build passes in **12.76s**; all thirty-one staged reports and seventeen archived review configurations validate. The bundle audit verifies **31 packages / 620 PNGs** against current manifest/public/build hashes. Evidence: `work/breakwater-harvest-bundle-20261218.log`.

Current inventory: **219 usable records, zero unavailable or missing references; 17 missing sets / 468 frames** (1 daily outfit, 16 swimsuits). All later Coast Lane owners except Corin have all five added daily outfits; Corin has four. All eight have one added swimsuit. Next: **Corin Outfit 5, Pottery Gallery**, then the sixteen swimsuit 2–3 briefs. Continue original-guided proportion, clothing, pose and gait review for every set.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native UI interaction or real purchase occurred. Static visual/geometry checks and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: 1,650 passed, 2 live-model tests skipped, zero failures; it was not rerun for this art/catalog-only continuation.

## 2026-12-18 — Thoughtful Errands and After-Hours Linen installed

Installed **Rhea Outfit 5, Thoughtful Errands**, and **Solene Outfit 5, After-Hours Linen**, for **44 coins each**, adding forty character-only runtime PNGs. Rhea wears a soft-coral jacket, ivory top, cream culottes and burgundy Mary Janes. Solene wears a soft-cream tunic, deep-plum trousers and brown loafers. All hands are empty; no pens, gift boxes, ribbons, fabric, notebooks, pillows, windows or scenery objects appear.

Manual static review covered both full twenty-frame exported sheets and eight original/export pose pairs at unchanged world scale. Head size, chin/shoulder position, body length, clothing, gestures and gait were compared against the originals. Built-in edits removed Rhea's pen remnant after an initial correction left a fragment, lowered her play hands and extended a bent-arm walking sleeve. Solene's drag pose was corrected from tucked knees to gently bent suspended legs. Her first walk export failed at **9px** height spread; a source-art correction brought it to **6px**, without changing the gate or individually scaling walking frames. Sixteen saved source PNGs, including rejected drafts, match their original generated hashes.

Final runtime checks pass at **512px/y495**, with transparent corners, no clipped or detached figures, eight distinct walking frames and walk-height spreads **5px Rhea / 6px Solene**. Whole-figure uniform registration and mechanical SVG export preserve anatomy; no body-part stretching or raster splicing was used. **127/127 focused wardrobe tests pass**, covering renderer frame selection, purchase/equip/reload fixtures, coast restoration, receipt retry, readiness, packaging and versioned replacement. All twenty-nine staged reports and seventeen archived review configurations validate. Production build passes in **16.68s**; the bundle audit verifies **29 packages / 580 PNGs** against current manifest/public/build hashes. Evidence: `work/errands-linen-bundle-20261218.log`.

Current inventory: **217 usable records, zero unavailable or missing references; 19 missing sets / 508 frames** (3 daily outfits, 16 swimsuits). Tavi, Fenn, Ellis, Rhea and Solene have all five added daily outfits; Soren, Mallow and Corin have four. All eight later Coast Lane owners have one added swimsuit. Next: **Soren Outfit 5, Quiet Breakwater**, then Mallow's Harvest Picnic and Corin's Pottery Gallery, followed by swimsuit 2–3 briefs. Keep original-guided proportion, clothing, pose and gait review for every set.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native UI interaction or real purchase occurred. Static visual/geometry checks and simulated tests do not close live acceptance. The prior full Mana run remains dated evidence: 1,650 passed, 2 live-model tests skipped, zero failures; it was not rerun for this art/catalog-only continuation.

## 2026-12-18 — Lantern-Tale Dress and Rest-Stop Weekend installed

Installed **Fenn Outfit 5, Lantern-Tale Dress**, and **Ellis Outfit 5, Rest-Stop Weekend**, for **44 coins each**, adding forty character-only runtime PNGs. Fenn wears a deep-blue long-sleeved day dress with small gold page-corner hem details and brown buckle boots. Ellis wears a soft-teal sweater, full-length charcoal trousers and brown casual shoes. Hands are empty; there are no lanterns, books, paper boats, leaves, pillows, windows or scenery objects.

Manual static review covered all twenty exported frames per set and eight original/export pose pairs at unchanged world scale. Head size, torso/leg length, silhouette, clothing and gestures were compared against the originals. Fenn's initial sheet received a built-in edge-artifact edit; a read-only pixel check found the remaining red RGB traces at alpha at most 6/255, and normal-alpha runtime review showed no visible colored objects. Eleven saved generated source PNGs, including the draft, match their original hashes. Whole-figure uniform registration and mechanical SVG export preserve anatomy; no independent body-part stretching or raster splicing was used.

Runtime checks pass at **512px/y495**, with transparent corners, no clipped or detached figures, eight distinct walking frames and walk-height spreads **1px Fenn / 2px Ellis**. **121/121 focused wardrobe tests pass**, covering renderer frame selection, purchase/equip/reload fixtures, coast restoration, receipt retry, readiness, packaging and versioned replacement. Production build passes in **37.23s**. The production bundle audit verifies **27 packages / 540 PNGs** against manifest/public/build hashes; all twenty-seven staged reports and seventeen archived review configurations validate. The full Mana suite completes with **1,650 passed, 2 skipped and zero failures** across 1,652 tests (360.93s); see `work/lantern-rest-full-tests-20261218.log`.

The isolated actual-route/recovery-hook audit also passes: blocked furniture returns select reachable floor, unfinished visits/lessons and expired gatherings cancel on reopen, earlier balances/payment proofs/memories are preserved, and repeated reopen invents no completions or rewards. Evidence: `work/lantern-rest-recovery-20261218.json`. This uses in-memory storage and no live save or model call.

Current inventory: **215 usable records, zero unavailable or missing references; 21 missing sets / 548 frames** (5 daily outfits, 16 swimsuits). Tavi, Fenn and Ellis have all five added daily outfits; Soren, Mallow, Corin, Rhea and Solene have four. All eight later Coast Lane owners have one added swimsuit. Next: **Rhea Outfit 5, Thoughtful Errands**, then Solene/Soren/Mallow/Corin Outfit 5 and swimsuit 2–3 briefs. Continue original-guided proportion, clothing, pose and gait review for every set.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native UI interaction or real purchase occurred. Static visual/geometry checks and simulated tests do not close live acceptance.

## 2026-12-18 — Scenic Detour and Keyless Afternoon installed

Installed **Ellis Outfit 4, Scenic Detour (40 coins)**, and **Tavi Outfit 5, Keyless Afternoon (44 coins)**, adding forty character-only runtime PNGs. Ellis wears a plum knit vest, olive long-sleeved shirt, slate full-length trousers and brown hiking boots. Tavi wears a soft-coral cardigan, cream top, slate-blue skirt, charcoal tights and brown ankle boots. Her worn seafoam hair clip remains part of her identity. Hands are empty; no scene objects, windows, books, play models or pillows appear.

Static review covered all twenty exported frames per set and eight original/export pose pairs at unchanged world scale. Compact head/body proportions, clothing and pose continuity were checked manually. Built-in edits removed Ellis's initial opaque background and corrected exposed shins in his seated draft; Tavi's sleep/seated group needed correction after an extra figure and the old outfit appeared. Thirteen saved generated sources, including rejected drafts, match their original PNG hashes. Drafts are separate from installed art.

Runtime raster checks pass at **512px/y495**, with transparent corners, no clipped or detached figures, eight distinct walking frames and walk-height spreads **2px Ellis / 6px Tavi**. Whole-figure uniform registration and mechanical SVG export preserve anatomy. **115/115 focused tests pass**, covering renderer selection, purchase/equip/reload fixtures, coast restoration, receipt retry, readiness, packaging and versioned replacement. Production build passes in **12.32s**; bundle audit verifies **25 packages / 500 PNGs** against current manifest/public/build hashes. All twenty-five staged reports and seventeen archived review configurations validate.

Current inventory: **213 usable records, zero unavailable or missing references; 23 missing sets / 588 frames** (7 daily outfits, 16 swimsuits). Tavi has all five added daily outfits; the other seven later Coast Lane owners have four. All eight have one added swimsuit. Next: **Fenn Outfit 5, Lantern-Tale Dress**, then the other six Outfit 5 briefs and sixteen swimsuit 2–3 sets. Continue original-guided proportion, clothing, pose and gait review for each set.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native UI interaction or real purchase occurred. Static geometry and visual checks do not close live animation acceptance.

## 2026-12-18 — Tide-Chart Notes and Careful Repair installed

Installed **Soren Outfit 4, Tide-Chart Notes**, and **Corin Outfit 4, Careful Repair**, for **40 coins each**, adding forty character-only runtime PNGs. Soren wears a blue overshirt with cream collar/cuffs, rust top, dark chinos and red deck shoes. Corin wears a soft-indigo blouse and clay apron skirt with two flat cream sewn patches and tan Mary Janes. All hands are empty; no charts, repair tools, books, shells, cups, windows, pillows or other props appear.

Original-guided static review covered full twenty-frame sheets and original/export standing, seated and walk pairs. Soren retains a broad head and compact silhouette; Corin retains her loop bun and head/body proportions. Built-in edits corrected mixed-up action gestures in both sets, removed Corin's unintended bib/belt, and regenerated her seated/sleep group after a background-glow removal edit failed. Only the clean redrawn source enters runtime packaging. Fifteen saved source PNGs, including rejected drafts, match original generated file hashes.

Final raster checks pass at **512px/y495**, transparent corners, no clipped/detached figures, eight distinct walk frames and walk-height spreads **4px / 2px**. Packaging uses whole-figure uniform registration and mechanical SVG export, without anatomy stretching or raster splicing. **109/109 focused tests pass** for renderer selection, purchase/equip/reload, coast restoration, retry, readiness, packaging and replacement checks. Production bundle audit verifies **23 packages / 460 PNGs** against current manifest/public/build hashes. All twenty-three staged reports and seventeen archived review configurations validate.

Current inventory: **211 usable records, zero unavailable or missing references; 25 missing sets / 628 frames** (9 daily outfits, 16 swimsuits). Seven later Coast Lane owners have four added daily outfits; Ellis has three. All eight have one added swimsuit. Next: **Ellis Outfit 4, Scenic Detour**, then eight Outfit 5 sets and sixteen swimsuit 2–3 sets. Keep original-guided proportion, garment, pose and gait review for every set.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native UI interaction or real purchase occurred.

## 2026-12-18 — Shop-Floor Ease and Seasonal Crate installed

Installed **Solene Outfit 4, Shop-Floor Ease**, and **Mallow Outfit 4, Seasonal Crate**, for **40 coins each**, with forty character-only runtime PNGs. Solene wears an espresso cardigan, cream top, plum trousers and brown loafers. Mallow wears a deep ochre blouse, forest-green pinafore and brown boots; the darker palette distinguishes it from her starter. Hands are empty; no crates, fabric, plants, books, windows, pillows or other props appear.

Original-guided static review covered complete twenty-frame contact sheets plus original/export standing, seated and walk comparisons. Built-in edits corrected Solene's sleeve length, seated play pose and action gestures; her first walk export was rejected at 7px height spread and corrected to **4px**. Mallow's drafts needed palette, background-speckle, work-gesture and drag-sleeve corrections; final walk spread is **0px**. All sixteen saved generated source PNGs match their original generated files by hash. Runtime checks pass at **512px/y495**, with transparent corners and no clipped or detached figures. No body-part stretching or raster splicing was used.

**103/103 focused tests pass**: runtime renderer selections, purchase/equip/reload, coast restoration, retry, readiness, packaging and replacement checks. Production build passes (**10.36s**). The bundle audit verifies **21 packages / 420 PNGs** against current manifest, public and built hashes; all twenty-one staged reports pass the existing gate. Seventeen archived review configurations remain valid, with zero current uninstalled candidates.

Current inventory: **209 usable records, zero unavailable or missing references; 27 missing sets / 668 frames** (11 daily outfits, 16 swimsuits). Tavi/Fenn/Rhea/Solene/Mallow have four added daily outfits; Soren/Corin/Ellis have three. All eight have one added swimsuit. Next: Soren, Corin and Ellis Outfit 4, then eight Outfit 5 sets and sixteen swimsuit 2–3 sets. Keep original-guided proportion, garment, pose and gait review for every set.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native UI interaction or real purchase occurred.

## 2026-12-18 — Model-Boat Afternoon and Orchard Flowers installed

## 2026-12-18 — Story Exchange and Color Study installed

Installed **Fenn Outfit 4, Story Exchange**, and **Rhea Outfit 4, Color Study**, for **40 coins each**. Forty character-only runtime PNGs preserve original-guided identity and compact proportions, empty hands, clothing continuity and eight distinct walking phases. Fenn wears a plum knit vest, cream blouse, slate skirt and buckle boots; Rhea wears a dusty-rose top, deep-teal skirt and burgundy Mary Janes. Built-in edits removed a pen-like remnant from Rhea's sketch hand and corrected a trouser-like fold in her passing skirt. Rejected drafts remain separate from runtime art.

Both normal-alpha contact sheets and new original/export pose comparisons were visually reviewed before installation. Raster checks pass at **512px/y495**, with transparent corners, no clipped or detached figures, and walk-height spreads **3px / 4px**. Thirteen generated source copies match the original generated PNG hashes. Packaging uses whole-figure uniform registration and mechanical export; no independent body-part scaling or raster splicing.

Added `scripts/wardrobe-pose-comparison.cjs JOB`: eight original/export pairs covering idle, think, rest, play and walk phases 1/3/5/8 at unchanged world scale. WebP references are decoded only into disposable review previews; installed/source art is unchanged. This extends the idle-only comparison, but remains manual visual evidence rather than an automated anatomy score. Full twenty-frame contact-sheet review remains required.

**97/97 focused tests pass**: renderer frame selection, purchase/equip/reload, coast restoration, receipt retry, readiness, packaging and replacement checks. Production build passes; bundle verification checks **19 packages / 380 PNGs** against current manifest, public and build hashes. All nineteen staged package reports pass the existing gate; all seventeen archived review configurations validate.

Current inventory: **207 usable records, zero unavailable or missing references; 29 missing sets / 708 frames** (13 daily outfits, 16 swimsuits). Tavi, Fenn and Rhea have four added daily outfits; the other five later Coast Lane owners have three. All eight have one added swimsuit. Next: Solene/Soren/Mallow/Corin/Ellis Outfit 4, then Outfit 5 and swimsuit 2–3 briefs. Keep original-guided proportion, pose, gait and character-only review for every set.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native UI interaction or real purchase occurred.

## 2026-12-18 — Soren proportions corrected; Study-and-Repair Layers installed

Corrected **Soren Outfit 2, Weatherwise Harbor Jacket**, and **Outfit 3, Model-Boat Afternoon** with forty redrawn character-only frames. Original pose references guided the broader head and more compact body silhouette; all actions and walk strips were reviewed. New `-v2` runtime/public packages replace the manifest selections while old files/evidence remain preserved. Walk-height spreads: **0px / 3px**. This is static visual review, not native animation acceptance.

Installed **Tavi Outfit 4, Study-and-Repair Layers**, for **40 coins**: twenty character-only frames, deep-teal vest, cream blouse, dark-plum skirt, opaque tights and brown boots. A built-in correction restored the final forward stride after a draft repeated a passing pose. Its walk-height spread is **2px**. All new source copies match original generated PNG hashes; packaging uses only whole-figure uniform registration and mechanical SVG-to-PNG exports.

The installer now permits an explicitly configured versioned replacement only when the previous installation item, complete canonical frame set, manifest and every old raster hash still match. It preserves old files and rejects same-directory replacements. Three regressions cover successful migration, changed final prior sprite and stale prior manifest. **91/91 focused tests pass**; production build passes in **8.90s**. Bundle audit verifies **17 packages / 340 PNGs** with matching manifest/public/build hashes. Review configurations: 17 archived, zero current uninstalled candidates.

Current inventory: **205 usable records, zero unavailable or missing references; 31 missing sets / 748 frames** (15 daily outfits, 16 swimsuits). Tavi has four added daily outfits; the other seven later Coast Lane owners have three. All eight have one added swimsuit. Next: the seven remaining Outfit 4 sets, then Outfit 5 and swimsuit 2–3 briefs. Continue original-guided proportion checks for every new frame and extend the review to older residents.

Native live animation, shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native UI interaction or real purchase occurred.

## 2026-12-18 — Sea-Glass Walk and Landmark Sketch Day installed

Installed Corin Outfit 3 **Sea-Glass Walk** and Ellis Outfit 3 **Landmark Sketch Day**, 36 coins each: forty character-only PNGs, empty hands, no props or scenery. Runtime checks pass at 512px/y495 with walk-height spreads 6px/3px; original generated source copies were verified byte-for-byte. Corin's first walk strip was regenerated after an 8px rejection.

**85/85 focused tests pass**, production build passes (9.81s), and the bundle audit verifies **16 packages / 320 PNGs** against manifest, public and build hashes. Inventory: **204 usable records, zero unavailable/missing references; 32 missing sets / 768 frames** (16 daily outfits, 16 swimsuits). All eight later Coast Lane owners now have three added daily outfits and one added swimsuit.

A new same-scale original/Outfit 2/Outfit 3 comparison confirms a separate proportion issue: **Soren Outfit 2 and Outfit 3 need source-art correction for smaller-looking heads/longer bodies**. Geometry passing is not anatomy acceptance. See `docs/manaverse/wardrobe-proportion-review.md`; this issue is additional to the 32 missing sets. Corin/Ellis static comparisons were reviewed before installation. Other actions, older residents and native live animation still require broader review.

Native shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. No browser/native UI interaction or real purchase occurred. Next: Soren proportion correction, remaining daily outfits 4–5 and swimsuits 2–3.

Installed **Soren Outfit 3, Model-Boat Afternoon**, and **Mallow Outfit 3, Orchard Flowers**, for 36 coins each. Both have twenty character-only PNGs with empty hands: idle, blink, ten actions and eight reference-guided walk frames. Soren wears an oat henley, navy vest, warm-gray trousers and red deck shoes; Mallow wears a cream blouse, coral skirt, moss bib apron with two plain square pockets and brown boots. A built-in edit corrected Soren's work draft, which had repeated his thinking gesture. No boats, flowers, loose props, windows, pillows, furniture or scenery appear.

Normal-alpha runtime reviews and actual raster checks pass: 512px canvas, y=495 land floor, transparent corners, no clipped/detached figures, walk-height spreads **2px for Soren / 3px for Mallow**. Eleven generated source copies match their originals. Packaging applies only whole-figure uniform registration/clipping and mechanical PNG export. Jobs: `soren3` and `mallow3`.

Strengthened install evidence validation: each frame's finite, uncut bounds, positive height and y495 land floor are checked against its measurements. Walking spread is recomputed from the eight measured heights and must match the report within the unchanged 6px limit; all eight raster hashes must differ. Passing summary flags alone cannot hide conflicting measurements. Three regressions cover invalid bounds/floors, misleading spread summaries and repeated walk hashes. All fourteen actual staged reports pass the stronger gate.

**79/79 focused tests pass** (`work/model-boat-orchard-wardrobe-runtime-20261218.log`); production build passes (`work/model-boat-orchard-wardrobe-build-20261218.log`). All fourteen packages pass renderer selection, single-charge purchase/equip/reload, coast-swimsuit persistence, daily-outfit restoration and retry fixtures. Production audit verifies **14 packages / 280 PNGs** against current manifest and installation/public/build hashes. All 17 archived review configurations validate.

Current inventory: **202 usable items, zero unavailable entries or missing references; 34 missing sets / 808 frames** (18 daily outfits, 16 swimsuits). Tavi/Fenn/Rhea/Solene/Soren/Mallow have three added daily outfits each; Corin/Ellis have two. All eight have one added swimsuit. Review queue: fourteen installed packages, zero current uninstalled candidates, seventeen archived sheets. Next: complete Corin/Ellis Outfit 3, then remaining Outfit 4–5 and swimsuit 2–3 briefs.

Native live animation/shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. Work stayed repository-only with built-in image generation; no browser/native UI interaction or real purchase occurred.

Details and evidence: [documentation baseline](DOCUMENTATION_BASELINE.md).

## 2026-12-18 — Quiet-Coast Weekend and Binding-Bench Apron installed (previous checkpoint)

Installed **Tavi Outfit 3, Quiet-Coast Weekend**, and **Fenn Outfit 3, Binding-Bench Apron**, for 36 coins each. Each has twenty character-only PNGs with empty hands: idle, blink, ten actions and eight reference-guided walk frames. Tavi uses a butter-yellow knit, navy pleated skirt, opaque charcoal tights and brown boots. Fenn uses a muted-rose blouse, cocoa bib apron with two plain square pockets/flat waistband, charcoal skirt and buckle boots. A built-in edit corrected Fenn's missing wide contact stride at walk frame 5. No windows, loose props, pillows, furniture or scenery appear.

Normal-alpha runtime reviews and raster checks pass: 512px canvas, y=495 land floor, transparent corners, no clipped/detached figures, walk-height spreads **2px for Tavi / 3px for Fenn**. Eleven generated source copies match their originals. Packaging uses only whole-figure uniform registration/clipping and mechanical PNG export. Job aliases are `tavi3` and `fenn3`.

Fixed a staging gap: the packager now loads, validates and renders all twenty frames before its first output write. Missing final sources, clipped late geometry and renderer failures leave prior staging files untouched. Four new packager regressions cover a valid complete export and those three late failures. Re-exported real packages match their earlier staged measurements/hashes.

**70/70 focused tests pass** (`work/quiet-coast-binding-wardrobe-runtime-20261218.log`); production build passes (`work/quiet-coast-binding-wardrobe-build-20261218.log`). All twelve continuation packages pass renderer selection, single-charge purchase/equip/reload, coast-swimsuit persistence, daily-outfit restoration and retry fixtures. Production bundle audit verifies **12 packages / 240 PNGs** against installation/public/build hashes and current manifest selections. All 17 review configurations validate.

Current inventory: **200 usable items, zero unavailable entries or missing references; 36 missing sets / 848 frames** (20 daily outfits, 16 swimsuits). Tavi/Fenn/Rhea/Solene each have three added daily outfits; Soren/Mallow/Corin/Ellis each have two. All eight have one added swimsuit. Review queue: twelve installed packages, zero current uninstalled candidates, seventeen archived sheets. Next: complete Outfit 3 for Soren/Mallow/Corin/Ellis, then remaining Outfit 4–5 and swimsuit 2–3 briefs.

Native live animation/shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. Work stayed repository-only with built-in image generation; no browser/native UI interaction or real purchase occurred.

Details and evidence: [documentation baseline](DOCUMENTATION_BASELINE.md).

## 2026-12-18 — Cardmaker’s Day and Pattern-Sampler installed (previous checkpoint)

Installed **Rhea Outfit 3, Cardmaker’s Day**, and **Solene Outfit 3, Pattern-Sampler**, for 36 coins each. Each has twenty character-only PNGs with empty hands: idle, blink, ten actions and eight reference-guided walk frames. Rhea wears a plain ivory puff-sleeve dress with one flat plum sash; Solene wears a teal puff-sleeve blouse and a single gold A-line skirt with one teal zigzag band. Built-in edits corrected Rhea's second-walk ivory color, removed a retained pen from Solene's sketch pose and replaced her trouser-shaped walk draft with the skirt. No windows, loose props, pillows, furniture or scenery appear.

Normal-alpha export reviews and raster checks pass: 512px canvas, y=495 land floor, transparent corners, no clipped/detached figures, walk-height spreads **4px for Rhea / 6px for Solene**, within the unchanged 6px limit. Thirteen generated source copies match their originals. Packaging uses only whole-figure uniform registration/clipping and mechanical PNG export; only PNGs ship.

The shared job registry now supports explicit `owner`, `outfit` and `runtimeDirectory`, allowing `rhea3` / `solene3` jobs alongside the eight existing Outfit 2 jobs. Registration resolves pose references through the resident owner; plans and installers reject mismatched set IDs. Commands: `python scripts/wardrobe-registration-plan.py --owner rhea3 --continuity`, `node scripts/package-wardrobe-svg.cjs --owner rhea3 --rasterize`, `python scripts/verify-wardrobe-runtime.py --owner rhea3 --staged`, then install/reverify after normal-alpha review. `solene3` works identically. Existing owner-only commands retain Outfit 2 paths.

**60/60 focused tests pass**, including all ten packages' renderer/purchase/equip/reload/coast/restoration/retry checks and new Outfit 3 routing/mismatch regressions. Production build passes. `node scripts/wardrobe-bundle-audit.cjs` verifies **10 packages / 200 PNGs** against current manifest, public and build hashes. All 17 review configurations validate. Logs: `work/cardmaker-pattern-wardrobe-runtime-20261218.log`, `work/cardmaker-pattern-wardrobe-build-20261218.log`.

Current inventory: **198 usable items, zero unavailable entries or missing references; 38 missing sets / 888 frames** (22 daily outfits, 16 swimsuits). Rhea/Solene have three added daily outfits each; the other six later Coast Lane owners have two. All eight have one added swimsuit. The review queue has ten installed packages, zero current uninstalled candidates and seventeen archived sheets. All old sheets are rejected/superseded; this does not complete the remaining briefs. Next: generate complete Outfit 3 sets for the other six owners, Outfit 4–5 sets, and swimsuits 2–3.

Native live animation/shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. Work stayed repository-only with built-in image generation; no browser/native UI interaction or real purchase occurred.

Details and evidence: [documentation baseline](DOCUMENTATION_BASELINE.md).

## 2026-12-18 — Rhea and Solene wardrobes and production bundle audit (previous checkpoint)

Installed **Rhea Outfit 2, Ribbon Workshop**, and **Solene Outfit 2, Pocket-First Set**, for 32 coins each. Each has twenty character-only PNGs with empty hands: idle, blink, ten actions and eight reference-guided walk frames. Rhea uses a long-sleeve apricot bolero, plain cream blouse, navy calf-length culottes and burgundy Mary Janes; Solene uses a straight long-sleeve plum blouse, cream wide-leg trousers with two plain square patch pockets and plum loafers. Built-in edits corrected Rhea's short-sleeve walk draft and Solene's looking-up sleeve/pocket seams before installation. No windows, loose props, pillows, furniture or scenery appear.

Static normal-alpha runtime reviews and actual raster checks pass: 512px canvas, y=495 land floor, transparent corners, no clipped/detached figures and **2px walk-height spread for both sets**. Thirteen original generated source copies are preserved unchanged; packaging uses whole-figure uniform registration/clipping and mechanical PNG export. Only PNGs ship.

**52/52 focused tests pass** (`work/rhea-solene-wardrobe-runtime-20261218.log`); production build passes (`work/rhea-solene-wardrobe-build-20261218.log`). All eight continuation packages pass renderer selection, purchase/equip/reload, owned coast-swimsuit persistence, daily-outfit restoration and retry fixtures. New `node scripts/wardrobe-bundle-audit.cjs` verifies the current manifest selects each installed frame and checks public/build hashes against installation records: **8 packages / 160 PNGs pass**. Four regressions cover a valid bundle, stale final walk frame, missing output and changed manifest. All 17 review configurations validate.

Current inventory: **196 usable items, zero unavailable entries or missing references; 40 missing sets / 928 frames** (24 daily outfits and 16 swimsuits). All eight later Coast Lane owners now have two added daily outfits and one added swimsuit each; each still needs daily outfits 3–5 and swimsuits 2–3. The review queue records eight installed packages, two current candidates and fifteen archived sheets. The Rhea Cardmaker’s Day and Solene Pattern-Sampler candidates are **Outfit 3**, still uninstalled; they were not superseded by these distinct Outfit 2 packages. Continue their continuity/pose/gait corrections and the remaining briefs.

Native live animation/shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. Work remained repository-only with built-in image generation; no browser/native UI interaction or real purchase occurred.

Details and evidence: [documentation baseline](DOCUMENTATION_BASELINE.md#2026-12-18--rhea-and-solene-wardrobes-and-production-bundle-audit).

## 2026-12-18 — Soren and Mallow wardrobes and install preflight (previous checkpoint)

Installed **Soren Outfit 2, Weatherwise Harbor Jacket**, and **Mallow Outfit 2, Herb-Garden Wrap**, for 32 coins each. Both have twenty character-only PNGs with empty hands, source-guided poses/gait and consistent clothing. Actual raster checks pass at 512px/y495, with transparent corners, no clipped/detached figures and walk-height spreads of 4px/2px. Mallow's closed-eye sketch draft and added pocket stitching were corrected before installation.

Runtime packaging now checks every source hash, destination and manifest conflict before copying any files. Staged evidence must cover the twenty canonical named frames exactly; unknown/missing poses and incomplete/stale measurements are rejected. Four installer regressions prove successful/idempotent installation and no partial writes on a changed final source, final destination conflict or manifest conflict.

**42/42 focused tests pass**, production build passes, all 17 review configurations validate, and all forty new PNGs match their installed hashes in `dist/`. Current catalog: **194 usable items, zero unavailable entries or missing references; 42 missing sets / 968 frames**. Six newer coast owners have two added daily outfits; Rhea and Solene still have one. Review queue: six installed packages, two current uninstalled candidates, fifteen archived sheets.

Continue with Rhea/Solene pose, gait and continuity repairs and the remaining wardrobe briefs. Native live animation/shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup restore acceptance remain open. This work used repository tools and built-in image generation only; no browser/native UI interaction or real purchase occurred.

Details and evidence: [documentation baseline](DOCUMENTATION_BASELINE.md#2026-12-18--soren-and-mallow-wardrobes-and-install-preflight).

## 2026-12-18 — Corin and Ellis runtime wardrobes installed (previous checkpoint)

Corin Outfit 2, **Clay-Workshop Apron**, and Ellis Outfit 2, **Shaded-Route Layers**, are installed for 32 coins each. Each package has twenty character-only PNGs: idle, blink, ten actions and eight source-guided walking frames. Corin uses a consistent flat teal sash and two apron pockets; Ellis uses an olive overshirt, cream tee and full-length blue-gray trousers. Hands stay empty; there are no windows, props, scenery, furniture or pillows. Ellis retains his original standing play gesture.

Actual raster measurements pass: 512px canvas, y=495 land floor, transparent corners, no clipped/detached figures, and walk-height spreads of 5px (Corin) and 3px (Ellis). Built-in image edits corrected sash continuity, Corin's oversized last walk frame, Ellis's rolled cuffs and first-half background haze. Original generated PNGs are preserved; SVG packaging applies only whole-figure uniform scale/translation and cropping. Only exported PNGs ship. Corin's superseded draft public folder remains preserved but unreferenced; the installed slug is `corin-clay-workshop-apron-v2`.

The shared jobs registry now configures all four installed continuation packages. Registration resolves each owner's actual manifest references, including Ellis's PNG templates. `python scripts/verify-wardrobe-runtime.py --owner ellis --staged` measures exports before installation. The installer requires matching successful measurements and hashes, rejecting failed or stale evidence before writing assets. The same commands accept tavi, fenn and corin.

Verification: **32/32 focused tests pass** (`work/corin-ellis-wardrobe-runtime-20261218.log`); production build passes (`work/corin-ellis-wardrobe-build-20261218.log`). All four installed packages pass actual renderer selection, single-charge purchase/equip/reload, owned coast-swimsuit persistence and daily-outfit restoration fixtures. The pre-install guard rejects failed geometry, incomplete packages and stale hashes. All 17 review configurations validate.

Current inventory: **192 usable installed items, zero unavailable entries, zero missing asset references; 44 missing sets / 1,008 frames**. Tavi, Fenn, Corin and Ellis each have two added daily outfits; Soren, Mallow, Rhea and Solene each have one. The review queue separates four installed packages, four current candidates and thirteen archived sheets. Continue with remaining candidate pose/gait/continuity repairs and the remaining set briefs in the wardrobe guide.

Native live animation/shop/purchase/reopen, keyboard/layout/restart, generated artwork/export, café interruption, timezone and backup-restore acceptance remain open. Work remained repository-only; no browser/native desktop interaction or real purchase occurred.

## 2026-12-18 — Installed Fenn Mapmaker’s Green Layers

Installed Fenn's second daily outfit with 20 reviewed character-only PNGs. Rebuilt action poses to correct standing/walking proportions, cleaned the second-half alpha haze and standardized the long cardigan. Actual runtime PNGs have a shared 512px/y495 registration and 1px walk-height spread.

Shared package/wardrobe/readiness tests pass 23/23; production build passes. Both Fenn and Tavi pass automated renderer, purchase/equip/reload, coast restoration and retry checks. The catalog now has **190 usable items**, with **46 sets / 1,048 frames remaining**. See [evidence and remaining work](DOCUMENTATION_BASELINE.md#2026-12-18--installed-fenn-mapmakers-green-layers). Native live acceptance stays open; work remains repository-only.

## 2026-12-18 — Installed Tavi Route-Card Day

Installed Tavi’s second daily outfit with 20 reviewed character-only PNGs. Buttonless jacket continuity, scale between walk halves and the 512px/y495 runtime packaging are corrected. The catalog now has 189 usable items; **47 sets / 1,068 frames remain missing**. Seven other set candidates remain uninstalled.

Twenty focused checks pass, including actual renderer frame/action selection, purchase/equip/reload, coast swimwear restoration and retry protection; production build passes. No native live purchase or animation acceptance is claimed. See [installation evidence and remaining work](DOCUMENTATION_BASELINE.md#2026-12-18--installed-tavi-route-card-day). Continue with Fenn’s clothing continuity/action packaging and the remaining sets; work remains repository-only.

## 2026-12-18 — Registered pose previews and wardrobe readiness repair

Tavi now has 20 reference-guided character-only review frames, and Fenn has an eight-frame reference-guided walk. Measured whole-figure registration keeps both previews inside 443px canvases with all walk floors at y=435. This corrects the preview grid/anchor problem; it is not native installation approval. Cross-batch clothing/visual continuity and packaging into the existing 512px wardrobe contract remain open.

Fixed the paid-art readiness gate: missing blink/action drawings, blank/sparse frames and duplicate animation paths now keep an item unavailable; incomplete art cannot charge coins or grant ownership. All 188 installed entries still pass. Focused wardrobe/purchase tests pass 17/17; production build passes. See [current evidence and remaining work](DOCUMENTATION_BASELINE.md#2026-12-18--registered-pose-previews-and-wardrobe-readiness-repair). Zero new sets installed; 48 complete sets remain missing. Work remains repository-only.

## 2026-12-18 — Character-only wardrobe correction and pose/gait review

New wardrobe art is restricted to the character and worn clothing/accessories, with empty hands. No windows, scenery, furniture, pillows, books, tools or loose props. The standard and canonical action order are recorded in [the chibi template](manaverse/chibi-template.md).

The [review queue](../work/town-events/wardrobe-expansion-v1/review-20261218.html) now has eight current candidates covering one missing daily set for each Coast Lane resident, plus nine rejected/superseded full sheets. Ten new full-sheet outputs correct the seven earlier prop-bearing attempts and add Tavi/Ellis; two additional Tavi walk strips use her actual installed frames as pose references. Exact prompts: [character-only sheets](../work/town-events/wardrobe-expansion-v1/prompts-character-only-20261218.json) and [Tavi walk strips](../work/town-events/wardrobe-expansion-v1/prompts-tavi-reference-walk-20261218.json), generated with the built-in image tool. Original PNG bytes are preserved.

Static character-only review passes for the eight current candidates. Fenn's standing sleep was corrected to lying sideways; Solene's work hands were redrawn empty; Mallow's looking-up pose now includes her whole body without a window. Remaining blockers include repeated/contact-like or high-knee walk phases, Mallow's adult proportions, and registration. Alpha-above-32 ink reaches assumed cell boundaries in every current sheet, so uniform auto-slicing is unsafe. Tavi's reference-based strips follow her source poses more closely, but the halves differ in visible height and floor position; they are not installation-ready.

The review page now preserves PNG cell aspect ratios, shows recorded review failures, and synchronizes each candidate with its resident's installed eight-frame walk. Rejected attempts are separated from current candidates. The page is prepared and its JavaScript/references verified; no browser/native animation acceptance is claimed.

Verification: 12/12 wardrobe regression checks pass (`work/wardrobe-character-only-regression-20261218.log`); all 17 page configurations and their source frames validate. The catalog audit confirms 188 installed items, zero unavailable records and zero missing referenced files. Zero new sets approved or installed; the gap remains 48 sets / 1,088 frames. Outstanding Mana native keyboard/layout/restart, purchase/equip/reopen, artwork/export, café refund, timezone and backup-restore acceptance remains open. Continue repository-only.

## 2026-12-18 — Shop idle focus and wardrobe review

Fixed idle auto-focus interrupting an open shop dialog; native retest exceeded 59 seconds. Isolated timer behavior and verified 24 targeted checks plus a passing build. All 188 installed wardrobe entries resolve; 48 complete sets remain missing. Three new sheets are review-only, with exact prompts, alpha diagnostics and a synchronized Soren comparison. No new art was installed. See [current scope and evidence](DOCUMENTATION_BASELINE.md#2026-12-18--native-shop-idle-focus-and-wardrobe-review-continuation).

## 2026-12-18 — Native phone Escape and completed validation

Mana's phone now closes on an unhandled Escape after a layout switch, even when focus remains outside the phone. Focus returns to the current launcher if the original element was detached. Native Room + Chat / All three containment and dismissal were observed in the Living Space, and Room + Chat was restored with the phone closed. Nested handled Escape remains respected.

Final split suite validation covers 1,538 passing executed tests and two existing skips. After the phone repair, the full affected foundation/camera suites pass 533 checks with two skips; the production build passes. Evidence and remaining gaps: [documentation baseline](DOCUMENTATION_BASELINE.md#2026-12-18--fresh-suite-verification-and-native-phone-acceptance).

## 2026-12-18 — Repair town-clock migration and recovery audits

Rooms missing a simulation clock now start at detection time. Plant watering history and the Unix epoch no longer imply town activity. Existing valid clocks remain intact. This prevents unrelated offline catch-up, payments and long recovery runs for migrated/raw rooms.

The full festival, recovery, setback and weekly-commitment suites pass 33/33, with a regression for clock migration and preservation. The busy-week audit distinguishes ordinary scheduled economy changes from rewards for unfinished social plans; the setback fixture begins after its real weekly allowance. Production build passes. A fresh full-suite run and targeted fixture repairs are recorded in [the documentation baseline](DOCUMENTATION_BASELINE.md); native recovery, backup-restore and broader product acceptance remain open.

## 2026-12-17 — Add optional artwork to shared creations

Completed two-person and group pages can now request one generated illustration from Town Projects. The player reviews the preview and explicitly attaches it; the image persists on the shared gathering record, so every credited participant sees the same art, including when the page is shown to friends in person. Artwork can be downloaded or removed. Validation still requires the completed gathering and, for groups, at least two actual attending contributors. Saved contribution lines and credits do not change; image bytes are excluded from resident prompts and shared images use the same per-image and aggregate project-art limits. No tests/build or live generation/save/reopen acceptance were run.

## 2026-12-17 — Add familiar Town Square choices for younger residents

Residents aged 7–12 can now pick a brief, no-cost supported activity in Town Square during their existing free-afternoon window. The options are limited to reading, sketching and thinking poses already present in each resident’s profile. Park options and all schedule, weather, commitment, route and interruption checks remain in place; other destinations keep their age gate. An already-arrived child Town Square activity may finish offline only if its full short interval crosses the saved-away checkpoint and passes the same schedule, commitment, weather and overlap checks; plans still en route receive no completion. No tests/build or live route/save-reopen check was run.

## 2026-12-17 — Save active town continuity when the app hides

When Manaverse is active at `visibilitychange`, the app now advances the small pending live interval and saves the resulting town timezone and needs checkpoint. When the town view is inactive, its existing timestamp-only checkpoint remains. No tests/build or live timezone-change/reopen acceptance were run.

## 2026-12-17 — Use the town year for decoration schedules

The decoration schedule’s default December dates now use the active town calendar year instead of the computer’s local year. Existing saved schedules and event hours are unchanged. No tests/build or New Year boundary preview were run.

## 2026-12-17 — Use town time for profile memories

Resident profile recent shared-moment dates now format in the configured Manaverse timezone. Aishi’s and Mana’s phone surfaces pass the same town-time value already used elsewhere; UTC timestamps and saved memories are unchanged. No tests/build were run. Live timezone-change acceptance remains open.

## 2026-12-17 — Use the active town timezone in wallet history

Passed the configured Manaverse timezone from both in-world phone surfaces into the wallet. Recent transaction times and last-use times for home improvements now display in that timezone; the saved ISO timestamps and economy behavior remain unchanged. No tests or build were run. Live timezone-change and existing-entry checks remain open.

## 2026-12-17 — Let players illustrate a finished resident project

Added a review-first optional image flow to completed project cards in the in-world phone. A local generated image is shown inline; only an explicit attach action stores it with the project. The image is compacted to JPEG and validated with per-image and aggregate storage caps. Existing project text, credits, deterministic SVG and SVG export remain unchanged. Production build passed (624 modules); existing offline/social and collaborative-creation suites passed 15/15 but do not test image generation or attachment. Live image generation and save/reopen remain unverified.

## 2026-12-17 — Label offline Town Hall encounters in the away report

The production build caught a missing Town Hall label in the saved-away activity summary. Added the location to the report mapping. The build and focused offline/social/recovery tests pass; live away/return presentation remains unverified.

## 2026-12-17 — Show repeated group traditions in public history

The Town Chronicle now marks a completed group plan as a familiar pattern only when its saved record links to two earlier completed sessions with full attendance, the same resident roster and activity, and the existing spacing rules. The original offered slot must use the familiar weekday and local time, while the exact roster and activity stay grounded through unanimously accepted alternatives. It retains the source gathering IDs as provenance. Public text describes repeated participation without assuming enjoyment or promising another gathering. No tests, build, live rendering or save/reopen check was run.

## 2026-12-16 — Put shared activity history on resident profiles

Added a profile section for each town resident that lists completed shared-activity types and recorded occasion counts with Aishi, plus up to three dated recent in-person shared moments with any resident friend, deduplicated across group memories. Private messages, invitations and schedule-only public co-presence are excluded; no relationship score or feelings are inferred. Production build passed; live profile and save/reopen confirmation remains open.

## 2026-12-16 — Resume accepted Aishi hangout routes after reload

Persisted the accepted short hangout state, including its owner, activity, route phase, reply and expiry. A reload can resume travel only while the saved ten-minute plan is still valid. If the shared scene had begun, reopening cancels the interrupted scene and writes no completed memory. Production build passed; live reload/interruption confirmation remains open.

## 2026-12-16 — Anchor scene menus to the visible map

Moved Manaverse scene dialogs, both phones, Activities and Town Square decoration to body-level portals with fixed coordinates measured from the currently visible map viewport. The measurement intersects scrolling and paint-clipping ancestors and tracks resize, scroll and layout transitions. The While Away card retains its intended nested phone layer. `npm run build` passed; no live browser or native Tauri acceptance was performed.

## 2026-12-16 — Keep a public exhibit history

Connected the opt-in Town Hall art display to the Chronicle with saved display and takedown timestamps. Only the page title and validated credit appear; the record does not imply views or reactions. Build passes; the live flow still needs acceptance.
## 2026-12-16 — Let residents make a story together

Added an optional story-strip format to creative-afternoon proposals. The art renderer numbers contributors’ fictional scene panels in order; it keeps the existing attendance and consent gates. Build passes; live behavior has not been checked.
## 2026-12-16 — Browse older Town Chronicle entries

The Town Hall Chronicle previously showed only its newest eight assembled entries. Added older/newer paging so players can browse every entry the current saved event, group, project, and public co-presence sources still retain, eight per page. The feature uses the same validated facts and existing privacy filters; it creates no records. `npm run build` passed; live paging and save/reopen display checks remain open.

## 2026-12-16 — Frame a saved shared page

Added a fifth bounded physical outcome for a completed shared page. Aishi can frame one saved collaborative page at home with an actually purchased small picture frame. The page contributors keep their digital credit; the physical print is saved as Aishi’s keepsake, the frame is reserved from reuse and hidden from inventory, and a nearby resident can accept or decline it. `npm run build` passed; live craft/gift/save-reopen checks have not yet been run.

## 2026-12-16 — Put the finished Reading Pavilion into daily life

Added one grounded free-afternoon choice that becomes available only after the saved pavilion project is complete. Residents who already support the reading pose can walk to its authored seat and spend a short quiet reading pause there. Schedule, weather, rest and interruption checks stay in place, and the saved outcome does not claim a specific book, purchase or company. Production build passed; no tests or live arrival/save-reopen acceptance were run.

## 2026-12-16 — Pressed-flower shared-page craft

Added a fourth bounded physical outcome for a completed shared page. Aishi can make one pressed-flower card at home using one actually purchased small bouquet and floral paper. The craft record retains the source page and its contributors while crediting Aishi as the physical maker; its two purchase IDs are reserved from reuse, the room saves the result, and the inventory hides the consumed inputs. Nearby residents can accept or decline the card as a keepsake gift, with the existing cooldown and saved memory. The production build passed after gift-flow wiring; no tests were run. Live craft, consent and save/reopen verification remain outstanding.

## 2026-12-16 — Restore Mira's daytime park break

The afternoon planner and saved-plan validator now both allow Mira's familiar daytime park reading or sketching option, matching her profile. The existing free-time schedule, rest and weather gates still apply. This remains a solo short break, not a beach/market trip, a group outing or an invitation that implies attendance. `npm run build` passed; no tests were run. Live choice, travel, interruption and save/reopen acceptance remain open.

## 2026-12-16 — Allow independent teen free-afternoon trips

The solo destination option age gate now uses the town's existing independent-minor threshold of 13 instead of the adult threshold. Tavi, age 17, can take a zero-cost afternoon visit when her own schedule permits it, using her already-supported window pose for a quiet pause. Choices retain the existing route, commitment, rest and weather checks, and arrived-visit offline recovery uses the same age threshold. Under-13 solo restrictions and the separate adult-supervision requirement for group destination outings are unchanged. `npm run build` passed; no tests were run. Live choice, route, interruption and save/reopen acceptance remain open.

## 2026-12-15 — Local Manaverse menu sweep sample

In the local 1280×720 All three preview, checked Street Activities, Shellglass Beach activities, Neri’s Cottage Activities, Lantern Market Paper & Stories, and Thread & Tide Outfitters. Each dialog stayed inside the Manaverse scene pane with chat outside. Escape closed the dialogs and returned focus to the in-map opener. No purchases, beach actions or resident interactions were started. This is a sample only; remaining map/layout combinations, keyboard cases, native Tauri and live persisted state remain open.

## 2026-12-15 — Offline recovery for resident-led garden workdays

Accepted, not-yet-started Community Garden workdays now recover after an app-away interval when their complete saved slot still passes schedule, supervision, commitment, overlap and clear-weather checks. Recovery advances crop growth through the scheduled day, assigns three distinct available bed tasks to the accepted participants, applies them together and saves actor-level garden work facts. Garden catch-up runs afterward so it cannot consume the same day's work first. Plain accepted beach and market outings can also recover as time spent together under the existing schedule and outdoor-weather checks; no purchases or beach cleanup are inferred. `npm run build` passed; no tests or live away/return and save/reopen acceptance were run.

## 2026-12-15 — Verify Mallow Outfit 2 comparison

Opened the review page through the local Vite preview. The full 20-pose candidate sheet loaded; the approved walk and Outfit 2 walk appeared side by side, advanced together, and showed all eight frames in their strips. Fixed the approved-frame strip so it redraws as each source image finishes loading. The candidate remains review-only: no catalog, manifest, or runtime sprite changed. The eight Coast Lane residents still need 48 complete reviewed wardrobe sets.

Corrected the installed-walk image URLs in both the Soren and Mallow review pages to use Vite’s public root. Reloaded both pages: the approved and candidate walks rendered, and the dev server emitted no further `/public/` path warnings.

## 2026-12-15 — Recheck Manaverse route and overlay acceptance

Fresh local Vite preview reached the Community Garden from Park after walking and returned to Mana’s Companion Room. In All three at 1280×720, Lantern Market’s stalls dialog measured 471×520 px inside the 510×544 px scene viewport; chat remained outside and undimmed. No purchase or garden action was started. The static route/art audit again covered 25 residents, 177 routine plans and 50 areas with zero unreachable targets, missing action sprites or blocked connections. Production build passed. The previously seen React update-depth errors were stale 2026-12-14 console entries and did not recur after reload; no code fix is claimed. Browser preview only; native Tauri, full live coverage and save/reopen acceptance remain open.

## 2026-12-14 — Preserve arrived solo afternoons through recovery

Destination visits now persist a timestamp after the resident physically reaches the authored destination. Saved-time recovery may complete only the remaining 30–60 second session for an adult solo outing that was already underway before the saved away checkpoint. The saved option must still pass its schedule, accepted-commitment, weather and offline-timeline checks. Unconfirmed arrivals and ordinary unfinished plans retain interruption behavior. `npm run build` passed; live away/return, interruption and save/reopen acceptance remain open.

## 2026-12-14 — Extend adult free-afternoon destinations

Expanded the existing optional free-afternoon system with Town Square, Community Garden and Town Hall visits for adults, alongside the existing Beach and Market. New options use supported resident poses, authored public floor points, and existing movement routes; the model cannot turn a visit into civic work, garden care, shopping, swimming or a finished creation. Children remain excluded from solo destination trips. `npm run build` passed; live selection, arrival, weather/interruption and save/reopen acceptance remain open.

## 2026-12-14 — Manaverse close-out evidence

Extended the All three layout preview record with Street Activities, the Town Hall notice board, and Coffee Shop specials. The overlays stayed within the Manaverse scene pane and did not cover chat. The Town Hall Art display contained no saved page, and the café had no fresh serving; no action was taken. Park → Community Garden arrival was not confirmed within 30 seconds, so the route remains open for a live arrival check. The review-only Soren Outfit 2 asset remains gated on user approval; native Tauri and save/reopen acceptance remain open.

## 2026-12-14 — Prepare Mallow Outfit 2 for review

Generated a new full 20-pose Mallow outfit sheet from her existing standing and walking sprites. The first draft contained a baked checkerboard and was not used; the v2 sheet has transparent alpha. A local HTML review page presents the 20 poses, all eight walking frames and a looping walk preview. The preview has not been browser-reviewed by the agent because local file URLs are blocked by browser policy; the user needs to open the linked page to assess the animation. Nothing was added to the runtime manifest or shop. The Coast Lane catalog remains 48 sets short.

## 2026-12-14 — Sweep map destinations and scene menus

Used an isolated production-preview browser in Room + Chat to select all 43 phone-map destinations. Opened the Phone Map and 13 view-only dialogs across the Beach, Market, Coast Lane lobby, Coffee Shop, Town Hall and Community Garden. All tested dialogs stayed inside the active scene viewport with chat separate; Tab/Shift+Tab stayed within each dialog and Escape closed them. The initial map sweep did not open the Dive-in activity launcher; the Park follow-up is recorded separately below. No purchases or resident/world actions were triggered. Native Tauri, live door routes and save/reopen acceptance remain open.

## 2026-12-14 — Verify Dive-in activity launcher on Park

From Mana’s Living Space in Room + Chat, entered Dive-in and traveled through Street to Park. Park’s Activities and invitations dialog measured x=49.5–409.5 inside the scene pane x=0–490.2; chat began at x=490.2. Tab/Shift+Tab remained on the only available dialog control, and Escape closed the dialog and returned focus to the launcher. No nearby resident was available, so no invite or activity was started. This closes only this local preview case; native Tauri, save/reopen and restart acceptance remain open. Evidence: `work/town-events/menu-containment-closeout-20261214/activity-launcher-followup.json`.

## 2026-12-14 — Sample scene menus in All three layout

At 1280×720 in the isolated local Vite preview, Living Space and Park Activities, Shellglass Beach activities, Thread & Tide Outfitters, the Coast Lane house board, and Aishi’s phone/Phone Map stayed within the middle scene pane; chat began at the pane’s right edge. Escape closed dialogs and restored their opener where checked. No purchase, plan join, invitation or activity was started; no map destination was selected. This is a sample, not every scene/menu pair. Evidence: `work/town-events/menu-containment-closeout-20261214/full-map-menu-all-three-followup.json`.

## 2026-12-14 — Close resident home-routing misses

The full-roster route/asset audit exposed that Coffee-twin midday activity selection ignored the activity’s explicit bedroom area, sending a bedroom-desk pose to the shared home. It also showed Ellis and Tavi’s homes were omitted from the resident-floor route mapping. Both routes now use the authored areas. Re-ran the static audit across 25 residents, 177 routine plans and 50 areas: no unreachable routine positions, missing action sprites or blocked map connections. `npm run build` passed. Live movement and save/reopen acceptance remain open.

## 2026-12-14 — Verify full-app Beach and Market menu containment

Isolated browser preview confirmed Shellglass Beach activities and Lantern Market stalls remain inside the Manaverse pane in Room + Chat. The message draft field remained reachable and was cleared without sending; both open dialogs stayed within the scene pane when switching to All three and back. No world action or purchase was committed. Native Tauri and the remaining map/menu, full keyboard/focus, and restart/recovery checks remain open.

## 2026-12-14 — Separate co-presence from friendship evidence

Schedule-only public co-presence memories no longer count as shared-friendship moments. That removes their influence on familiar-activity profiles and relationship-based pair weighting, while character memory prompts still expose them as public location/time facts and forbid claims of interaction or closeness. Production build passed; broader relationship and live-save acceptance remain open.

## 2026-12-14 — Include grounded offline encounters in civic history

Town Hall’s Chronicle now surfaces complete saved co-presence records from eligible offline public encounters. The renderer requires every directed participant-pair memory for the same event, matching time and venue, before listing it. The entry reports location and names without implying a conversation, shared activity or relationship change. Production build passed; live display and save/reopen acceptance remain open.

## 2026-12-14 — Reconcile agreed beach care while away

Saved, already-agreed and not-yet-started beach clean-ups can now complete on return if the entire planned slot was inside the saved-away window and all existing schedule, accepted-group, supervision, commitment, overlap and weather checks pass. Solo cleanup and another non-cancelled cleanup plan on the same town day prevent duplicate credit. The away recap, resident memory and Chronicle record only the three visible path scraps and agreed participants. `npm run build` passed; live away/return and save/reopen acceptance remains open.

## 2026-12-14 — Include completed beach care in the Town Chronicle

The Town Hall Chronicle now includes a completed Shellglass Beach clean-up only when its saved group gathering has at least three recorded actual attendees. It records the public place, date and attendee names, without publishing invitation reasons, private plans or dialogue. `npm run build` passed; no live cleanup or reload acceptance was run.

## 2026-12-14 — Add resident-led beach cleanup

Manaverse resident-led beach clean-up — 2026-12-14: eligible residents can propose a schedule-checked, adult-supervised daytime clean-up at Shellglass Beach. The group travels to the path, uses existing work poses around the three visible paper scraps, and clears those scraps only after a visible completed session. Solo cleanup already done, another non-cancelled cleanup plan that day, bad weather, missing child supervision, interruptions, or a cleared set of scraps block or stop it. Offline recovery may complete only a previously accepted, not-yet-started plan whose full slot passes the same schedule, attendance, supervision, commitment, conflict and weather checks; it records only those three scraps and actual attendees. It does not include swimming, shell collection, purchases, wider cleanup, or recurring traditions. `npm run build` passed. No live invitation, travel, interruption, map update or save/reopen acceptance was run.

## 2026-12-14 — Add a public Town Hall chronicle

Added an in-scene history page to the Town Hall notice board. It presents up to eight recent completed shared celebrations with recorded attendee lists and preparations. It uses completed saved events only, so it does not reveal private plans or infer activity during offline time. `npm run build` passed; no live event or reload acceptance was run.

# 2026-12-14 — Prevent map gestures through in-scene overlays

Added the scene-overlay marker and wheel-event boundary to the “while away” card and open character chat portal. The SceneViewport now treats clicks and drags on these overlays as UI input, not map panning. Static review confirmed the Market and Beach menu dialogs, phones and decoration editor use bounded in-scene overlay paths. A 1280×720 Room + Chat preview confirmed the expanded report and Mana’s scene chat composer stayed within the map pane; scrolling the report changed only its own scroll offset. Production build passed; the full live map/layout and native Tauri sweep remains open.

# 2026-12-14 — Add quiet group walks in Manaverse Park

Residents can choose a one-time quiet group walk along the familiar pond-to-east-path route. It uses four visible waypoints and the existing walk sprites, daytime availability, weather interruption, and the saved gathering recovery rules. Completion records only the walk. Production build passed; live invitation, route, interruption and save/reopen checks remain open.

# 2026-12-14 — Check Companion Room phone Map containment

In the 1280×720 local Vite All three preview, Mana’s phone Map screen remained inside the Companion Room scene viewport with chat outside. Closed the map without selecting a destination. This is one additional phone-screen case; broader map/menu and native Tauri acceptance remain open.

# 2026-12-14 — Check Lyra’s Library phone shell

In the 1280×720 local Vite All three preview, opening the phone shell in Lyra’s Library kept it within the room pane with chat outside. No phone app or town action was opened. This adds one case to the scene-containment evidence; the broader sweep remains open.

# 2026-12-14 — Verify Street scene overlays

Measured the local Room + Chat layout at 1280×720: the Street Activities overlay occupies x=12–661 within the active map viewport x=12–676, and the phone remains in that scene pane; the right chat pane begins at x=704. Closing Activities restores focus to the launcher. No action or purchase was triggered. Remaining maps/layouts and native Tauri are still open.

# 2026-12-14 — Check narrow Street scene overlays

In the 1280×720 All three preview, Activities and Aishi’s phone both stayed within the Street viewport (x=255–766), between avatar and chat panes. Each close restored focus to its launcher. No action, purchase or invitation was started. Remaining scene families and native Tauri are open.

# 2026-12-14 — Add Edda-hosted Town Square sketch groups

Added a small, schedule-checked resident group venue in Town Square for Edda and up to two invited friends. Reuses the existing journey, adult/guardian safeguards, actual attendance, outdoor weather rules and offline plan recovery; live and away reports preserve the named venue and do not claim a finished artwork. Production build passed; no tests or live acceptance were run.

# 2026-12-14 — Unify home-detail dialogs with map interactions

Moved activity-keepsake and paid home-improvement detail panels onto the shared scene dialog. They inherit the visible-scene bounds, keyboard focus trap, Escape close and opener focus restoration, with compact sizing for short details. Production build passed. A live preview found no saved keepsake or improvement to open; their exact visual fit remains for a future scene containing one.

# 2026-12-14 — Let groups sketch at the completed Reading Pavilion

The Reading Pavilion already hosted schedule-checked group reading. Eligible creative sketch groups can now use it after construction finishes, with existing floor positions, actual attendance and shared-page consent. Saved offline memories distinguish reading from sketch practice. Production build passed; no tests or live invitation/travel/reopen acceptance were run.

# 2026-12-14 — Add shared sketch pages to shoreline and market group outings

Expanded resident group slots at the beach and market with sketch practice. An optional group page must use the corresponding shore/market illustration; invitees may attend without contributing. The existing completion path validates contributors and credits only those present after a completed real journey. `npm run build` passed. No tests or live model/travel/restore acceptance were run.

# 2026-12-14 — Extend offline resident encounters to public places

Expanded schedule-grounded offline co-presence from only the park to the park, Community Garden, beach, market, café, Lyra’s Library, Town Square, Coast Lane lobby and Workshop. At each candidate window, residents must have a saved free routine in the same place and remain within the existing proximity limit for the whole interval. Outdoor locations still require clear weather; pair boundaries, existing commitments and the child/adult rules are preserved. Indoor café, library, apartment lobby and Workshop encounters do not depend on weather. Park candidate priority preserves the previous encounter behavior. Memory/report wording records only shared presence at the named place; no conversation or activity is inferred. Production build passed; no automated tests or live save/reopen acceptance were run.

# 2026-12-14 — Restore phone panels on every active Manaverse area

The top-level phone remains mounted while the player changes the viewed area, so its prior scene reference could go stale. Town Hall also renders directly into the active map body without a dedicated `.scene-viewport`; the phone button expanded but the phone panel had no valid overlay target. `useManaverseSceneViewport` now refreshes for an area change and resolves the active visible room body as a bounded fallback after checking for a dedicated viewport. The portal remains inside the map pane and the chat stays outside. `npm run build` passed. Local Vite previews showed the phone on Town Hall, Shellglass Beach, Lantern Market and Manaverse Park; Park also passed in the three-panel layout with chat outside. The outfit-shop menu remained inside Lantern Market; no purchase or action was made. Full map/menu, native Tauri, keyboard/focus, and restart acceptance remain open. No automated tests were run.

# 2026-12-14 — Keep the away recap inside the map

The saved “While you were away” recap was rendered above the active scene and consumed layout space. It is now an expandable card portaled into the current map viewport, with expanded content bounded by the visible scene and scrollable internally. Changing maps collapses it to keep important landmarks visible. A local 1280×720 Room + Chat preview confirmed this on Living Space, Street, Shellglass Beach and Lantern Market; beach activities, market stalls and Thread & Tide Outfitters also stayed in the map pane. No beach action or purchase was started. Keyboard/focus and native Tauri acceptance remain open. `npm run build` passed; no automated tests were run.

# 2026-12-14 — Extend resident keepsake gifting to younger residents

Removed the adult-only restriction from resident-to-resident keepsake offers. Any resident may offer a non-food keepsake from a recorded purchase they still own; both sides decide separately and acceptance records a one-time transfer. Under-13 residents require the family’s trusted adult (or another adult resident where no named guardian is set) nearby in the same map area, within 12 scene units; the condition is revalidated before saving either decision. Teens 13–17 can participate independently. `npm run build` passed; live offer/decline, supervision, and save/reopen verification remain open. No automated tests were run.

# 2026-12-14 — Move Dive-in actions into the map

The activity/invitation tray was a flex child below the active scene, so it occupied permanent space and reduced room for the map. Replaced it with a compact Activities launcher in the visible scene pane and a scene-contained dialog for hangout, favor, group-join and current-activity actions. The old reserved scene-height subtraction is gone. Shared scene dialogs now keep Tab/Shift+Tab focus inside and Escape closes/restores focus. Existing action handlers remain in place. Production build passed. Local 1280×720 and 900×700 previews confirmed containment, chat outside, keyboard focus containment and launcher focus return; no action was accepted. Other maps, broader keyboard/restart and native Tauri remain open. No automated tests were run.

# 2026-12-14 — Move resident conversation control into the map

The home-room Talk button was rendered before `SceneViewport`, shifting the map and breaking the in-world-only interaction rule. It now appears as a small speech control beside the resident inside the room scene, retaining the same eligibility and chat toggle. `npm run build` passed. A local Luna’s Home preview confirmed the control is inside the map; chat activation, resize and native Tauri acceptance remain open.

# 2026-12-14 — Move garden controls into the in-world scene

The Community Garden bed/action panel previously rendered before the map viewport. Bed buttons now open that bed’s status and available planting, care or harvest actions through `SceneInteractionDialog`, which targets the active viewport. Selecting an action closes the menu; hiding the garden also closes it, preventing it from reopening over another destination. Production build passed. Local 1280×720 preview confirmed the dialog stayed inside the garden viewport and focused Close; care activation, focus restoration and resize remain open. No automated tests were run.

# 2026-12-14 — Continue the scene-menu live sweep

Used the local three-panel Vite preview to follow Living Space → Street → Park → Shellglass Beach → Lantern Market. The phone in Living Space and the Beach activity, market-stall and Thread & Tide dialogs stayed within the visible Manaverse pane; the chat pane remained outside them. Closing the market dialog returned focus to the Paper & Stories opener. The beach exterior showed Neri’s cottage and its in-world door control without adding an interaction panel below the scene. No purchase or persistent store action was made. Native Tauri, remaining map/menu combinations, full keyboard/focus and restart acceptance remain open. Source review also confirmed town free-time intentions iterate the resident registry; documentation was corrected from the earlier three-resident summary. No build or automated tests were run in this documentation/live-review pass.

# 2026-12-14 — Align offline social grounding with the saved-plan rules

Removed a broad prompt statement that contradicted the return reconciler. The activity and town-wallet contexts now permit only previously saved eligible gatherings after all saved-time, availability, child-supervision, commitment and overlap checks pass. It continues to prohibit invented plans or dialogue. `npm run build` passed; no tests or live reopen check were run.

# 2026-12-14 — Broaden resident personal project choices

Added a second character-themed personal goal direction to residents who had only one. Options use the existing reading/sketch/tinkering activity evidence, so no new schedule or fabricated progress is introduced. `npm run build` passed; no tests or live acceptance were run.

# 2026-12-14 — Keep offline gathering memories venue-accurate

Offline shared memories now name the saved indoor venue for eligible Workshop, Lyra-library and Coast Lane lounge group plans; Pavilion reading is named separately from ordinary park time. Activity remains a sketch-planning or reading session. No unseen dialogue, book title, physical craft, lesson or finished object is added. The production build passed; no tests or live reopen acceptance were run.

# 2026-12-14 — Treat the Workshop as an indoor group venue

Added resident-led sketch-planning gatherings hosted by Tessa or Orion at the public Second Street Workshop. Separated adult-supervision rules from beach/market destination classification so indoor plans do not inherit market-trip language or outdoor-weather checks. Existing schedule, invitation, guardian, travel, attendance and offline overlap rules remain in force. The production build passed; no tests or live acceptance were run.

# 2026-12-14 — Refresh scene-dialog targets with layout changes

The map-scene dialog helper now reselects the visible Manaverse viewport when a room body becomes hidden or visible, its direct scene children change, or the window resizes. This prevents an already-open invitation dialog from staying attached to a stale or hidden map pane. Static review only; no build, tests or live verification for this adjustment. The broader representative map/scroll/resize menu sweep remains open.

## 2026-12-14 — Active Manaverse scene-pane lookup

Phone overlays now resolve the active, visible scene viewport outside the scrollable map instead of selecting the first mounted viewport, which may belong to a hidden destination. The lookup refreshes on component renders so travel can change its target. A live screenshot on Manaverse Street confirmed Aishi’s phone stayed within the map pane in the three-panel layout while chat remained undimmed. Other overlays, maps, scroll/resize states, and full live acceptance remain open. No build or tests were run.

## 2026-12-14 — Community Garden visits for resident groups

Added Community Garden as a daytime, schedule-checked group outing. The group proposal still needs fresh replies, uses the shared route/arrival/return lifecycle, and records only the attendees who completed the observed visit. Participants stand together without a work pose; dialogue is explicitly barred from inventing bed or crop state, gardening work or harvest. Aishi's garden controls pause during the visit so the completion record cannot contradict actual bed changes. Offline summaries and familiar-circle labels now name the garden accurately. The production build passed; no tests or live acceptance run was performed. Organized hands-on group tasks remain open.

## 2026-12-14 — Resident-led Community Garden workdays

Added a distinct group workday beside the observation-only garden visit. A current-state check assigns three schedule-eligible residents one task apiece on different beds; child guardians must be part of the three-person group. Each resident walks to their bed, and the garden state is revalidated and committed once after all three are visibly working for 15 seconds. If any participant is absent, interrupted, hidden, sheltered or on a different date, nothing is applied. The solo garden routine and visit behavior remain unchanged. The production build passed; no tests or live acceptance run was performed.

## 2026-12-14 — Manaverse documentation reconciliation

Synchronized the Manaverse status, roadmap, town foundation, economy, wardrobe/coast notes and next-chat handoff. Corrected stale descriptions of the resident cast, completed map expansions and swimming/wardrobe support. Recorded the current wardrobe gap: the eight Coast Lane residents have one additional land outfit and one additional swimsuit each, compared with five outfits and three added swimsuits for the earlier 18-owner set. The latest offline timeline has six focused recovery/café suites (30 tests) and a production build; live interrupted-meal, timezone-change and backup-restore acceptance is still pending. This entry records documentation alignment only; no application behavior changed.

## 2026-10-31 — Atelier Fill / Background Eraser / Magic Background Eraser; rear collar occlusion

## 2026-11-12 — Roadmap reconciliation

Source-guided Rock, Jazz, Pop and Country backings are installed with selectable leads, independent bass following, whole-song previews, preview mixing and the saved-cover handoff to Edit Tracks. The user closed the current cover milestone. Current scope, evidence and deferred work are recorded in [Current status](CURRENT_STATUS.md) and [Roadmap](ROADMAP.md).

## User test update — 2026-11-07

Genre changing failed the user’s three-song test: very poor quality and added windy noises. Earlier pipeline success is not musical acceptance. Hands-free is closed and removed from the pending list at the user’s request. This update changes documentation only; no code, saved audio, models or settings were altered. See [current status](CURRENT_STATUS.md).

<!-- current-status-2026-11-06 -->
## Current status — 2026-11-06

2026-11-06 documentation-only audit reconciled the roadmap with source, build/test logs and user reports. Added CURRENT_STATUS.md, corrected obsolete voice/wearable roadmap entries, recorded open vocal/recognition/draft/backup gaps, and compacted NEXT_CHAT_HANDOFF.md while preserving its full history in docs/archive. No generations, model downloads, saved-data edits or new feature changes were performed during this audit.

User accepted overall fit and requested collar cleanup plus three manual edit tools. Implemented in OutfitPrototype Edit toolbar: Fill (connected bucket with color picker), Background Eraser (brush samples starting background color, restricts removal to stroke and matching colors), Magic Background Eraser (connected click removal, existing background operation retitled). Settings in View: brush size, tolerance, fill color and usage hints. Cursor/brush ring works on-source and on-Mana. Locked layers, grouped undo/redo, project/draft/history round-trip retained. New CutRegion kinds fill/background-brush validated; color is hex6, tolerance0–120. Flooding uses current visible selected layer after earlier edits rather than stale original RGB. Transparent connected pixels ignore hidden RGB. Color fills retain opaque/partial alpha and can fill enclosed transparency. Raw source remains available to restore brush.

Verified with REAL isolated headless Chrome canvas:12 checks including opaque fill, isolated transparent fill, current filled-color magic erase, connected boundary protection, sampled brush color/footprint protection, restore brush and project round trip. Artifact work/color-browser-output.txt; runnable harness work/make-color-canvas-test.cjs + work/atelier-color-canvas.html. Added3 pure regression tests tests/atelier-color-tools.test.cjs. Existing full frontend378pass/2optional skips after state ordering fixture issue resolved; new3pass separately. Native build succeeded22.34s (work/atelier-color-native-build.txt).

Collar: bounded grey hollow-opening cleanup now also omits central rear-rim pixels occluded by actual neck when body is supplied. Visible side rim, front collar and shoulders retained; raw source remains complete. This handles render occlusion in front garment, not a new neck or body salvage. New test verifies only neck-covered rear rim disappears, side rim/source/body unchanged.9quality+11garment Python tests pass. Automatic preview refreshed exports/images/wear-cleanup-20261030/body-free-blue/collar-arms.jpg; visually inspected neck now sits within collar with no horizontal rear rim across neck. No image regeneration or saved user outfit replacement. Installed latest Python scripts after build, verified hashes.
## 2026-10-31 — Automatic sleeve length/cuff fitting and hollow collar cleanup

User authorized practical automatic fitting/cleanup on new body-free source; no regeneration requested/used. Current QA source exports/images/clothing-only-20261030/body-free-blue; independent automatic replay exports/images/wear-cleanup-20261030/body-free-blue. Raw image unchanged, strict source gate retained, zero body-part removal. Existing saved wardrobe/appdata untouched.

fit_cuff_proportions now measures actual sleeve END/cuff rows rather than the puff sleeve overlapping avatar wrist height. Fits full sleeve length to wrist (52/56px upward in this case), wrist ease scales0.624/0.619, smooth transitions toward unchanged roots. Moving source sleeve layer explicitly excludes static torso/skirt; whole sleeve sampled once in premultiplied colors with affine X across transparent gaps and smooth Y shortening. Rejected development attempts sampled skirt/duplicated sleeve fragments; final path prevents that source mixing. Static torso/skirt/footwear preserved, shoulders behind front hair not erased/repainted. Avoid redundant secondary coverage warp when anatomical fit already passes <=0.3% boundary tolerance and cuff misses0.

Collar cleanup handles bounded neutral grey hollow opening ABOVE lower neckline edge, requiring broad shallow connected grey component with adjacent white collar; retains actual back rim, collar artwork and protected pixels. Components continuing into garment are rejected. Grey opening removed, Mana's original neck now visible, not a regenerated neck. Existing darker insert cleanup retained.

Final automatic replay inspected full composite and collar-arms closeup. No fit warnings; both cuff misses0, hand coverage0, sleeve exposed13/4 boundary pixels within tolerance, shoulder boundary misses14/16. This is an improved automatic example for USER visual review, not universal acceptance or all-design guarantee. Tiny linework/antialias details may still require review; do not call every future design perfect.

53 focused Python tests pass:27 clothing/guide +11 garment +8 quality +7 worn-fit. Regressions cover sleeve end off hands, no skirt sampling/cutting, unchanged static artwork/body, grey opening with retained collar rim and negative continuing-grey-garment case. Synthetic wrist fixture corrected to put narrow wrist within sampled anatomical wrist range; assertions follow measured target end. Python-only change: install clothing_fit.py,garment_only.py,outfit_quality.py in src-tauri/target/debug/scripts and verify SHA256. No executable rebuild needed; prior body-free generation executable remains installed. No new GPU generation.
## 2026-10-30 — Clothing-only generation reference; strict untouched-source gate

User explicitly stopped neck/body cleanup work: improve GENERATION itself, not salvage sources containing anatomy. Implemented source-side change. image_job.clothing_position_guide no longer renders body RGB. It composites only assets/avatar/outfits/default/outfit.png on white; body provides canvas dimensions only. Same helper resolves asset relative to script/resources for source and deployed app. Unit regression proves changing every body pixel leaves reference identical, input unchanged, and hidden transparent magenta RGB does not leak.

GeneratedOutfits UI no longer prepares/sends the avatar composite reference. Production prompt requests redesign of an unworn clothing game layer, not removal of a person/invisible mannequin. Runtime replaces any incoming reference with clothing-only JPEG, clears character-sheet reference, records outfitReferenceKind=clothing-layer-only and outfitSourcePolicy=clothing-only-strict in generation.json. Body remains available only for later fitting.

Strict source gate runs local parsing BEFORE fitting. Skin-color pixels confirmed as face/neck/arms/legs across entire canvas >16 reject source unchanged; no anatomy-removal attempt. At/below small classifier-noise tolerance, no legacy body-erasure fallback runs. source-validation.json records decision/count/source_modified=false. Recovery/refitting uses same source directory and reads generation metadata, retaining strict policy. Older legacy jobs retain their old behavior; no saved user asset edited.

Actual NEW raw proof: exports/images/clothing-only-20261030/body-free-blue, seed18212. Full unchanged pipeline generation completed exit0, pipeline unchanged True. Visually inspected image.jpg: complete blouse/skirt/socks/shoes with hollow openings, NO visible neck/hands/legs. source-validation accepted,8 classifier-noise pixels; report opening_body_pixels_removed=0. This proves this source was generated without visible anatomy, NOT repaired. Fitting still flags both cuffs oversized/over hands; composite is NOT a full fit pass. Do not conflate successful clothing-only generation with reliable automatic fitting or consistency across all seeds/designs.

Validation:27 clothing/guide +11 garment tests pass; strict regression rejects generated hand BEFORE fitter and preserves raw file, peach clothing accepted with empty removal mask. Frontend378pass/2optional skips. Logs work/body-free-*-tests.txt. Build successful25.89s, work/body-free-build.txt. Latest image_job.py and garment_only.py installed and source/deployed SHA256 verified. Previous neck cleanup diagnostic in work was experimental only and never wired; do not resume that salvage path for strict sources.
## 2026-10-30 — User rejected final-blue-confirmation: generated neck survived

WITHDRAW previous visual-ready assessment. User correctly identified extra generated neck at collar in final-blue-confirmation; raw image.png explicitly contains it. Cleanup only handled lower anatomy (>38/50%height); collar insert cleaner handled dark fills, not this flesh-colored neck. Coverage checks passed while anatomy defect persisted. Do not call that source successful, even with unchanged hashes or test passes.

Added pre-fit source rejection: central collar window26.5–33.5%height/40–60%width, skin-color candidate plus local Segformer neck/face class11 >40pixels. Such a source is retained, not fitted/accepted as wearable. No guessed shoulder erasure or painting. Tested actual failed raw source: rejected before fitting. Regression also verifies peach fabric labelled clothing4 is not rejected, source file unchanged, no fitted artifact produced for neck. This is a safeguard, NOT a solution to consistent anatomy-free generation. No new generation runs in this correction. Overall automatic generation/fitting is still NOT visually accepted. Do not resume expensive generations without a concrete better approach.
### Final confirmation and deployment

final-blue-confirmation seed18122 completed exit0 with pipeline unchanged True (pipeline-hashes.json covers production generator/fitter/quality/prompt). Inspected full composite.jpg and collar-arms.jpg: blouse follows torso and arm pose, cuffs around wrists, shoulders aligned, skirt continuous. No manual pixel edits or saved-wardrobe edits. Final report fit_warnings empty, shoulder missed22/30 boundary pixels within tolerance, inner sleeve/wrist misses0 both sides. User visual acceptance still pending; do not generalize one result to all designs. Prior ambiguous lavender is retained as a negative case and review-only.

Latest Python scripts copied into src-tauri/target/debug/scripts AFTER successful executable build; all four SHA256 pairs verified. Updated executable includes new production prompt. 47 focused Python tests and378 frontend tests pass (2 optional skips). No app close or user review-queue replacement performed. Future generation uses these changes.
## 2026-10-30 — Anatomical wear fit, not just opaque coverage (current)

User rejected final-clean-confirmation lavender dress as an overlay rather than worn clothing. That earlier result is NOT accepted proof of fitted quality. Current work addresses actual wrist ease, negative space, dropped shoulder seams and generation proportions. All changes apply to future generation; no saved user assets/appdata edited.

Production: generatedOutfits prompt now matches reference torso/relaxed arms, avoids sculpted bust shading/generic adult mannequin, specifies narrow wrist cuffs and continuous white channels below armpits. clear_underarm_background removes only tall/narrow near-white components tracking the measured body gap, leaving cuffs/collars/shoulders intact. fit_cuff_proportions uses a monotonic anatomical mesh to bound cuff excess ease and center cuffs around wrists. It refuses joins where sleeve and skirt merge for a sustained interval: earlier local-field/forced interpolation trials visibly tore or stretched fabric and were rejected. Reports review_required rather than silently forcing a repair. fit_shoulder_drape raises dropped seams with a smooth vertical coordinate warp, keeping collar center/lower garment pinned and moving intact cloth behind front hair. No painting/shoulder erasure. broader_fit_checks now measures cuff width/wrist ratio; excess>1.85 (except explicit wide-cuff designs) is not a pass merely because skin is covered.

Fresh source tests under exports/images/worn-fit-20261030: fresh-lavender seed18102 retained as ambiguous-join review case; fresh-blue-blouse seed18112 automatically fitted and inspected, not hand painted. Final first-blue report after shoulder drape: no fit warnings; shoulder maximum raise10.30px, cuffs width/wrist ratios1.31/1.0 with zero inner sleeve/wrist misses. Composite and collar-arms previews show shoulders covered, narrow cuffs, shaped waist. Source generation may still produce unwanted body parts; confirmed opening parsing remains active. These are fresh agent-owned samples, not changes to old user wardrobe designs.

Validation: 26 clothing +8 garment +7 quality +6 new worn-fit Python tests =47 pass. Frontend378pass/2optional skips, work/worn-frontend-tests.txt. Build succeeded in46.71s, work/worn-fit-build.txt. Final unchanged-code generation: final-blue-confirmation seed18122, inspect before reporting success. Initial test generations have pipeline-hash changes during development; do not call them frozen-code proof. Existing fit_version9 retained for compatibility; reports include proportions, underarm negative space, shoulder_drape and cuff ratio diagnostics.
## 2026-10-30 — Fresh generation validation; replace rough sleeve/collar cleanup

User rejected old mint-dress replays and requested a genuinely fresh automatic production result. Six new local Qwen generations were tested under exports/images/fresh-production-20261030. Final proof: final-clean-confirmation (seed18062), generated by scripts/image_job.py with production prompt and cleanup, no manual pixel edits. Session ended exit0, pipeline unchanged True against pipeline-hashes.json. Visually inspected composite.jpg and collar-arms.jpg: continuous sleeve/cuff/skirt outlines, shoulders intact, fitted shoes. Do not call universal automatic perfection: earlier apricot source remains a footwear review failure; final-lavender revealed visual skirt notches despite passing coverage and was rejected. Preserve these negative samples.

Production changes: headless clothing_position_guide with blank upper29% and explicit prompt positions; premultiplied affine/remap avoids dark fringes; conservative white-matte edge unmix; remove fixed neck polygon (respect generated opening); preserve back collar rim and shoulder cloth behind front hair; small confirmed collar-fill islands removed with removed-side alpha feather. Sleeve correction uses one continuous coordinate field, rigid cuff translation, source AND destination central-garment locks; skip already-covered sleeves entirely to avoid needless deformation. Confirmed narrow bare-leg contours can be removed, footwear fit searches bounded horizontal offsets. Latest final report: no fit warnings, sleeve exposed23/11pixels at edge tolerance, shoulder0, feet0 after fit. Review_required remains true. No guarantee of literal zero skin on every generated design.

Validation: 26 clothing +8 garment +7 quality Python tests =41 pass. Frontend378pass/2optional skips (work/fresh-final-frontend-tests.txt). Executable built successfully (work/fresh-final-build.txt). Latest four Python scripts image_job.py, garment_only.py, clothing_fit.py, outfit_quality.py installed in src-tauri/target/debug/scripts; SHA256 verified against source after final test. No existing saved user outfit or appdata replacement. Clothing/left footwear/right footwear editor grouping preserved. Future generation uses installed changes, not just a repaired saved sample.
## 2026-10-30 — Smooth sleeve mapping and rigid cuffs; softened collar interior

User rejected rough edits and poorly fitted sleeve ends. Replaced separate per-row raster resampling with ONE premultiplied two-dimensional coordinate remap, smoothed along arm (not blur of artwork). Edge-band shaft adjustment remains bounded; cuff translates as one rigid unit (scale1), aligns its center to measured wrist and end to bounded wrist allowance. Smooth coordinate transition joins cuff to shaft. Cuff flowers, folds and slanted end are not row-stretched/tapered. Diagnostics include cuff_transforms (scale1) and resampling=single-smooth-map. Existing shoulder/footwear zones remain outside sleeve edits.

Collar interior removal now has subpixel alpha on removed-side edge only, surrounding decorated fabric/back rim remain unchanged. Does not claim to redraw inherently rough generated linework. New source-image/cached replay artifacts exports/images/smooth-fit-20261030; minted collar-arms-preview.jpg inspected, whole-body previews for4samples. Mint sleeve target miss2/3pixels per side, cuff miss0, hand coverage0. Collar opening still triggers conservative shoulder diagnostics; review required. Original user saved items untouched, no new generation. Existing raw collar illustrated outlines may still need human refinement; do not claim perfect result solely because coverage passes.

35 focused Python tests pass (23 clothing+6quality+6garment), logs work/smooth-*-tests.txt. Tests assert rigid cuff scale, source/shoulder/beyond-cuff preservation, first-row arm coverage, subpixel collar alpha, preserved upper/back rim/lower collar/negative dark garment. Installed both scripts in src-tauri/target/debug/scripts and verified hashes. No executable/UI change or app closure required. Future generation / Retry fitting uses new path.

## 2026-10-30 — Preserve back collar rim; remove inner-arm fade-in gap

User clarified dark section behind neck belongs to back collar and must stay; mint long sleeves still expose inner-arm skin. Removed previous upper-rim cleanup loop: clean_collar_insert now removes ONLY interior connected shaded fill, retaining upper/back rim and real lower collar boundary. Explicit regression asserts upper dark rim remains untouched, alongside protected cloth/lower outline/negative dark garment checks.

Sleeve adjustment no longer fades correction in at the first distinct body-arm row (that fade caused a visible triangular skin gap). Full coverage starts at that row, bounded below40%canvas with cuff taper only below wrist. Instead of scaling an entire sleeve row, piecewise resampling extends narrow edge bands while anchoring interior folds/embroidery. Existing footwear and shoulder regions are untouched by sleeve function. Existing source ambiguities/large correction limits remain. Synthetic test checks first-row coverage, shoulder and beyond-cuff unchanged.

Four cached production replays in exports/images/collar-arm-20261030; no image regeneration or saved user PNG changes. Mint checked sleeve misses now5pixels/side out of6683/6553 targetpixels, cuff misses0; not literal universal zero-pixel fit. Collar opening changes trigger conservative shoulder diagnostics in mint; retain review warnings, do not claim every geometry passes. Preview mint-dress/collar-arms-preview.jpg inspected: upper inner-arm triangle covered, back rim retained, collar fill removed.35 focused Python tests pass (23clothing+6quality+6garment), logs work/collar-arm-*-tests.txt. Installed updated clothing_fit.py/outfit_quality.py into debug/scripts, hashes verified. Python-only; no executable rebuild required. Future generation and Retry fitting use corrected path; existing manually saved PNG stays unchanged.

## 2026-10-30 — Dark fill inside round collar cleanup

User clarified the dark green insert inside the mint-dress collar in the assistant preview must be erased. Added production outfit_quality.clean_collar_insert and wired garment_only final cleanup. It requires opening adjacency, a bounded broad/shallow similar-color component below the measured neck opening, moderate dark value and brighter fabric below. Removes fill and narrow upper dark outline overhang; retains lower collar outline, decorated collar, protected hair-covered pixels. No global dark-color deletion; navy bib continuing below opening is preserved. Model-generated arbitrary collar shapes still require review.

Cached production replays: mint removes1557pixels in collar only; purple also removes a similar shaded collar insert; rose/sailor unchanged byte-for-byte versus prior outputs. No regeneration or saved-item replacement. Artifacts exports/images/collar-cleanup-20261030/mint-dress/composite.jpg and exports/images/collar-cleanup-20261030/collar-preview.jpg, all4 reports. Two new quality tests cover insert/upper-outline removal, lower fabric/outline/protected/source preservation, dark garment negative case.6 quality+6 garment tests pass. Python-only change: installed both updated scripts into src-tauri/target/debug/scripts, verified hashes match; no executable rebuild/closure required. Next generation/retry fitting uses update; existing saved PNG untouched.

## 2026-10-29 — Arm/cuff fit, three editable outfit groups, hair matte edges

User accepted sock/shoe fitting but requested stronger arm fitting, clothes/footwear separation and smoother hair outlines. Updated production paths, not saved user items. No new GPU generation needed: reused four independent cached raw generations, including the two fresh designs from earlier today.

Sleeves: fit_sleeve_widths previously faded its width correction to zero AT the wrist. Now holds measured wrist coverage through cuff and eases back below wrist to the existing cuff end, capped at2.5%canvasheight below wrist. Uses wrist-arm width rather than widening against the hand. Starts below40%height; shoulder/neck untouched; existing shoe fitting unchanged. Still no painting/restoration of shoulder fabric hidden behind front hair. On recent mint and rose samples all shoulder/sleeve/cuff checks now pass; mint retains26 torso-edge pixels warning. Rose has no fit warnings. Earlier cropped purple still has intentional/misaligned torso warning. Compare matched earlier-final mint/rose: upper40%canvas and lower30%canvas are BYTE IDENTICAL; feet unchanged. Sailor/purple baselines preceded previous fringe correction, so their full-output comparison differs for that reason; do not attribute these differences to sleeve fitting.

Editable separation: preparedOutfitPieces no longer collapses >128 components into one full-canvas layer. Merges fragments into Main clothing, Left footwear, Right footwear; sock rims/buckles stay with each foot, high socks identified from70%height rather than75%. Clothing can exclude footwear rectangles if grouped bounding boxes overlap. Safety cap4096 components rejects excessive marks rather than silently flattening. Four real outputs produce exactly3groups; raster coverage confirms EVERY visible source pixel belongs to EXACTLY ONE layer, no duplicate/lost pixels. This is independent EDITOR groups, not a new separately equip-able footwear wardrobe category, and not separate image-generation jobs. Connected trousers/shoes without a separable gap can remain one garment.

Hair: cleanHairPanel refines light fringe pixels adjacent to transparency using local dark outline color and white-matte unmixing. Partial alpha removes the bright jagged halo; dark cores, interior strands/highlights unchanged. No global blur or redraw, no stretching. Six accepted cached hair fits still pass, known crown/face-frame still rejected. Matte refinement cannot turn inherently pixel-art linework into a new hand-drawn style.

Artifacts: exports/images/arm-hair-refinement-20261029/{hair-edge-before.jpg,hair-edge-after.jpg,contact.jpg,verification.json,editable-layers.json,layer-coverage.json}, individual {mint-dress,rose-cardigan,sailor,purple}/composite.jpg and reports. Four portable project backups exports/atelier-projects/separate-footwear-{name}-20261029.mana-project.json. Originals/wardrobe/reviews untouched; examples remain files for optional import.

Validation:377 frontend tests pass,2 optional skipped;23 clothing+6 garment+4 quality Python tests pass. New tests: edge partial alpha/interior protection, >128fragment split, high-sock naming; adjusted bounded cuff test asserts unchanged beyond cuff. Logs work/arm-hair-full-tests.txt,arm-clothing-tests.txt,arm-garment-tests.txt,arm-quality-tests.txt. Installed successfully on 2026-10-30 after user confirmed Mana closed. Debug desktop rebuild passed (work/arm-hair-build-installed.txt), replacing src-tauri/target/debug/mana.exe. Packaged clothing_fit SHA256 matches source. Prior 377 frontend +33 fitting tests passed; no further code changes during installation. No live UI interaction this run. User next test: fresh clothing or retry fitting without regeneration; inspect wrists then open Atelier and move clothing separately from either foot. New hair cutouts should have smoother outer outlines; old saved hair not silently overwritten.

## 2026-10-29 — Enclosed hair gaps and outfit fit version 8

User reported fresh hair white curl interiors and authorized local retries while Mana closed. Updated FUTURE production generation/fit paths, without replacing saved wardrobe/review records.

Hair: cleanHairPanel removes enclosed back-hair matte components only when strongly neutral (>60% pixels minRGB>250/chroma<4), at least24pixels, in lower outer silhouette (below42%height, outside middle50%width). Crown/central highlights and tinted pale strands remain. Front face-ring rejection unchanged. Actual new job image-1793225204343364800 replayed successfully; green-background preview confirms curl holes transparent, highlights intact. Six accepted cached samples (including three previously fresh seeds) retain fit checks; crown/long-face-frame samples still rejected. Geometry unchanged, uniform landmark fitting retained. Artifacts exports/images/generation-validation-20261029/{hair-gaps-check.jpg,contact.jpg,user-new-preview.jpg,results.json}. This is conservative gap cleanup, not guaranteed arbitrary white-hair segmentation.

Outfit: clothing_fit now selects complete separate footwear components before lower-body cropping, so long hems crossing78%height no longer prevent real shoe/sock fitting. Keeps upper garment untouched. Added bounded distinct long-sleeve width resampling below40%canvas through measured wrist, eased at joins/cuffs; does not alter shoulder/neck/hand regions or paint fabric. Ambiguous rows / corrections >1.6x remain unchanged. Recognizes long-sleeved/short-sleeved wording. garment_only v8 carries low-alpha antialiased fringes with the transformed main garment, eliminating ghost outlines at old positions. Existing skin-opening cleanup retained; shoulders under front hair never erased/repainted.

Validation: cached sailor and purple replay: zero checked sock/foot exposed pixels on both sides (purple previously warned footwear; now only cropped-torso warning). Two FRESH Qwen generations: mint-dress seed529, rose-cardigan seed923. Both processed through production pipeline, then cached cleanup/fit replays as sleeve/fringe corrections iterated. No extra regeneration for each fitting edit. Both feet checks zero exposed; mint sleeve coverage improved, remaining cuff warnings and26 torso edge pixels; cardigan torso0, remaining cuff warnings. BOTH stay review-required; NOT claiming no manual edits/all designs perfect. Segmentation removed6512/8607 confirmed body-opening pixels; raw model can still generate skin, cleanup matters. Large/ambiguous sleeve corrections remain review work. Previews inspected at exports/images/generation-validation-20261029/{mint-dress,rose-cardigan}/composite.jpg. Existing user originals untouched; no automatic save/equip invoked.

Validation logs:374 frontend pass,2optional skipped;23 clothing Python,6 garment,4 quality tests pass. Added enclosed-gap/highlight protection and footwear long-hem/high-sock, sleeve improvement/no-shoulder/hand/input-mutation tests. Debug desktop rebuilt, packaged script hashes checked. No live UI screenshot check this run. User test: restart Mana, generate fresh hair and outfit; inspect curl transparency on colored background, collar/cuff/sock edges in review. Old saved items are not silently repaired. Remaining cuff/manual review limits must be communicated.

## 2026-10-28 - Hair landmark guides and measured fitting: three fresh seeds checked

User approved starting with hair guides/landmark fitting and explicitly authorized repeated local testing while away; Mana closed. This iteration improves HAIR consistency, not a claim that the entire outfit pipeline is now universally consistent. No outfit fitting/cleanup behavior or saved user items changed in this iteration.

Production src/core/generatedHair.ts now exports hairLandmarks and fitHairToLandmarks. Derives head center/width/top from actual body alpha in upper29%canvas, neutral eye and mouth bounds from actual feature PNGs (fallback estimates if absent). Builds a bounded search of UNIFORM front scales and small whole-layer vertical translations, scores verified upper-scalp coverage, colored-iris overlap and median central-fringe tip distance from eye-line target. Long side locks are allowed room near cheek/neck instead of forcing total front height into a short fringe cap. Front/back remain independently editable and share the fitted top. Back width uses measured head width and bounded length. No local stretching/painting/warping. Reports scalpUncovered, eyesCovered (colored iris, not whole eye/eyelash), fringeTip/target, translation, warnings and fitVersion=head-eye-landmarks-v3. Missing iris landmarks warns. Existing hairPiece remains LEGACY compatibility helper, production component uses measured fitter.

Production GeneratedHair now prepares style reference geometry from original hair alpha bounds and measured eye/head crop rather than hard-coded source ratios; preserves source aspect. Prompt requests smooth antialiased curves/no pixel art; still bounded two-piece silver-wave generation, not arbitrary creative hairstyle invention. Final source atlas, piece transforms and fit report stored in project generation metadata. Wearable Review records now serde-default fitWarnings extracted from generation fit report; warnings persist/reopen and display in review card. Hair still always pending human review, never autoequipped/approved. Manual edits can replace stale initial fit metadata.

Validation corpus:2 existing accepted real generations (prior accepted trial + eightbit sample),2 deliberately invalid actual images (spikes + excessively long face frame),3 FRESH generations seeds42,1729,6841 with revised reference/prompt under exports/images/hair-landmarks-20261028. All three fresh clean/fitted successfully with no manual geometric edits. Invalid two rejected. Initial fit scoring passed scalp/eyes but produced too-high fringes in two seeds; visual contact sheet exposed this and central-fringe-depth scoring was added. Final fresh measurements: scalp uncovered0% all; iris overlap1.4%,3.5%,2.4%; fringe tip208.4,228.2,232.0 vs target227.7 bodypixels. Two cached accepted fits: scalp0%, iris12.2%/10.7%. These are bounded heuristic checks, NOT proof every hairstyle/art style fits, and no promise of zero edits for unseen shapes. Full body/head previews visually inspected via work/preview-hair-landmarks.py renderer using production piece transforms; not live Mana GUI end-to-end review approval. Python reference construction mirrors Canvas crop/layout but JPEG bytes can differ by renderer. Native browser screenshots not used this run.

Artifacts: exports/images/hair-landmarks-20261028/contact.jpg, each seed-preview.jpg, reference.jpg, inputs/results.json and raw/cleaned samples. THREE standalone importable backups under exports/atelier-projects/hair-landmarks-{42,1729,6841}-20261028.mana-project.json include actual cleaned source, measured parts/history/report. Existing review/wardrobe files were NOT replaced. Fresh model processes finished; no extra background image generation/retry loop left running.

Checks:373 frontend tests pass,2 optional skipped (work/hair-landmark-suite.txt). Added two measured landmark/resolution/no-mutation/uniform-scale/invalid-fit-warning tests. Caught/fixed an accidental legacy helper reference during refactor; full suite passes after fix.3 wearable native tests pass incl persistent fit warning (work/hair-landmark-native.txt). Debug desktop executable successfully rebuilt work/hair-landmark-package.txt; git diff --check clean. Docs/checklist updated. User next acceptance: create fresh hair in Mana or import one saved seed project, inspect fringe/scalp/eyes/back depth, minimal/no manual edits. Outfit broader-consistency work remains separate; do not report it fixed by this hair test.

## 2026-10-28 - Outfit skin openings and malformed hairstyle production corrections

User explicitly reported body/skin generated in recovered outfit and unresolved crown-like/overlong hair. Prior fix only enabled review; it did not correct generated content. Inspected actual raw outfit image-1793138916489904300 and raw hair image-1793139169395900700 plus hair reference.

Outfits: strengthened production prompt to demand white holes at waist/cuffs/sock rims, but ONE fresh same-seed test still generated skin. Do NOT claim prompt guarantees clothing-only. Production garment_only cleanup now handles color-connected thin bands below38%height when locally confirmed by body labels, or central waist bands between strong upper-clothes-above/lower-garment-below parsing evidence. Also grows confirmed small lower-limb skin components to remove edge remnants. Peach components without body/waist context remain; shoulder areas are excluded by position. Thin waist removal can disconnect blouse/skirt, so fitter now groups substantial upper garment components for common placement instead of fitting only largest skirt. No shoulder repaint/erasure introduced. Existing manual-fit warnings retained; cropped-top torso coverage and shoe misses can still warn. Cached original source hashes unchanged. Fresh outfit at exports/images/outfit-content-check-20261028 generated once with revised prompt, then cleanup replayed without regeneration as the conservative waist/context rule was corrected. Final report opening_body_pixels_removed5902, torso/foot coverage warnings remain. Visually inspected raw and final clothing PNG: generated waist/sock skin bands removed; still not a universal perfect fit/edge result.

Hair: removed ambiguous crown language from HAIR_PROMPT, explicitly smooth rounded top/no crowns/tiaras/headbands/spikes. Added top silhouette multiband and median-profile protrusion checks; actual old spiky source now rejected (work/rejected-hair-actual-check.txt), not silently admitted. Initial simple scan missed the real source and was corrected based on actual replay. Front fitting now uniformly uses min(width-fit,height-cap at22.5%bodyheight); centers actual fitted width and aligns top, no stretching. Prevents a long generated front piece expanding downward solely to reach fixed width. Existing valid compact front can retain prior size.

User stopped models explicitly for GPU validation. ONE fresh hair generation at exports/images/hair-content-check-20261028, same saved seed/reference with revised prompt; new output has smooth top, no crown spikes; production cleanup/fitter replay passes. Fit rendered in preview.jpg and inspected: eyes visible, side pieces beside face. Linework remains visibly rough/pixelated; art-style consistency NOT fixed. Old review pictures are durable records and were NOT overwritten. To avoid another generation, exported actual test source/pieces/history to exports/atelier-projects/hair-fit-check-20261028.mana-project.json (importable standalone hair project); nothing auto-installed/equipped/approved.

Validation:371 frontend tests pass2 optional skipped (work/content-generation-suite.txt);7 targeted hair tests pass after final silhouette guard (work/hair-content-tests.txt);6 garment tests pass incl waist removal preserving peach fabric without skin evidence and shoulder pixels (work/outfit-content-tests.txt). Fresh/cached artifacts above are pipeline test outputs, not live UI save-review acceptance. Debug desktop build work/content-generation-package.txt succeeded. No native Rust changes in this correction; existing user review/store/wardrobe untouched. User can Retry fitting original recovered outfit if it has no manual project; edited review retry remains protected. New hair can be tested by importing provided project; old malformed review can be dismissed explicitly by user.

## 2026-10-28 - User acceptance screenshots: fit-review blocker corrected

User could only test part of checklist. Screenshots show new outfit fit aborting on socks/shoes coverage; recovery repeats ValueError and exposes traceback. Hair/accessory review cards and editable hair layers reached UI, but hairstyle has visible crown/fringe quality issues; user did not approve all visual quality. Do not mark untested checklist passed or retune hair without request.

Root cause: scripts/garment_only.py treated incomplete foot/torso coverage as fatal even though those messages explicitly said fitting review. Changed bounded fitter to retain draft PNG and append fit_warnings for incomplete foot/torso coverage, automatic_save_allowed=false and fit_check_passed=false. Opening cleanup still must not damage already-covered torso pixels: invariant now compares verified-covered pixels, so preexisting fit misses can reach manual review. Actual invalid inputs/person generation/no garment/ambiguous references still reject. Shoulders and hair-hidden garment handling unchanged. Native submit/recovery already read warnings and route warning designs to pending even in immediate mode. Recovery UI clears obsolete failed-stage display when starting a new recovery.

Validation:5 garment tests pass (work/fit-review-warning-tests.txt), including new incomplete-shoe warning/no-auto-save test. Replayed actual failing user job image-1793138916489904300 from COPY at exports/images/fit-review-replay-20261028: PNG produced; warnings socks/shoes, left cuff, right cuff; automatic save false. Original source/request/body/hair SHA256 verified unchanged. No new generation or native review/appdata changes. Replay is NOT proof fit is corrected; it restores access to manual review. User can Resume fitting without regeneration after updated executable. Debug desktop build work/fit-review-warning-package.txt. No live UI recovery button execution; user acceptance remains pending.

## 2026-10-27 - Spacious comparisons, precision layers, independent reviews and portable projects

User authorized all five suggested improvements and explicitly required readable comparisons. Implemented in production; no new images generated or existing user wardrobe/review records changed during development.

1. OutfitInspector defaults to two selectable stages, nearly full-window inset8px. Independent large scroll panes, shared zoom/crop, optional proportional linked scrolling, Fit width and View alone / return. Controls collapse into details to leave image space. Under1100px panels stack with >=520px/75vh rows instead of shrinking side by side. Single-stage mode available. Existing preview hair toggle/checkerboard retained. Missing old cached stages report unavailable.
2. Layer locked flag validated/read through project and undo/redo, displayed on layer buttons. Central user transform/region setters plus pointer/brush/split/delete guards prevent fit/cleanup changes to locked selection; programmatic selection/history restoration bypasses lock as necessary. Locked layer cannot initiate drag reordering. Selection/visibility/name remain usable. Lock/unlock is itself undoable. Solo selected and alignment guides are VIEW ONLY: rendered preview uses selected composite and quarter/center guide lines, while save/PNG/project still uses original full visible-layer composition. Hidden layer visibility remains separate.
3.1/5/10 body-pixel nudges, Shift-arrows10x chosen step; horizontal centering translates bounds without resizing. Existing scale/stretch/rotation unchanged. Guides are fixed canvas center/quarters, not detected anatomy landmarks.
4. Duplicate review on pending OUTFIT cards copies PNG, optional editable project/history, initial-fit snapshot, warnings/notes/label into new pending ID/name copy. Stores original source-job ID for raw preview/refitting provenance; independent revisions/approval/edit/dismissal. Does not create a new generated image. Existing original untouched. Hair/accessory review duplication not added.
5. Export editable project in editor Layers and Save steps writes new uniquely named .mana-project.json to exports/atelier-projects via native command; shown path. Backup includes embedded source PNG, category/accessory depth, complete pieces/regions/transforms/locks and bounded undo/redo. Source<24MB, project<=48MB. Atelier Import validates schema/version/dimensions/history and decoded PNG dimensions before replacing working view. Imports standalone new working copy, deliberately no original review write target. Older selection JSON import remains separate and cannot restore a source image it never contained.

Validation:369 frontend tests passed,2 optional skipped (work/atelier-next-suite.txt), including real editor locked nudge/brush guard test (work/atelier-lock-ui-test.txt), portable source/layer/lock/history roundtrip and rejection tests, nudge no-stretch/bounds, old resize/undo/source-add regressions.10 generated-outfit tests and8 outfit-prototype tests pass (work/atelier-next-native-targeted.txt,atelier-next-export-tests.txt), including copy independence/project preservation and native standalone backup export validation. Wider lib test run:93 passed/4 failed in unrelated Windows tests: two junction permissions (Access denied), generator-child termination assertion, Windows speech synthesizer COM null. Do not claim full native suite clean or those unrelated failures fixed. Desktop debug build passed work/atelier-next-package.txt. No live Mana UI acceptance/new generation. Screenshot preview attempts did NOT yield a verified screenshot: Vite watchers hit locked workspace temp/cache files and browser localhost preview was unavailable; roomy layout remains user acceptance check. Temporary preview harness under work/comparison-layout-preview.* uses synthetic shapes only, not proof of generated art quality. No active preview server retained.

Updated docs/WARDROBE_TEST_CHECKLIST.md with comparison window resizing, lock/solo/guides/nudges, duplicate independence and portable export/import acceptance checks.

## 2026-10-27 - Review notes, hair inspection toggle, draft library, batch review and progress

User authorized all five suggested review improvements and requested a later testing list. Implemented without generating images or changing existing user library/appdata during development.

- Pending outfit records now retain reviewNotes (max2000chars) and needsEdits with serde defaults for older records. Save notes is explicit; Needs edits filter and note search added. Annotation serializes with queue, rejects nonpending/invalid inputs, does not increment brush/project revision or alter PNG. Saved wardrobe metadata unchanged.
- Inspector Show front hair toggle excludes front/ahoge hairstyle layers from the on-Mana preview only, preserves back hair/body/clothing; no extraction/erase/repair pixels changed.
- Draft library in Atelier lists all IndexedDB drafts, searchable by name/filterable by outfit/hair/accessory; resume/discard/refresh. General projects now use distinct session keys and resumed projects keep their key; linked reviews retain per-review key/revision. Source, layers/history/depth retained. Latest banner still exists. Wait for Draft saved before changing projects; pagehide/unmount flush is best effort, not crash-proof. Discarding an actively open draft does not stop autosave. Stale linked review writes remain rejected by native revision checks.
- Multi-select pending outfit cards, Select visible/Clear, batch save/dismiss with inline confirmation. Needs edits selections display reminder before batch approval. Sequential processing continues after individual failure, reports failures, retains only failed pending selections. Native approval stays idempotent and equipped look unchanged. No autoapproval based on label.
- Outfit creation now displays ordered loading/generate/fit/resize/check/cleanup/save steps and last known failed phase with actual error. Recoverable cached-image section remains separate and reruns fitting only. Progress comes from existing local job stages, not estimated percentages.

Validation:366 frontend tests pass,2 optional skipped (work/review-tools-suite.txt),9 generated-outfit native tests pass (work/review-tools-native.txt). Tests cover note persistence/no pixel or revision mutation, draft listing/recovery, batch partial failures/deduplication, nonmutating preview hair visibility and phase ordering; existing editor resize/undo tests pass. Updated Atelier component test mock to distinguish new DraftLibrary from editor. Debug desktop build succeeded work/review-tools-package.txt. No live UI/new generation/end-to-end close-reopen was performed; user acceptance pending. Full testing list: docs/WARDROBE_TEST_CHECKLIST.md, ordered existing reviews/drafts first then one fresh image and optional schedule/hair/accessory checks.

## 2026-10-27 - Review inspection, organization and local editor drafts

User approved all four review-experience improvements. Pending outfit cards now offer Inspect / compare: generated cached image, immutable initial-fit PNG for new review records, and current edited PNG; fixed whole/collar/shoulder/cuff/shoe views, checkerboard, zoom and on-Mana toggle. Generated stage is object-only, fitted/current can composite on current avatar with existing layer order. Initial-fit snapshots are retained at enqueue; older records missing that stage show unavailable, never substitute current edits as a fake before image. Uses cached files only; no image generation or fitting changes.

Pending outfit rename updates only pending design metadata; search by names/ideas and newest/oldest/name sorting organize queue. Rename refreshes list and editable project opens with current review name. Saved wardrobe records untouched.

Atelier autosaves source PNG, layers, brush regions, transformations, bounded undo/redo history, depth and review ID/revision to IndexedDB after1.2sec idle; attempts flush on editor unmount/pagehide. One general workspace draft per category plus per-review drafts. Atelier offers latest category draft with explicit Resume/Discard. Resume restores source/project and review revision; native stale revision protections still apply. Drafts are separate from approval or Wardrobe saves. IndexedDB quota/permission errors display a save-before-closing message. Abrupt process termination before storage completes cannot be guaranteed; no claim of crash-proof writes. Existing drafts are retained after explicit save for recovery. Full list of older drafts is not exposed, latest per category is offered.

Validation:363 frontend tests pass,2 optional skipped; new draft persistence/revision/history/discard test, existing preview-opacity/resize-undo tests retained.8 generated-outfit native tests pass; verifies initial-fit remains original after edits. Debug desktop build passed. No live UI/manual close-reopen test or new image generation performed. No existing wardrobe/appdata files edited during implementation. User will test UI later.

## 2026-10-27 - Five outfit improvements implemented; user reauthorized all

User explicitly requested ALL five formerly deferred outfit items and said they will check on return. Implemented in production without modifying saved wardrobe/appdata or generating new images. The following supersedes earlier deferral of these five items; complex hair/accessory expansion remains separate.

1. scripts/outfit_quality.py adds bilateral shoulder coverage, inferred/explicit long-sleeve arm coverage, wrist/cuff reach and cuff-over-hand checks. Short/sleeveless descriptions skip inappropriate full-arm requirement. Checks report measured targets/misses and readable fit_warnings; ambiguous geometry also warns. Native generated outfit records expose fitWarnings. Immediate-save requests with warnings (or missing fit report) stay pending for review; explicit human approval remains available. These are bounded front-view geometry checks, NOT universal anatomy/style validation or automatic sleeve redesign. Existing torso/sock/foot checks retained.
2. Opening-edge refinement requires skin hue, close match to actual body RGB, transparency adjacency and tiny CENTRAL collar or sock-rim windows. Checked coverage and selected front-hair pixels protected; never globally removes peach fabric or edits shoulders. Existing neck cleanup retained. Cached real sailor replay removes112 sock-rim remnants,0 behind-front-hair/shoulder changes; no extra collar pixels on this sample. Synthetic tests verify collar removal, intact white trim, coverage/hair protection. Not a guarantee every collar/rim needs no manual work.
3. Outfit review saves now include source PNG, all pieces, transforms, brush/selection regions and bounded undo/redo snapshots in revision-bound edit-N.json. Reopening uses project rather than finished PNG; imported image additions remap ALL history to expanded atlas preserving old body positions and allow undo of added layer. Native validates bounds, rejects stale/saved writes, keeps revision projects and rolls PNG back if record update fails. Approval retains project.json alongside installed PNG; Wardrobe Edit in Atelier loads retained project for generated items as a NEW editable copy. Missing legacy projects fall back to PNG; cannot reconstruct brush history lost before this feature. Current undo history remains40states, source<24MB/project<48MB. Retry fitting refuses to discard a review with saved manual project; edit that draft in Atelier instead.
4. For review now lists up to20 latest unqueued clothing-only jobs with cached image.png/body/request, with Resume fitting without regeneration. Uses existing local fitter only and submits a separate pending review; no sampler/model regeneration. Recovery validates IDs/canonical paths/file sizes, serializes with image jobs and review queue, retains original source and recovery.log. Pending/saved/dismissed queue IDs excluded to prevent duplicate recovery. Existing Retry fitting uses same cached source and image-idle guard. Severe geometric failure can still fail fitting; UI reports error and retains cache. No image-generation retries or automatic repair loop.
5. Empty outfit descriptions now call Mana’s ACTIVE local chat model to invent name/description with personality, selected season and12 recent design records. JSON validated before GPU work. User description/name override maintained. No production preset fallback: App provides creative callback for manual/scheduled flows; stopped/invalid chat idea reports error before image generation. Legacy120-combination helper retained only for compatible callers/tests, not production App flow. Scheduled creation waits for ready chat model, drafts idea then pauses it for image generation. Weekly/twice-weekly frequency and save preference untouched; no scheduler enabled/claim made in tests. No extra chat message is added.

Validation: frontend362 passed,2 optional skipped (work/outfit-five-suite.txt);8 generated-outfit native tests pass incl editable project/reopen/approval/stale protection and recovery discovery/path rejection (work/outfit-five-native-tests.txt).4 quality tests,4 garment integration tests,1 recursive packaging test pass; new outfit_quality.py bundled and preflight-checked. Existing cached image replay at exports/images/outfit-five-cached-replay-20261027, new production fitter, no generation: shoulder/sleeve/cuff checks pass,112rim pixels removed, no changed pixels behind hair; original copied image/request/body/hair bytes verified unchanged. preview.jpg inspected. Debug desktop build succeeded work/outfit-five-package.txt. NO live UI, real creative LLM/new image generation or actual user's failed-job UI recovery was run. Tests use temp/native fixtures and cache copies. Do not claim varied design fit or full end-to-end runtime is proven. User checks on return.

Files: scripts/outfit_quality.py,garment_only.py; src/core/generatedOutfits.ts,outfitPrototype.ts; src/components/GeneratedOutfits.tsx,OutfitPrototype.tsx,Wardrobe.tsx; src/App.tsx; src-tauri/src/generated_outfits.rs,image_generation.rs,lib.rs; resource manifest; targeted tests.

## 2026-10-27 - Bangs/back generation connected to editable review

User accepted both1.2 trial with back translated to crown and approved wiring. Added GeneratedHair in Wardrobe For review: Create bangs and back hair, optional name. Uses actual default hair crop (fringe only) plus complete default back as visual reference, same object-only prompt/layout as accepted single trial, local Qwen1024x768/four steps, fresh seed. No whole face-frame silhouette request. White-background cleanup/primary component selection rejects skin-colored content, clipped/multiple/empty pieces, long front/closed face-like opening instead of erasing a jaw and pretending it passed. Does not remove enclosed highlights; an initial replay caught transparent-highlight regression and was corrected/tested. Enclosed white curl gaps may need manual cleanup. No general semantic hair segmentation or style guarantee.

Core generatedHair.ts fits each layer UNIFORMLY to normalized target widths406/843front and492/843back, common crown46/1264 bodyheight. No stretchX/Y/warp; source aspect retained, so new output may not match earlier manually nonuniform initial trial exactly. Crowns automatically aligned. Two pieces Bangs(front)/Back hair(back) refer to CLEANED source atlas via separate polygon selections/transforms, so each can move/resize/edit independently in Atelier. Existing wearable_reviews_save stores front/back PNGs, sourceDataUrl, full pieces+transforms; raw generation and provenance included. Source image cache preserved. Existing native approve/edit/revision semantics unchanged. Review only, no autoequip/immediate save/schedule. Existing outfit weekly schedule and cleanup untouched. Manual accessory/outfit/hair generation buttons mutually disabled during runs. imageSession handles pause/resume/stop/unmount.

Validation:5 focused tests pass for silver pixel preservation, highlights, skin/face-frame/multiple/clipped rejection, uniform fit/aspect/crown/independent depths. Replayed ACTUAL accepted cached JPEG with new production core via work/replay-hair-core.cjs; output in exports/images/bangs-back-runtime-replay-20261027 and inspected preview after highlight fix. Replay renders production transforms offline; not live UI/full native review integration test. No new image generated, wardrobe or appdata writes this implementation. Debug build work/generated-hair-package.txt succeeded. Full frontend suite358 passed,2 optional skipped (work/generated-hair-suite.txt). Real newly generated output and live edit-review-approve acceptance remain user checks. Do not claim universal fit or validated new seed.

## 2026-10-27 - Back crown aligned by translation only

User explicitly requested moving back down to match bangs, no stretch. Current candidate both-uniform-1p2/crown-aligned: back translated+36px to align top opaque crown rows with front; size1.2 unchanged, bangs unchanged. work/align_back_hair_crown.py asserts exact shifted pixel equality and identical front. Preview inspected: protruding back crown aligned, length/width retained. No generation/wardrobe writes. User acceptance pending. This is latest trial candidate; no production hair integration yet.

## 2026-10-27 - Back hair uniform1.2 comparison

User liked bangs1.2 and requested same for back. Both-uniform-1p2 folder retains accepted bangs byte-equivalent pixels, scales original back uniformly1.2 around its alpha-bounds center. work/scale_back_hair_1p2.py. Inspected preview: fuller/longer back, crown protrudes above front crown and needs vertical registration if requested. Do not silently adjust this comparison. No new generation/wardrobe changes. User acceptance pending.

## 2026-10-27 - User-requested uniform bangs scale1.2

Preview bangs-back-trial-20261027/bangs-uniform-1p2/head-preview.jpg: ORIGINAL unwarped fitted bangs scaled uniformly1.2 around latest center421,187 (406x281, x218,y46), back unchanged. work/scale_bangs_1p2.py; no generation/wardrobe writes. Current candidate awaiting acceptance. No center/side stretching used.

## 2026-10-27 - Crown gap covered by minimal translation correction

User requested raising original bangs only enough to hide scalp and minimizing usage. New original-bangs-crown-covered/head-preview.jpg uses original unwarped front translated+10px (raised15px from prior+25), pixel-equality check passed. Inspected preview: exposed crown strip covered. No generation, scaling, warping, back-hair or wardrobe changes. Current candidate is this folder; earlier stretched variants rejected. Await acceptance; do not make extra refinements unasked.

## 2026-10-27 - Original bangs small translation comparison

User rejected85px whole-layer shift as too far. New original-bangs-small-shift preview uses ORIGINAL unwarped front plus25px translation, not cumulative. work/translate_bangs_small_shift.py pixel-equality assertion passes. Inspected: fringe nearer original fit, small crown gap still visible; not fixed by stretching. No new generation or wardrobe changes. User fit acceptance pending; do not use earlier stretched previews.

## 2026-10-27 - Correction: translate original bangs, never stretch for requested movement

User identified prior successive fitting previews warped/stretched center fringe instead of moving whole original bangs. That was wrong for request. Mouth/eye-aligned and lower-fringe-temples warp trials are NOT accepted; do not use them as fit baseline. User explicitly requests original whole bangs translated downward, preserving proportions. work/translate_original_bangs.py uses original fitted hair_front.png from bangs-back-trial-20261027 (338x234 initial fit), translates complete canvas content down85px with zero new scale/warp. Pixel-equality assertion confirms translation exact and no top pixels; original back unchanged. New translated-original-bangs/head-preview.jpg. Rigid translation exposes scalp because generated front asset includes crown; this is a diagnostic preview, NOT a complete fitted hairstyle. Crown coverage must be handled separately, not by stretching fringe. No new generation or saved wardrobe change. Need communicate remaining crown gap honestly. Earlier local stretches should not be called simple movement again.

## 2026-10-27 - Mouth-length middle bangs comparison

User explicitly requested long middle bangs over eye line with tip just above mouth. Same source lower-fringe-temples, no generation; work/align_middle_bangs_mouth.py increases center-only displacement to78px (NOT cumulative with prior30px). Unchanged crown/temple pixel assertions pass; back unchanged. Inspected lower-fringe-temples/mouth-length-middle/head-preview.jpg: central tip just above mouth, eye-line crossed, side hair retained. Trial only; no saved wardrobe/production changes. User appearance acceptance pending.

## 2026-10-27 - Middle bangs lowered to eye line

User clarified middle bangs should align with eyes, rather than moving whole fringe/temple hair. Reused lower-fringe-temples front; work/align_middle_bangs_eyes.py displaces only central +/-67px aroundx421 by up to30px, smooth fromy135to250. Crown rows<=135 and temple columns<=354/>=488 retained byte-identical and verified. Back unchanged. Inspected eye-aligned-middle/head-preview.jpg: central tip now reaches eye/pupil line, side locks unchanged. No generation or wardrobe changes; trial only, production still unwired. User acceptance pending.

## 2026-10-27 - Lower bangs and extended existing temple strands trial

User liked bangs/back structure but requested lower bangs and hair in front of ears. Reused same generated front-cutout, no new generation. work/fit_lower_bangs_temples.py alpha-aware premultiplied resampling: crown fixed at252,60, smooth vertical mapping below65px local,22px lower center-tip and up to64px extension of existing outer temple strands. No painted new hair, no jaw mask or regeneration. Back hair byte-identical pixels; top125canvas rows explicitly retained byte-identical to previous front and verified. Preview lower-fringe-temples/head-preview.jpg inspected: lower fringe, short cheek/ear framing temple locks; outer fringe overlaps eye corners more than prior. This is selected fit/warp for this candidate, not generalized automatic fitting or a newly generated side-lock asset. Saved wardrobe unchanged. User visual approval pending. Current direction: bangs+back; no face-frame silhouette generation. Production hair generator still unwired.

## 2026-10-27 - User-directed bangs-only plus back hair trial

User still saw outline/fit issues and explicitly proposed generating only bangs and back hair. ONE new generation, seed2601027, same local Qwen/backend; reference now crops default front to crown/fringe ONLY plus whole default back. Saved exports/images/bangs-back-trial-20261027. Raw generated image inspected: compact fringe with short temple tips on LEFT, filled long back silhouette RIGHT; NO face/chin/jaw outline, face/body/skin or extra attachments. This simplifies structure rather than repairing face contour. Do not revive full front face-frame generation if user accepts this approach.

work/prepare_bangs_back_trial.py removes connected light background, enclosed purewhite curl gaps and detached components, gentle alpha edges. NO face-outline mask/erasure. Trial fits cropped bangs to338x234 at crown60/center421, back to410width proportional height at same crown center on843x1264. This is selected trial geometry, not generalized learned fitter; front and back sizing differs to fit scalp/forehead. Inspect head-preview.jpg/on-mana.jpg: visible forehead/eyes/ears, long hair behind body, no extra jaw contour. Both transparent layer files RGBA843x1264 alpha0..255 verified. Source image/request/reference and preparation-report retained. No saved hair/wardrobe changes, no production integration/build. User visual acceptance pending before wiring assisted generation/split/fit/review. Art style accepted by user previously; no further style experiments requested. Outfit cleanup and broader autonomous expansion deferred.

## 2026-10-27 - Hairstyle linework accepted; cached cleanup preview

User clarified reference-guided trial linework is fine; ONLY additional cleanup requested. Do not keep tuning art style or generate again. Used original lossless image.png from hairstyle-style-reference-trial-20261027, no model call. New separate cleaned/ folder preserves earlier outputs. work/cleanup_hair_style_trial.py retains same0.94scale/crown fit, removes enclosed near-pure-white curl gaps and unsupported thin/gray remnants in bounded central face region, keeps largest connected hair mass, gently antialiases alpha. Does not repaint hair RGB. Inspected final cleaned/head-preview.jpg: residual chin speck and scratch pixels below inner strands removed, hair style/lining retained; no broad perfection guarantee. Both aligned layers RGBA843x1264 alpha0..255 verified. Existing hair/wardrobe unchanged; no production integration/build. This remains a trial with fixed panel/layout and heuristic face-zone cleanup, not general automatic hairstyle extraction. Await user preview acceptance before broader workflow.

## 2026-10-27 - Existing-hair visual reference trial

User authorized one style-reference comparison after pointing out heavy linework/purple shading and remaining face outline. ONE additional Qwen generation at exports/images/hairstyle-style-reference-trial-20261027. Style reference made solely from actual default hair_front/back assets on white panels, no face/body. Same model, seed2601026,1024x768,four steps and modern-anime LoRA strength1 as preceding text-only trial; prompt now requests thin gray lines/low-contrast silver shading and different soft waves. generation.json verifies reference_used=true. Raw output is less purple and softer but STILL has heavier outline/blockier highlights than original; not complete art-style consistency. Raw front includes tiny disconnected chin stroke; same bounded preparation removes unsupported contour/specks. No extra generation.

Prepared two transparent layers and body composite with work/prepare_hair_style_trial.py. Shared trial scale corrected0.72->0.94 after first preview exposed scalp/covered eye edges; crown anchored60. This is manually selected trial fit, NOT a generalized automatic fitter. Inspected final head-preview.jpg; scalp covered, eyes visible, stronger linework remains. style-comparison.jpg shows original/text-only/reference side by side. Both aligned layers RGBA843x1264 alpha0..255 checked. No saved wardrobe/appdata changes, no production hair integration/build. User visual acceptance pending. Do not claim hairstyle generation is ready or universally style-matched. LoRA remains fixed1 in production Qwen backend; potential influence on style is an inference, not tested. No additional generation authorized implicitly.

## 2026-10-27 - Single hairstyle layer feasibility trial

User authorized trying one hairstyle before expanding. ONE local Qwen image generated (seed2601026,1024x768,four steps) at exports/images/hairstyle-layer-trial-20261026. Request two panels: front fringe/side locks and back silhouette. Raw image has hair only with no skin/body, but DOES contain a thin blank-face chin contour in front panel. Do not claim raw output was clean. No second generation.

Trial work/prepare_hair_trial.py separates left/right panels, removes edge-connected white plus large central enclosed white face opening while retaining enclosed highlights, removes unsupported thin dark face-outline ink in a bounded lower central front region using thick-hair opening/distance. Largest component retained. Initial global white removal damaged highlights and was corrected before final preview. Both layers positioned at SAME fixed trial scale0.72 and common crown height60 on843x1264 canvas; this is deliberately a trial placement, not generalized automatic registration. Composite order back hair/body/default outfit/neutral eyes/mouth/front hair. Inspected final head-preview.jpg: chin artifact removed, highlights retained, face unobscured except intended bangs; preview appears usable. Full on-mana.jpg, front/back-cutout.png and aligned hair_front.png/hair_back.png retained, preparation-report.json records bounds/removed pixel count/scale. Both outputs RGBA843x1264 with transparent and opaque pixels verified.

No wardrobe/appdata modifications, no app integration or new build. User visual approval pending. Automatic hairstyle remains unimplemented; next authorized step after acceptance would be assisted split/fit/review with adjustable front/back placement, NOT claiming this fixed-threshold trial works for all styles. Existing outfit and accessory schedules/defaults unchanged. All previous extraction limitations and deferred outfit cleanup remain.

## 2026-10-26 - Creative accessory descriptions and Mana-chosen ideas

User approved free description plus Let Mana choose. GeneratedAccessories defaults to Let Mana choose; existing bow/color controls retained under Quick choices. Describe an accessory accepts1-700 characters and uses them directly in the object-only prompt with a readable short review title. Let Mana choose invokes the ACTIVE local chat model once through App chooseAccessoryIdea, including character personality and current outfit/hair IDs as labels only. Requests one creatively invented connected colored hair accessory, not a fixed list. Validates bounded JSON name/description before any image job. If chat model stopped or output invalid, reports error with no image generation and no preset fallback. UI explains start chat model first; manual description/quick choices need no chat model. No chat message is added.

Cancellation/unmount aborts idea request; App owns abortRef/reflecting while drafting and releases before imageSession pauses chat for GPU image work. Original cleanup, head-scaled temple placement, top depth and review-only destination unchanged. Project provenance stores mode, idea description and prompt. Broader arbitrary accessory fitting/white lace/complex shadows remain unsupported; do not claim invented design quality verified. Outfit/hair deferred work and schedule untouched.

Validation:6 targeted accessory tests passed incl free prompt bounds, valid think/fenced JSON, invalid/oversized rejection and non-preset idea instruction. Desktop debug build succeeded work/accessory-idea-package.txt. Full frontend suite353 passed,2 optional skipped (work/accessory-idea-suite.txt). No real LLM/image generation or live UI check this turn.

## 2026-10-26 - Simple generated accessories connected to review

User reauthorized automatic accessories first; outfit cleanup and automatic hairstyle work remain deferred. Wardrobe For review now includes GeneratedAccessories: colored bow/star clip, five color choices and left/right picture placement. Uses existing local Qwen512x512 four-step image job with no person reference. Reuses pauseForImage/imageSession, cancellation/unmount stop, native job ownership; manual outfit/accessory controls mutually disabled while running. No scheduler or immediate save/equip. Existing outfit schedule unchanged.

New core generatedAccessories.ts cleans edge-connected neutral background/shadow (brightness>=175,chroma<28), retains largest connected object, removes detached specks, rejects blank/nonwhite-background/clipped and multiple substantial-object images. This is bounded pixel cleanup, NOT semantic segmentation or guaranteed removal of dark/attached shadows. Only colored outlined bows/clips supported. Initial temple position from upper28% body alpha bounds, width28% head width, original aspect retained, excessive height rejected. Not a learned fit to arbitrary hairstyles. Aligned canvas saved through existing wearable_reviews_save with editable single-piece project, source PNG, generation provenance and top depth. Review refreshes after submit; Edit in Atelier adjusts edge/placement/depth; native approval unchanged. No saved wardrobe/default mutations during implementation.

Four targeted tests pass for connected gray-shadow removal/enclosed white detail preservation, specks, clipped/multiple/empty/nonwhite rejection and aspect/side placement. Desktop debug build succeeded work/generated-accessory-package.txt. No real Qwen accessory generation or live UI quality validation yet; do NOT claim generated output is visually verified. Pending test is first bow/clip in app and preview/edit/review approval. Full frontend suite:351 passed,2 optional skipped (work/generated-accessory-suite.txt). Updated two obsolete Saved looks/Seasons UI-test selectors/mocks from the earlier grid changes; no app behavior changed for those tests.

## 2026-10-26 - Country Roads preferred-reference full remake

User preferred #2 in the short comparison (approved chat default-r2.wav instead of derived singing.wav), and authorized full remake. Runner work/remake_country_roads.py reuses existing Mega lead and instrumental PCM files from1792874633232; no new separation, pitch shift, voice-default change or original-cover overwrite. Same50 steps/guidance0.7/seed42/pitch smoothing and backing gain0.3. New independent output exports/singing/country-roads-chat-reference-20261026; result.json is published only after full conversion, duration/finite checks and remix complete. Discoverable with Music Studio Find saved covers. User approved reference resemblance only; full-song listening acceptance pending. See work/country-roads-chat-reference-full.log for actual completion status.

## 2026-10-26 - Country Roads short reference comparison ready

Authorized same-guide singing vs chat-reference comparison completed locally at exports/singing/country-roads-reference-comparison-20261026. Both use the cached separated guide at36-48s, Seed-VC50 steps, guidance0.7, seed42, smoothing, no pitch shift and no accompaniment; only conditioning reference differs (singing.wav vs approved default-r2.wav). Both11.993s, finite, RMS matched0.10 with peak cap0.95. comparison.json records provenance/levels. Listening approval pending; no voice-quality claim. Original cover/library/settings unchanged; no full-song rerender. Restricted execution stalled at audio loading and was interrupted; authorized unrestricted local run completed. Reproducible runner work/compare_country_roads.py.

## 2026-10-26 - Country Roads voice identity inspection

User reports cover does not sound like Mana. Located two completed full-song jobs 1792874082801 and 1792874633232, both184.83s, using configured mana-v2/singing.wav, Mega lead separation, Seed-VC50 steps/guidance0.7, seed42, pitch smoothing and original key. Stable singing reference provenance is an approved eight-second PREVIOUSLY CONVERTED recording (2026-10-13), not a dedicated trained singing model or direct chat reference. Latest stored pitch report: reference median390.82Hz, guide306.78Hz, output305.25Hz; auto F0 adjustment disabled. This proves guide pitch retention, not speaker identity or a causal diagnosis. No audio listening tool available; do not claim listened or identity solved. No rerender, default change or original audio modification. Evidence work/country-roads-diagnosis.json. Next useful check is a short same-guide comparison of singing versus chat reference, with listening approval before any full rerender; not yet performed.

## 2026-10-26 - Daily and seasonal inventory categories

User clarified Daily looks was intended, and requested keeping Saved looks changes. Daily looks now has separate Morning and Night category buttons, each showing its own preview grid and visual saved-look picker. Existing pool limits, duplicate checks and scheduling remain unchanged. Seasons has separate Spring, Summer, Autumn and Winter category buttons; each shows its existing assigned look with visual assignment picker. Seasonal storage remains one assignment per season, not a new random pool. Saved looks changes retained. Deferred wardrobe backlog remains deferred; no generation or asset changes. Frontend compile passed; desktop build log: work/daily-season-categories-build.txt. No live UI verification.

## 2026-10-26 - Saved looks and Seasons inventory grids; remaining work deferred

User requested visual inventory grids for Saved looks and Seasons and explicitly deferred remaining outfit improvements plus autonomous hair/accessory creation. See docs/DEFERRED_WARDROBE.md for the authoritative deferred list; do not resume those experiments unless requested. Existing manual Atelier/review support is not autonomous hair/accessory creation. Weekly outfit schedule unchanged.

Saved looks now show combined preview cards with current-look badges, search, apply, Rename and Delete. Seasons now show four assignment preview cards, current-season badge, manual apply, Use current look/Clear controls, and a searchable visual saved-look picker. Calendar and generation-season preferences are retained below in collapsible settings. Existing missing-item fallback retained. No generation or wardrobe asset changes.

Validation: desktop debug build succeeded (work/look-inventory-grid-build.txt). No live UI verification; prior full suite was 347 passed and 2 optional skipped, not rerun for this UI-only change.

## 2026-10-26 - Future extraction correction; supersedes raw shoulder retention

The preceding raw-RGB-under-front-hair rule was wrong: it copied hair into clothing. Removed that copying from production aligned extraction (fit version 5). Only already-clean garment alpha is protected. Footwear recovery now excludes semantic body/hair pixels, preventing pale leg skin from being copied above socks. Added contextual cleanup for silver hair misclassified as clothing. Prepared outfit imports now infer separate disconnected clothing/footwear editor pieces without moving them or duplicating opaque pixels. Generator still returns a flat image, not true garment layers.

No saved wardrobe or appdata files changed in this turn. No new generation. Replayed image-1792985424888427100 using cached parsing into exports/images/future-extraction-fix-20261026. Sock skin removed; shoulder hair largely removed, but missing fabric under source hair remains and small edge artifacts remain. This is NOT complete hidden-fabric reconstruction or proof of general fit. Do not claim a fully intact shoulder solution. Future work must produce/reconstruct complete garment fabric separately from the avatar and validate registration; copying avatar RGB is forbidden. Never repair saved outfits unless explicitly requested.

Frontend checks:342 passed,2 optional skipped; frontend build passed. Python outfit14 and clothing tests passed before final added silver-hair regression. Native/build logs work/future-extraction-*.txt. No live UI verification.


## 2026-10-26 — Actual cleanup exclusion for pixels behind selected front hair

User reiterated simple requirement: do not erase behind front hair. Changed PRODUCTION scripts/aligned_outfit.py to exclude occluded source pixels from final cleanup instead of reconstructing/filling fabric. Removed convex hull, nearest-color palette completion, source-hair inferred fill and raw clothing-only restoration. Refine/edge cleanup runs unchanged for visible pixels; within existing garment bounds, pixels covered by selected front-hair alpha>240 retain ORIGINAL source RGB and opaque alpha. Exclude area above garment bounds so a head is not copied into clothing. This intentionally retains source pixels hidden by the current front layer; it is not hidden fabric generation or a garment completion claim.

Existing selected-hair snapshot transport/frontend/native validation remains active. Replayed user's saved Cloud sailor using cached parsing twice (mask/no mask): every output pixel outside protection byte-identical; every protected RGB matches resized original source; zero invented fabric. Report4666 protected source pixels in pipeline. Applied only source-pixel retention under SHOULDER hair to preferred restored saved outfit (2682 changed pixels); all other saved pixels unchanged. Both saved PNG and original design cache updated with hashes guarded against later user edits and non-layer backups retained. No generation, no fitting, no resizing of saved outfit. No new variants. Actual correction installed in extraction code and saved existing outfit.

Evidence exports/images/front-hair-exclusion-20261026/{verification.json,applied.json,pipeline-outfit.png,saved-outfit.png}. Regression changed to assert exact original source pixels under hair, visible neckline cleanup, identical pixels outside mask, no above-garment head copy;14 outfit Python tests pass. Debug desktop build succeeds work/front-hair-exclusion-package.txt. No live UI test. General fitting is unrelated and has not been expanded by this change. Future work must not revive shoulder reconstruction when the user wants cleanup exclusion.


## 2026-10-26 — Restored preferred original Cloud sailor, shoulder-only change

User rejected regenerated/fitted variant as worse and clarified original Mana-generated design was good except shoulder cutouts. Restored original image-1792972899187697700 output from outfit-before-shoulder-repair.png (sha8b291700...) as baseline. Applied only prior shoulder protection pixels inside actual opaque default front hair, y360..469 and outside central neck x380..465, never reducing alpha. Result differs at757 pixels only. Original neck/centralcolumn, all pixels y>=470 (sleeves/waist/skirt/footwear), pose and proportions are byte-identical. No generation, no resizing, no new fitting.

Inspected on-body preview; original blue long-sleeved sailor blouse/navy skirt and short original neck opening restored. Applied to original saved Cloud sailor PNG+design cache via approved script work/restore_original_cloud_sailor.py with guard against later user edits and non-layer backups. Removed misleading replacementGeneration/intact-fit report from metadata; restored fitVersion3, recorded shoulderOnlyRestoration. Rejected intact generation image-1792974681968048100 marked dismissed/outfitId null, its art preserved. Existing equipped original outfitID/name unchanged. Source job original outfit.png synchronized. Evidence exports/images/cloud-sailor-original-restored-20261026/{preview.jpg,verification.json,applied.json}. Reopen Mana for cached image refresh. This was an asset rollback/correction only; no build/code change needed and general automatic pipeline is still not solved. Stop replacing a satisfactory whole design to solve a local shoulder issue.


## 2026-10-26 — Fitted the existing intact regeneration and installed it in saved Cloud sailor

User requested action rather than more explanations/generations. Used existing intact garment job image-1792974681968048100 ONLY; zero new generations. Its torso/waist/sleeve placement already matched original fitted bounds, but ghost back-collar covered her neck and shoes exposed edge pixels. Added fit_neck_opening to scripts/intact_outfit.py: detect narrow anatomical neck from actual body, use existing neckline's depth, smooth antialiased V clipped to central neck column and body alpha. Does not transfer shoulder masks or erase shoulder fabric. Added bounded existing closed-shoe fitter. Fixed a real shoe-compositing float-rounding bug that altered unrelated upper colors: preserve all pixels outside the affected footwear region byte-for-byte.

Inspected full on-body and neck/shoulder zoom. Verified regenerated shoulders outside central neck column y320..620 byte-identical to before anatomical fit; 2,629 neckline pixels adjusted; exposed foot pixels zero on both sides. Body artwork unchanged. Evidence: exports/images/cloud-sailor-anatomical-fit-20261026/{on-mana.jpg,neck-and-shoulders.jpg,verification.json,applied.json}. New fitted collar opening is a smooth V rather than tall ghost collar or jagged parser cut.

Applied via approved external-write script work/apply_fitted_cloud_sailor.py to EXISTING saved Cloud sailor folder atelier_generated_image-1792972899187697700, original design cache and regenerated review cache. Original artwork hashes checked before overwriting; all prior PNG/JSON saved as *.before-anatomical-fit.bak (not renderable PNG layers). Updated original selection metadata replacementGeneration to new job. Consumed regenerated pending review as saved pointing at existing outfit ID, avoiding another duplicate. Current equipped outfit ID/name unchanged; reopen Mana to refresh cached PNG. Existing kimono/hair/other outfits untouched. This corrects THIS existing outfit; standard new-design automatic fitting is still unfinished, do not claim it is solved.

Tests:13 outfit Python passing;17 clothing Python passing incl neck/shoulder isolation and real-color upper preservation during footwear fitting. Debug package log work/anatomical-sailor-package.txt. No live UI automation.


## 2026-10-26 — User rejected patched shoulder comparison; requested regeneration

Ran exactly ONE local Qwen regeneration from original Cloud sailor full-avatar source image-1792972899187697700, same seed2513469458, requesting intact clothing only and no wearer/hair. No cloud imagegen or additional generations used. Output has complete shoulders but Qwen enlarged/repositioned garment and changed collar/sleeve details. Registered the three intact pieces to the SAME saved design's previous placement using proportional per-piece scale/translation, not a general new-design fit. No semantic cleanup, shoulder erasure, hair-shaped deletion, or hidden-fabric patching. The regenerated collar has a higher/darker back panel than the original; do not claim exact identical style.

Preserved diagnostic source in exports/images/cloud-sailor-intact-regeneration-20261026. Canonical retryable job image-1792974681968048100 has request.outfitExtraction=intact-garment, outfit-fit-template.png, raw generated PNG and body snapshot. scripts/intact_outfit.py handles no-erasure re-extraction and template registration; native Retry extraction accepts this route and retains fitVersion4. Outer flood removes white exterior; candidate selection excludes a thin output bottom-border artifact. Queued new persistent pending record named Cloud sailor — intact shoulders via approved appdata write. Existing saved outfit unchanged THIS turn (prior turn's shoulder repair still in original saved outfit). Review preview shows regenerated standalone vs worn, not before/after. No claim that general new-outfit automatic generation is fixed: standard create flow remains avatar redesign+aligned extraction v3; v4 is this intact regeneration and safe retry.

Checks:12 outfit Python tests passed incl intact solid shoulders with no parser/body/mask;3 native generated_outfits tests passed. Build log work/intact-sailor-package.txt. No live UI check. New generation folder registered-job.json points to canonical review ID; queue publication recorded in canonical job. Show review-preview.jpg; user can Save to Wardrobe or Edit in Atelier without overwriting saved outfit.


## 2026-10-26 — Preserve shoulder fabric beneath front hair in actual production extraction

User repeated that front hair renders ABOVE outfits; do not cut hair-shaped shoulder holes. Root omission: aligned_outfit.extract_aligned had an optional mask but prepare_aligned_outfit never supplied it, and the app/native job did not snapshot selected front hair. Fixed the full path: choose hairstyle layers actually after outfit in rendering order, composite PNG at body resolution, validate/snapshot avatar-front-hair.png in native start, consume snapshot at source/output sizes, protect raw garment there during refinement and bridge concealed shoulder gaps inside a solid-visible-fabric convex envelope. Source hair labels can bridge the corresponding hidden gaps; exposed neck remains excluded. Native outfit generation rejects a missing front-hair snapshot rather than silently falling back. No default hairstyle hardcoded for future designs.

Replayed user's actual Cloud sailor source image-1792972899187697700 with cached parsing and its known default front hair. Current repair changes 1,542 pixels within x253..579/y376..588; exposed central neck crop and skirt/footwear below y700 remain byte-identical. No new generation/download. Verified source art, design copy and saved garment were byte-identical before applying repair to both user app-data PNGs using approved escalation. Saved originals as outfit-before-shoulder-repair.png.bak (NOT plain .png: backups must not enter avatar's layer scan). Original job output backed up too; added matching front-hair snapshot for future offline reprocessing. Applied report and comparison in exports/images/shoulder-protection-replay-20261026. Do not rerun work/repair_saved_cloud_sailor_shoulders.py blindly; it intentionally refuses changed files.

Tests: 339 frontend passed/2 optional skips; 11 outfit Python; 16 clothing Python; 3 targeted image_generation native. New regression covers hidden shoulder fill, exposed neckline clear, lower canvas unchanged, saved snapshot used, dimension mismatch and selected front/back hair ordering. Desktop debug build succeeded: work/front-hair-outfit-package.txt. No live UI automation; inspect rendered crop artifacts. Restart/open updated Mana to invalidate its cached old outfit image.


## 2026-10-26 — Corrected generated outfit workflow after rejected fit

User correctly rejected fixed-box stretching and noted wasted usage. Earlier approved demo was manually corrected and was not reproduced by the wired garment-only fitter. Replaced new outfit creation with avatar-referenced redesign plus offline CPU extraction that preserves source coordinates. Shoe crops now come from semantic labels, not hardcoded per-image regions; no custom demo ROIs used in the new path. Disabled silent legacy auto-refitting and dishonest full-body-fit success text. Old sources remain available in Atelier. No new generation/download/wardrobe mutation performed during validation.

Fresh CPU parse through production dispatch matches the offline benchmark pixel-for-pixel. Comparison/report: exports/images/aligned-outfit-verified-20261026. 95.4% silhouette IoU against manually approved extraction is a same-source regression metric only. Neck/edge differences remain; future Qwen pose drift remains unverified. New native preflight checks parser files before spending GPU work. 338 frontend passing/2 skipped, 9 outfit Python and 16 clothing Python passing, 3 native queue passing. Desktop package log: work/aligned-outfit-package-final.txt. Do not call universal automatic fitting ready.

## 2026-10-26 - Fixed connected full-outfit fitting and automatic legacy review repair

User screenshot shows miniature whole uniform on torso; source exports/images/image-1792954134976145100/image.png has connected trousers/socks/shoes (one component). Earlier postprocessor treated entire connected component as upper clothing, scaling it into .38h torso rectangle. This was missed during prior successful-generation replay. New generated_outfit.py fit_version2 detects tall connected layouts, finds sustained central leg gap, fits upper garment to collar/hem anchor, fits each connected leg/shoe to unchanged body legs/feet, bounded width expansion until feet covered. Unsupported tall single-panel layouts fail with alignment message instead of producing miniature outfit. Actual same source reprocessed, splitrow660, zero exposed foot pixels both sides, no GPU regeneration. Original outfit-before-fit-v2.png preserved in job. refitted-preview.jpg and fit-comparison.jpg inspected.

Prompts now positively request ONE bottom (knee-length skirt by default; honor explicit trousers/shorts), no ambiguous skirt/trousers wording. GeneratedOutfits list auto-refits legacy pending records (fitVersion absent defaults1), native generated_outfits_refit runs CPU-only postprocessor on validated owned source job + saved body, preserves queue original as outfit-before-refit.png, updates pendingPNG/version2. New Refit outfit button for manual retries; preview refreshes on refit. Legacy approval blocked until refit. Saved user wardrobe untouched; pending upgrade happens when user reopens For review, not performed manually on appdata in this turn.

Validation:338 frontend tests pass,2optional skips;6 production Python outfit tests including connected trousers/shoes placement+coverage and unsupported-layout rejection;3 native queue/legacy tests pass. TS/Vite + final Tauri debug/no-bundle build succeeded (work/outfit-connected-fit-package.txt), executable updated. No close request needed this time. Diff-check clean. No live desktop automation claimed. Existing review source still contains trousers because model generated them; new prompt reduces future extra-bottom artifacts but does not edit existing design content. User should reopen Mana → For review; waiting item auto-updates from original without new generation. Source/test logs work/outfit-connected-fit-*.txt. Native command registered, packaged CLI generated_outfit.py supports refit args; runtime uses existing Python environment, no downloads.

## 2026-10-26 - Progress-lock fix fully packaged and failed request replay passed

User closed Mana. Final npm run tauri build -- --debug --no-bundle succeeded (work/outfit-progress-lock-final-package.txt); packaged scripts/image_job.py SHA matches fixed workspace script. Replayed EXACT failed prompt/seed/body through production scripts/image_job.py in exports/images/outfit-progress-retry-20261026 with aggressive concurrent progress reader holding file handles briefly. Completed exit0 with16,096 concurrent reads; stage ready, RGBA843x1264 outfit.png and matching report. Five progress-lock regressions including real Windows sharing lock pass; three feature core tests pass. No actual user review queue/Wardrobe records seeded; replay is diagnostics only. Generation ended/GPU released. User can reopen Mana and retry creation. Output model content can vary: report has one component/no separate shoes for this seed; do not claim shoe generation/fit success here. The fixed error was telemetry file replacement aborting the worker, not a model crash. Earlier blocked packaging note superseded.

## 2026-10-26 - Outfit progress-file lock fix; final executable update awaits Mana close

User screenshot shows WinError5 progress.tmp -> progress.json while creating blue sailor uniform. Actual failed job exports/images/image-1792950923892418300/job.log confirms PermissionError at Qwen mark(sampling,step0), not model failure. Fixed scripts/image_job.py status(): per-call unique temp, 10 bounded PermissionError retries, skip/log persistent lock rather than abort generation, cleanup own temp, preserve atomic prior JSON; non-lock errors still propagate. GeneratedOutfits catch also clears stale loading status to did-not-finish.

Five new tests in tests/test_image_progress.py pass, including actual Windows CreateFileW reader lock released by timer, transient/persistent lock cases, unique temps and non-lock disk error. Three frontend feature tests pass, TS/Vite build pass, diff-check clean. Final Tauri build blocked replacing src-tauri/target/debug/mana.exe with Access denied while app running. Packaged scripts/image_job.py SHA matches corrected workspace script already, so worker fix copied, but executable/frontend status change still not fully packaged. Requested user save/close/reply closed through async question. No process killed. Must finish build after user closes.

Prepared work/replay_outfit_progress_lock.py to rerun exact failed request/seed with its body in new exports/images/outfit-progress-retry-20261026 and concurrent progress reader stress. NOT run yet: only1626MiB GPU free while user app/model active. After closed, check memory then replay + package. Do not overwrite failed job/user assets or claim full rerun yet. Build log work/outfit-progress-lock-package.txt. Native full-suite rerun unnecessary for Python telemetry/UI-status-only fix.

## 2026-10-26 - Local outfit creation wired with durable review / immediate save modes

User requested wiring outfit-only generation into Mana, optional immediate Wardrobe save vs user review, and accumulated pending list. Implemented Wardrobe For review tab with GeneratedOutfits.tsx: remembered native save preference (review default), optional idea/name, suggested designs when blank, local Qwen create/stop, on-body pending preview cards, approve/Edit in Atelier/Dismiss. Edited PNG is converted to a data URL before unmount to avoid revoked blob sources. Review stays until explicitly approved/dismissed, even after Atelier editing. Immediate save creates a separate item and does not equip/overwrite. Names update outfitNames. No weekly scheduler enabled yet.

Native generated_outfits.rs persists PNG + metadata under appdata/generated-outfits; pending list survives reopen and has no age expiry. Deterministic Wardrobe ID and staged publish make approval idempotent; failed immediate install retains pending; partial staging can be rewritten/retried. Dismissal retains a status record, removes it from pending. IDs/path containment/PNG dimensions checked, queue mutex serialized. New outfit_generation_start reuses image job ownership with validated body PNG written before child launch; production image_job calls generated_outfit.py after Qwen to remove only exterior white background, retain complete garment/closed shoes, fit initial outfit and coverage. Uses clothing_fit.py; packaged both new scripts. No imagegen cloud asset or hand-edited diagnostic regions in production pipeline.

Actual local end-to-end test completed exit0 at exports/images/wired-outfit-generation-20261025 (seed251025842; source image.png, outfit.png, outfit-report.json, wear-preview.jpg). Visually inspected complete local clothing source and fitted body preview; both feet coverage zero exposed target pixels. Style/initial fit may need Atelier refinement; no live desktop UI automation claimed.

Validation: frontend build + full npm test337 pass/2optional skips; new core tests3 pass again. Four new Python production tests pass plus16 clothing regression tests. Full Rust suite85 passed outside sandbox after sandbox blocked junction/speech/owned-process checks; then both generated_outfits tests pass including newly added recovery case (86 total native tests exist now). Fixed test temp folder sandbox permissions and Python unclosed file; repaired encoding-mangled punctuation in touched files. Final npm run tauri build -- --debug --no-bundle succeeded, updated src-tauri/target/debug/mana.exe, 16,919,552 bytes, timestamp2026-10-26 01:51 local. Mana was closed; no close request needed. No user wardrobe items or real review records seeded/modified during tests. Docs/GENERATED_OUTFITS.md describes usage/storage/limits. Logs work/generated-outfits-*.txt. Overall requested wiring complete; scheduled once/twice-week creation remains deferred.

## 2026-10-25 - Complete outfit-only generated draft

User said shoulders remain missing and asked generate whole outfit only. Used imagegen skill and built-in image_gen (explicitly told user this is separate from Mana local generator). Reference fresh unedited blue sailor avatar image.png. Prompt requests transparent full garment reconstruction at shoulders/collar/sleeves, no person/hair, preserve socks/shoes/linework. Output visually complete garment shoulders but composition/scale differs from original (not wearable in place without alignment). Saved generated alpha unchanged to exports/images/outfit-only-imagegen-20261025/sailor-outfit-only.png, prompt-and-notes.txt, verification.json. No fit/registration or Wardrobe save, no Qwen test/app change. This generated cloud-tool artifact must NOT be presented as successful local autonomous wardrobe pipeline. Previous approved complete shoes preserved in older draft. Next if requested: align full generated garment to base body or reproduce complete-garment generation with Mana's local worker.

## 2026-10-25 - Slight collar restoration and garment behind hair

User approved complete shoes, requested small undo of neck over-erasure and restoration behind front hair. work/restore_collar_shoulders.py restores74 original collar pixels along 1-2px less aggressive right-neck contour, restores673 source garment pixels covered by front hair, fills529 small hidden shoulder gap pixels from adjacent blue garment colors. Outputs exports/images/fresh-outfit-extraction-20261025/collar-shoulder-restored (clothing.png, wear-preview.jpg, neck.jpg, shoulders.jpg, report.json). Inspected neck/shoulder closeups. Asserted complete approved footwear (all rows>=1028) byte-identical. No wardrobe save/app/GPU/rebuild. Tailored diagnostic restoration only, not generalized autonomous workflow.

## 2026-10-25 - Complete closed footwear extraction; neck and shoulders

User correctly said closed shoes only need background removal + fitting, not erasing; also requested right-neck cleanup and restored shoulder gaps under front hair. Root issue was sandals-oriented skin removal / morphological opening applied to closed shoes. New scripts/clothing_footwear.py removes only connected outer white background (keeps enclosed white sock/shoe interiors), removes source skin above cuffs, keeps largest silhouette without erosion. Tests preserve a thin buckle and white interior and reject empty background.

work/complete_shoes_neck_shoulders.py now uses untouched source footwear crops, replacing previous patched shoes entirely then fitting. Actual final transforms: both sx1.0/sy1.04; right dx6; zero exposed target foot pixels both. Source lines/buckles/soles intact in inspected shoes.jpg. Restores 308 small shoulder pixels under front hair using adjacent blue garment colors (not hair RGB), targeted right-neck alpha removal302pixels. First anatomy-mask neck trim made notch; subsequent color-only version left specks; final bounded right-neck contour removes all remnant pixels in ROI. Inspected final neck.jpg and shoulders.jpg; edge still raster-level, no claim generalized anatomical fit.

Outputs exports/images/fresh-outfit-extraction-20261025/complete-shoes-neck-shoulders-verified (clothing.png, wear-preview.jpg, shoes.jpg, neck.jpg, shoulders.jpg, report.json). 16 Python clothing tests pass. This is still tailored local diagnostic, no app integration, Wardrobe writes, GPU or exe rebuild. Automatic generation/save and weekly scheduling remain unfinished. Key rule: closed footwear full silhouette + background removal, preserve covered shoulder garment behind front hair; avoid blanket hair/skin color erosion.

## 2026-10-25 - Left shoe buckle restoration and requested neck zoom

User noticed missing small left shoe parts and requested a neckline zoom (possible remnant on image right). Compared original generated shoes with latest socks: left buckle top/rim lost. work/repair_left_shoe_buckle.py transfers source pixels using original fit transform, restricted to left buckle ROI x300:345/y1105:1140. Initial patch extended source sock outline upward; narrowed ROI before accepting. Final restored842pixels, inspected shoes-after.jpg. Verified outside buckle ROI unchanged, neckline unchanged, transparent RGB zero. Output exports/images/fresh-outfit-extraction-20261025/shoe-neck-review/clothing.png, wear-preview.jpg, shoes-after.jpg, neck-zoom.jpg, report.json; original source/before crops beside them. Neck zoom shows navy collar edge on image right; no neck erasure performed in this turn, user requested inspection. Still tailored local draft, no Wardrobe writes/app changes/GPU/rebuild.

## 2026-10-25 - Restored sock linework instead of flat fill

User noted missing sock lining/opacity appearance. Previous draft-specific sock repair replaced source fabric with flat white/gray fill. work/restore_sock_details.py now transfers original generated sock RGB row by row to repaired leg contours, retaining cuff curves, dark outlines and gray shadows; excludes source skin above curved cuffs, preserves navy shoes/straps. No global opacity reduction. Outputs exports/images/fresh-outfit-extraction-20261025/sock-details-restored-v2 (clothing.png, wear-preview.jpg, sock-detail.jpg, comparison.jpg, report.json, verification.json). First attempt had 1-value rounding differences outside socks from identity shoe compositing; final explicitly preserves original pixels outside sock zones.

Inspected close-up: sock lines/cuff shading visible again. Coverage checks remain zero exposed foot pixels both sides. Verified upper outfit (<y1043) and shoes (>y1118) byte-identical, transparent RGB zero. This is tailored diagnostic texture transfer, not generalized automated sock reconstruction. No Wardrobe writes, GPU, app rebuild. Autonomous creation still unfinished.

## 2026-10-25 - Layer-aware shoulder preservation and targeted cleanup

User clarified: clean socks/skirt beside hands/neck remnants, but do not erase shoulder clothing covered by separate front hair. Added optional front_hair_mask to refine() to exclude protected pixels from hair-color trimming (matching dimensions required). Draft-specific work/layer_aware_outfit_cleanup.py restores 785 raw garment pixels behind current front hair, removes 303 central neck-colored remnant pixels and 3135 low-saturation skirt fringe pixels in explicit diagnostic ROIs, rebuilds small white sock panels along original body contours while preserving navy straps/shoes, then smooths and rechecks shoe coverage. These ROI/color rules and sock reconstruction are specific to this blue sailor diagnostic, NOT generic automatic extraction or app integration. Large hidden garment panels still not recovered.

Final outputs exports/images/fresh-outfit-extraction-20261025/layer-aware-cleanup-final/clothing.png, wear-preview.jpg, dress-detail.jpg, sock-detail.jpg, comparison.jpg, report.json. Inspected full and close-ups: socks substantially cleaner, skirt hand-side contamination reduced, shoulders protected. Both feet remain fully covered with identity fitting; original body unchanged. 14 Python clothing tests pass including front-hair preservation behavior. No Wardrobe writes, GPU or exe rebuild. Autonomous wardrobe feature remains unfinished; do not claim diagnostic manual-region cleanup generalizes.

## 2026-10-25 - Small edge polish on fresh sailor draft

User approved shoe fix and requested minor edge cleanup. Added scripts/clothing_edges.py: 5px closing + median contour smoothing, narrow antialiasing, nearest clothing color fill only for small mask gaps, zero transparent RGB. Preserves large neckline opening; not hidden-panel reconstruction. Applied to foot-fit-v3 draft and reran closed-shoe coverage check; both feet retain zero exposed target pixels, identity transforms suffice. Inspected garment close-up and full before/after: hem/sleeve/collar pixel noise reduced; small skirt-side hair contamination and sock roughness still possible. No claim perfect extraction.

Output exports/images/fresh-outfit-extraction-20261025/edge-polish/clothing.png, wear-preview.jpg, edges.jpg, comparison.jpg, report.json. Work script work/polish_fresh_outfit.py. All 12 Python clothing tests pass (3 edge,3 shoe-fit,6 refinement). No GPU, user asset writes, Wardrobe save, app integration or exe rebuild. User request small polish completed as diagnostic draft. Overall autonomous wardrobe workflow still needs app wiring/review and broader garment validation; weekly schedule deferred.

## 2026-10-25 - Fresh sailor outfit closed-shoe fit

User identified original feet peeking below generated shoes as main problem. Confirmed close-up: source shoe soles end too high/narrow after extraction/resizing. Added scripts/clothing_fit.py diagnostic closed-shoe fitting, separate left/right transforms, modest bounded scale/translation search against unchanged body foot alpha (lower 8% canvas), premultiplied interpolation, zero RGBA outside alpha, explicit review/automatic-save block. Reject missing footwear and clothing connected across lower-region boundary; not applicable to open sandals. Does not remove feet or alter original body.

Actual fresh sailor result exports/images/fresh-outfit-extraction-20261025/foot-fit-v3: exposed target foot pixels 287/425 -> 0/0 at alpha>=220. Left shoe scale1.16x/1.04y; right1.12x/1.04y and6px right. Inspected close-up and full comparison.jpg: toes no longer protrude below soles. work/fit_fresh_outfit_shoes.py also removes disconnected garment scraps and tiny edge wisps, but skirt/collar/sock edges remain rough; do not claim finished extraction. Three fit tests pass (toe coverage/body and upper-clothing preservation, missing shoes, reject long garment); six refinement tests previously passed. No GPU, app integration, Wardrobe writes or rebuild. Next: preserve/repair sock and garment edges, then reviewable app draft flow.

## 2026-10-25 - Corrected benchmark: fresh unedited sailor outfit

User correctly rejected using her already-fitted kimono as proof of new outfit extraction/fitting. Prior cleanup trimmed foot outlines, did not reconstruct missing soles/fabric; do not describe that as complete repair. Recoloring an existing fitted item should preserve its geometry and alpha instead of re-extracting it. No saved kimono changed.

Generated a genuinely new sky-blue sailor outfit / navy Mary Jane shoes with production scripts/qwen_image.py, default Mana full-avatar reference, seed 251025318, 848x1264, 4 steps, CFG1. Completed exit0 in 103.48s; reference_used true. Source is exports/images/fresh-outfit-extraction-20261025/image.png. No prior wardrobe mask or manual editing used. Ran existing CPU parser/refiner, inspected comparison.jpg (fresh generation, extracted clothing, recomposition on original body). Clear residual skirt-side hair, clipped/rough collar and sock edges. Extraction does not reconstruct hair-occluded fabric. Rough semantic audit rejects arms/legs, partly confounded by different sleeve/skirt/sock coverage; not a true anatomical landmark test. Keep automatic_save_allowed false. No new wardrobe item, no user asset writes or app rebuild. GPU generation finished. Scripts work/fresh_outfit_extraction_probe.py and work/check_fresh_outfit_extraction.py, provenance.json records source. Next development should use THIS fresh benchmark and handle garment recovery/fit rather than repeatedly trimming fitted kimono.

## 2026-10-25 - Sandal and neckline cleanup follow-up

User accepted prior result and asked to proceed, specifically noting sandals and neck. Added narrow face-adjacent skin fringe removal and a 5x5 elliptical opening restricted to shoe masks to remove thin foot-outline wisps. Actual kimono removed 11 neck fringe pixels and 974 shoe wisp pixels. Inspected extracted sandals close-up and full recomposition on original body: lavender straps and pale soles retained, foot outlines substantially reduced. Visible neck/chest shading is present in original body.png, not extracted skin. New results in exports/images/auto-outfit-probe-20261025/refined-neck-shoes-v2; neck-shoe-comparison.jpg shows prior vs new cleanup. Hoodie rerun removes only 17 shoe wisp pixels, pale-fabric guard still active. Six Python tests pass including shoe wisps vs strap/sole preservation. No Wardrobe writes or app rebuild; automatic save remains blocked by unresolved fit audit/visual review. Next integration stage remains reviewable extracted drafts in Atelier, before unattended saves. No GPU used.

## 2026-10-25 - Clothing edge refinement and fit audit

Added local CPU refinement in scripts/clothing_refine.py: disconnected speck removal, inward edge antialiasing, conservative skin/hair color cleanup, sandal sole protection, and zero RGB outside alpha. A second real hoodie test exposed damage to pale fabric; color cleanup now skips ambiguous pale garments. No model downloads or wardrobe writes in this pass.

Actual kimono result: refined-final under exports/images/auto-outfit-probe-20261025. Removed 3,205 suspected skin pixels and 2,295 suspected hair pixels; visually inspected on gray and recomposed on original body. Shoulder fragments improved; sandal edges still rough. Rough semantic fit audit flags left_arm (may reflect sleeve coverage/parser error, not necessarily anatomy). All outputs explicitly block automatic saves and require review. Hoodie safe result retains pale fabric, but residual hair remains. Five Python tests pass, covering pale fabric preservation, specks, dimensions, alignment checks and safe RGBA export. No application integration or executable rebuild; no user assets changed. Weekly scheduling remains deferred. Next: reviewable Atelier drafts / stronger extraction and fitting, not unattended wardrobe saves.

## 2026-10-25 - Clothing model downloaded and locally tested; automatic save not ready

Userapproved109MBdownload. UsedescalatednetworkexecafterdefaultDNSdenied;approvalaccepted,norejection. Download3filesonlytopinnedmodels/clothing-segformer-b2 revision584abc1e1d260e23c0fc627c5217a09b2b461046. Weight109493236bytesSHA256verifiedpublisherLFS;configs1727/271bytes;manifestlocal. Addedexactmodeldirgitignore. Existingvenvpackages,noinstalls/imagesuploaded. scripts/clothing_extract.py CPUoffline/safetensorslocalonlytestedgeneratedkimonoandoriginalhoodie. RawPNGtoolviewignoresalphavisuallysoinspectgraycomposites. Mostclothingseparatedbuthairfragmentsandtoesinsandalsremain;originalbodypreviewshowsfitimperfect. HoodiealphaIoU.922,precision.946,recall.973notqualityguarantee. NoWardrobeautowrite/appflowyet. Usertaskdownload/testcomplete;largerautonomousoutfitgoalunfinished. Hairfrontback/hiddenfabric/registrationstillneeded;weeklylater.

ExtractorupdatedzeroRGBAoutsidemask;actualrerunparsed-sanitizedsuccessfulandverifiedtransparentpixelsallzero. AlltestsCPUfinish;noGPUjobrunning,noManaexeupdate,nouserassetsmodified. Resultsunderexports/images/auto-outfit-probe-20261025/parsed*,docs/AUTOMATIC_OUTFIT_PROTOTYPE.mdfullreport. Needhonestuserresult,notclaimreadyautocreation. Possiblefirstappstageautomaticdraftwithreviewbeforeautosave;notimplemented.

## 2026-10-25 - Automatic wardrobe creation requested; extraction diagnostic failed

Userwants generateavatar/redesignoutfit orhair/removebody/savewardrobe automatically;occasional1–2weeklylater. Userstoppedmodel. ActualkimonoGPUprobe exports/images/auto-outfit-probe-20261025 via work/auto_outfit_probe.py completedexit0. Inspecteddressedoutput/templatecut/wearpreview:Qwenchangeshem/sleevegeometry,templatecutleavesskinblocks/edges. Rejectcandidate;nowardrobesaved/noappflowyet. Needsemanticclothingparsernotjustbackgroundremoval. No installedclothingweights;onlyBiRefNetbackgroundweight. Researchcandidate mattmdjaga/segformer_b2_clothes officialmodelcardlabelsclothes/hair/face/limbs,109MBmodel.safetensors+config/preprocessor. Existingtorch/transformers/safetensors/cv2available. Preparedofflinelocalonlydiagnostic scripts/clothing_extract.py syntaxchecked,nomodelrun/noautosave. Askuserbeforeone-timemodeldownload (no downloadperformed). Animeaccuracyunknown. Evenparserneedsregistration/qualitygate/hairdepthbeforeautosave. DocsAUTOMATIC_OUTFIT_PROTOTYPE.md. Weeklyscheduledcreationnotimplemented/deferred. Userlibraryuntouched,GPUfinished.

## 2026-10-25 - Diary full-page UI and standalone-scene prompt

Userlikeddiaryartbutnotebookgibberish;wantsfullmenu/polish. RewroteDiaryDrawer asfixedfullpage diary-workspace (noscrim/narrowsheet),Entries/Write/Settings/Recentlydeletednav;searchablethumbnailentrylist,selectedwidearticle,text+artresponsivecolumns,empty/searchstates,mood/dateheader,actionsandevidencebelow. Draft/manual/daily/rewriteallpreserved;settingstoggles/time;restore/purgepreserved;imageviewerEscape/close. Narrowwindowhorizontalentrylist/stackedreader. Existingdata/storage/generationpipelineunchanged.

Diaryartpromptnowfullbleedstandalone scene,no diary/journal/notebook/page/paperframe/layoutorlettering/captions/gibberish. BoundedJSONinspirationnottexttoreproduce;reducedJSONbudget750tokeepprompt<1500. Oldimagesunchanged,Drawanotherusesnewprompt. FreshGPUvisualadherencenottested.

5targettestspass (work/diary-page-target-tests.txt):includesrealcomponentsection/search/selection/enlarge/settings/draftsave/restore/artaction pluspromptbound/negativeinstructions,persistence/backups/failureleaseretained. 334fulltestspass,2optionalskip;Tauridebugbuildsucceeded src-tauri/target/debug/mana.exe. Logswork/diary-page-tests.txt anddiary-page-package.txt. No liveUIvisualcheck,no userassetsmodified. docs/DIARY_ILLUSTRATIONS.md updated.

## 2026-10-25 - Diary illustrations implemented

Userrequestedautomaticdiarypictureswithviewing. docs/DIARY_ILLUSTRATIONS.md detailedflow. DiaryEntry optionalvalidatedillustration {filename,dataUrl,prompt};compactJPEG350k,attachbudget12M,newimageneverdeletestext/oldimageonfailure. Standardbackuproundtripvalidated;text exports excludeart. JournalState optionalillustrations false optout (defaulton). Newdailysaves/manualreflectionsavequeue IDs;oldentriesmanualAdd/Redraw/Remove. Queue waitsbusy/reflection/media/assets;sessiononly,nobackfill/resume. Onstart showImageGeneration flaggateschat/daily/reflect;normalQwenDrawerinlinejob uses currentavatar and llama.pauseForImage lease;failure/stopcallbacksaddedoptionalDrawerprops. Globalprogresscard plusDiarystatus. Deletioncancelsjob;closingDiarydoesnot. ImaginedscenefromboundedJSONdiaryexcerpt+mood,Qwenchoosesaction,noextraplannercall. Enlargeoverlayviewer.

333testspass,2optional skip (finalrerunlogswork/diary-art-tests.txt);Tauribuildlogwork/diary-art-package.txt. Testsbackup/persistence/textpreservation/invalidimages/budget/escapedpromptbounded/UIenlarge/toggle/failurelease.No liveUI/GPUrunforthisfeature. Existinguserdiary/libraryuntouched. docsDIARY_ILLUSTRATIONS.md. Finalbuildconfirmationfollowing.

## 2026-10-25 - Current-look comments packaged

UserclosedMana; finalTauridebugbuildsucceededandreplaced src-tauri/target/debug/mana.exe.329testspreviouslypassed,2optionalskipped. Featurecomplete,usercanreopen;naturalcommentfrequency/liveLLMwordingremainusercheck. Cooldown8completedreplies/10minutes plus18percentchance;notguaranteedeveryinterval. Buildlogwork/look-comments-build.txt.

## 2026-10-25 - Occasional current-look chat asides implemented, packaging blocked

Userauthorized previouslydeferredfeature. New src/core/lookComments.ts pure planner: equippedunlockedwardrobelabels plusoutfitNames/itemNames aliases; noinventedvisualdetails. Optionalonebriefaside afteranswer;no complimentsrequests/newlookclaims.18percentchance when>=8completedturnssincelastcue and>=10minutes,firstpossibleturn8; session-only cooldown. Skips imageReport,lessonFocus,pause/pendinginitiative/return,unlockcelebration andbasic sensitive/busy keywords. ContextlabelJSON markeddata/notinstructions. NoextraLLMcall/unsolicitedmessage. Appsend adds samecue initial/retry,updatesplanneronlysuccessfulacceptedreply. Consumingcueevenifmodelomitsit intentionalreducesrepetition. Noautonomousstarterpathchanges,noUIsetting.

329tests passed,2optional skipped; frontendbuildpassed duringTauri. Nativepackaging failed lockedmana.exe; usermustsavedraftandclosebeforefinalrebuild. Logswork/look-comments-tests.txt andlook-comments-build.txt. No liveLLMbehaviorcheck;plannerunitcoverage includes aliases,cooldown,chance,suppression,missingassets. Noimagegenerationchanges.

## 2026-10-24 - Restore actual approved proportion sentences after user drift

User screenshots kimono/hoodiekneeling and running complainproportions/whitesocks. Savedrequests confirm integrated softenedwhere-shown wording. Userstoppedmodel. Actualcontrolledrerun exports/images/qwen-user-running-recheck-20261024 using originalrunningseed67751471/sameref/settings;assertallfieldsidenticalexceptprompt. Exit0,81.97s; originalandnewPNGsinspected:strongcandidatewording yieldslargerhead/shorterlimbs/roundface,closerapprovedlookbutstillchibi;white+blacksocksappearbutplacementsdrift. Notsockfix/guarantee. Kimono kneeling not retested.

RestoredexacttwoidentitysentencesfromapproveddiagnosticinqwenArtworkPrompt; genericactionhandling,currentavatarref,requestunchanged. Regressionensuresfullapprovedidentityphrasepreserved.328testspass,2optional skip. Tauri debugbuildsucceeded src-tauri/target/debug/mana.exe. Logswork/qwen-proportion-restore-tests.txt/build.txt. Productioncombinedsurroundingpromptnotidenticaldiagnosticbutidentitysentencesexact. Futurearbitraryavatarprofilesmayneedconfigbecausecompacttraitsnowexplicit. Usercanreopen. GPUfinished,userlibraryunmodified. Comparison.mdrecordsfulltest.

## 2026-10-24 - Concise reference artwork prompt integrated and GPU checked

User authorized default integration and asked whether each action needs setup. Replaced verbose Qwen prompt plus action-specific regex helper with concise reference-relative facial/proportion instructions and generic wholebody movement; no per-pose maps. Roundcheek/largeeye/shortchin/compact traits qualified where shown inreference;colors/outfit/accessories sourcedreference,explicitchanges honored. Arbitraryaction passes unchanged at end. Currentavatar default preserved,sheet available;unreferenced and clothingonly unchanged. Small distinction fromaccepted diagnostic: reference-adaptive generalprompt,notexact oldscene-specificcandidate.

327tests pass,2optional skip;13targettests pass,includes arbitrarykneeling/balcony/shoelace/still requests,integrationrouting,bounds. Tauri debugbuild succeeded src-tauri/target/debug/mana.exe (work/qwen-concise-integration-build.txt). Actualproduction scripts/qwen_image.py GPUrun withexactexported qwenArtworkPrompt in exports/images/qwen-concise-integrated-20261024,seed858457730,savedhoodieavatar,seatedreading;exit0,88.03s. PNGinspected: roundface/shortchin/compactlook retained,seatedfullshoes,white+blacksocks,Xclip/headset/silverhair retained. Gaze notstrictlyatpages. Qualitativeoneimage,notguarantee. Productionworker/model/sampler unchanged. Differentkimono/hairvisualcheck stillpending; no newassetsinlibrary. GPUfinished. Usercanreopenandasknaturalactionswithoutoursetup.

## 2026-10-24 - Concise Qwen candidate tested another seed and full-body action

Userauthorized test. exports/images/qwen-concise-validation-20261024: reading-second-seed858457731 sameacceptedprompt/requestexceptseed asserted; running-full-body3039363804 samehoodiereference/identitydescription,newscene/action. BothGPUexit0,PNGvisuallyinspected. Reading roundface/shortchin retained. Running completefigure,coherentstride/hairmotion,youngerapparentface,notobviouslyoverchibi; socks drift bothdark ratherthanmismatched. Notexactanatomy/identityguarantee. Running differsfromoldgreendressreference so notdirectcontrolledoldoutputcomparison. Productionunchanged,userreviewpending. Reportvalidation.md. AllGPUjobsfinished. Nextintegrate onlywithreference-adaptive care; staticroundface/compactinstructionsunsuitableforarbitraryfutureavatar.

## 2026-10-24 - Concise Qwen prompt produced promising younger-looking reference match

User authorized next prompt comparison while Mana closed. exports/images/qwen-prompt-comparison-20261024: baseline copied,concise-prompt newGPU exit0,83.07s. Same fullavatar/seed858457730/settings/style1; exact all-nonprompt equality asserted. Whole prompt rewrite specifies roundcheeks/largeeyes/shortchin/smallnose/compact stylizedproportions plusseatedreading/lamps/magic. Not isolated length-only test. InspectedPNG: visibly rounderface/shorterchin/largerhead, closer apparentage thanbaseline, possibly overchibi. Hair/eyes/currentclothing/accessories retained; gazeoutward. Lowerfeet cropped so cannotassesswholebodyratio. No productionchanges; useracceptancepending. Fullreport comparison.md. Next ifaccepted: reference-adaptive descriptor path andfullbody/secondseedvalidation. GPUfinished;userassetsuntouched.

## 2026-10-24 - Actual Qwen style LoRA on/off comparison completed

User authorized, Mana remained closed. exports/images/qwen-style-comparison-20261024: style-on copied verified prior baseline, style-off new GPU run88.15s exit0. Same readingseed858457730/fullavatar/prompt/settings; exact request equality asserted except diagnosticLoraStrength0; generation metadata strengths1/0. Diagnostic worker skips LoRA entirely for0. BothPNGs inspected: off changes composition/expression but still older-looking, dropsXclip and shifts eye shading. No clear age/proportion improvement. Keep production LoRA1/default unchanged. One seatedscene/seed not general proof. Fullreport comparison.md. Nextcandidate concise positive roundface/largeeye/shortchin/compactproportion prompt vsverbose, thenfullbody validation; notperformed. Production/userassets untouched;GPUprocessfinished.

## 2026-10-24 - Actual three-way Qwen reference comparison completed

User stopped model. Ran3sequential GPU diagnostics in exports/images/qwen-reference-comparison-20261024: full-avatar,avatar-plus-face,turnaround. Reading seed858457730,identical prompt/settings; asserts confirmed equality. Diagnostic-only worker copy work/qwen_comparison_worker.py adds image2; production untouched. All exit0,PNGs visually inspected. Full-avatar reproduces older face; plusface has rounder eyes/softer face but not faithful apparent age and changes framing/gaze; sheet no improvement, accessorydetailsdrift. Seated framing prevents rigorous wholebody ratio measurement. No clear winner; keep currentavatar default. One scene/seed not general proof. Next hypothesis isolate modern-anime LoRA with same seed/ref/settings at0vs1; not performed/authorized specifically yet. Full report comparison.md. Deferred lookcomments unchanged. No userlibrary/assets changed;GPUjobsfinished.

## 2026-10-24 - Dance identity update packaged

User closed Mana after executable lock. Tauri debug rebuild succeeded and replaced src-tauri/target/debug/mana.exe.327 tests previously passed,2 optional skipped. New visual dance comparison remains pending; no GPU generation performed.

## 2026-10-24 - Dance hair-color drift investigated

User moonlight dance output seed3361831090 has orange hair. Inspected exports/images/image-1792852199502398000/generation.json and reference.jpg: reference_source avatar,reference_used true, correct silver-haired current hoodie avatar. Hence observed conditioning drift, not missing/wrong reference. Updated pose prompt to reposition existing hair/fabric while explicitly retaining reference colors/design and not recoloring under lighting; identity priority reiterated near request. No fixed silver hardcode, alternate avatars/colors and explicit changes supported. No sampler changes or fresh GPU comparison; do not claim corrected visual outcome from prompt tests.327 tests pass,2 optional skip; build log work/qwen-dance-identity-build.txt. Existing failed output/reference retained unchanged for comparison.

## 2026-10-24 - Qwen expressive pose directions built

Added qwenPoseDirection for reference artwork: identity/clothing reference instead of pose template, redraw whole figure/hair/fabric, allow perspective and preserve explicit still posture. Walking/running/dancing/reading/waving get action cues. User artwork remains last; no sampler/worker/reference changes. Qwen prompt validation now matches native existing6000 bound (UI input stays1500, other models stay1500). Initial test caught old bound blocking expanded prompts; fixed.326 tests passed,2 optional skipped; Tauri debug build succeeded target/debug/mana.exe. Logs work/qwen-pose-tests.txt and work/qwen-pose-build.txt. No GPU visual comparison; pose fidelity remains unverified. Deferred look-comments unchanged.

## 2026-10-24 - Qwen current-look consistency defaults

Qwen reference source now defaults to current dressed avatar when prepareReference is available; otherwise sheet fallback. Explicit sheet/avatar choice retained. Existing freshly prepared 1024-edge dressed reference includes equipped hair/outfit/accessories; no masks or model/backend changes. Prompt now explicitly preserves outfit/footwear/accessories unless changed by request, states scene/pose does not imply new outfit/age, and emphasizes face/head/shoulder/limb proportions plus one character. Does not hardcode colors or force original pose.

324 tests passed, 2 optional skipped. Integration test now proves default avatar routing with no sheet and keeps explicit sheet routing. Prompt tests cover reading, walking, changed outfit, unreferenced passthrough. Tauri debug build succeeded. Logs work/qwen-consistency-tests.txt and work/qwen-consistency-build.txt. No GPU generation/visual quality verification this turn; do not claim improved observed fidelity. User next can compare scenes using Qwen after reopening Mana. No user assets modified.

## 2026-10-24 - Start fitting in Move mode

Reopened Edit previously started in outline cleanup, so dragging drew points instead of moving. It now defaults to Move. Added images and layer-list selection clear stale Resize/Rotate flags so an earlier fitting tool cannot hijack moving the new layer. Regression exercises actual pointer down/move/up and verifies position delta with unchanged size; consecutive upload test checks mode resets. Full suite 323 passed, 2 optional skipped. Tauri debug build succeeded (src-tauri/target/debug/mana.exe). Logs work/atelier-move-tests.txt, work/atelier-move-target-tests.txt, work/atelier-move-package.txt. No user wardrobe assets changed. No live UI verification.

## 2026-10-24 - Add image upload preserves the current outfit

Fixed the top Atelier upload using a source-replacement input that moved between stages. Add image layer now uses one always-mounted input shared with Layers, stays in Edit, clears its value for repeated uploads, and blocks overlapping imports. Replace source image is a separate, explicitly confirmed operation. Adding images preserves existing regions and body fitting.

Validation: 322 tests passed, 2 optional tests skipped. Component regression uploads two images consecutively, verifies all three layers and unchanged kimono body coordinates, and checks cancelled replacement preserves the draft. Frontend and Tauri debug desktop builds passed; updated executable is src-tauri/target/debug/mana.exe. Logs: work/atelier-add-image-fix-tests.txt and work/atelier-add-image-fix-package.txt. Original wardrobe assets unchanged. Live visual verification remains with user.

## 2026-10-24 - Resize undo deletion fixed; reopen kimono and add image layer

User resized thenUndo removedoutfit. Fix: transformLive ref updated synchronously throughsetTransform wrapper; finishBodyGesture explicitly commits filled before/after snapshots at pointerup/lost/cancel; slider/numbergesture capturesbefore onrootdown andcommitsup. Existingeffect nowseessame committed state, no duplicate. Removed destructive legacycleanup fallback fromundoEdit whenhistoryempty. Actualpointergesture integrationtest resizesfilledselection thenCtrlZ/CtrlY assertingregionsremainfilledandfittingrestored; notjustpurehistoryhelper.
WardrobeOutfits cards EditinAtelier loads existingassetPNGURL withpreparedflag; Apppassesextendedinitial, AtelierstartsEdit andeditorselectsfullPNGidentityframe1. Originalsaveditemunchanged, reopensrenderedPNG asonefittedlayer (no recoveryofoldsourceparts). Foundreal kimono PNG+selection at AppData/Roaming/com.mana.companion/wardrobe/outfits/atelier_kimono-1792708072923964400. No userfilesedited.
LayersAddimagelayer validatesimage10MB/4096 +12layerlimit, appendsto assembledsourcesheet bounded4096; extendOutfitSource adjusts existingtransforms preservingbodycoordinates inclrotation/stretch. Newimage gets ownrectselection andfitting; existingcleanups stayonsameoldsourcepixels. Sourcechange resets history. Saving stillnewcopy. Existingassembledsource not separatelypersisted; reopenfinishedPNG forlateredits orretain matchingworking source forJSON.
320 foundationpass/2skip full, final3targettests pass including actualgestureundo/redo, sourceextensiongeometry and Wardrobe preparedPNGhandoff. Finalfrontend/Tauri debugbuild succeeded target/debug/mana.exe. No native/GPUchanges. docs/ATELIER.md updated. UIlive checkpending user.

## 2026-10-24 - Simplified Make dock and all-category rename built

User completed hair butMake too muchscrolling, wantsHair/Skin/Accessories/Savedlooks rename. Make now shares fixed tool dock (selectionicons, Layers/View/Save tabs; no Fit tools). Mainarea one source canvas with Editsource/Checktransparentcutout toggles;360pxbasezoom, boundedviewport, wheelzoom+controlledHandpan source+cutout. Legacytoolrows/helpparagraphhiddeninMake. Quickselectall/removebackground, Applyselection, separate, hairdepth, piececreate/delete/rename inLayers. Upload/projectsourcecontrols moveSavepanel onceimage+bodyavailable; fallbackfileinputretained beforeload; singlemounteduploadref tested. EnteringMake fromFit switchesLayers. No canvas/selectiondataformat changes.
Wardrobe Rename underevery itemcard (outsideequipmentlabel so rename doesnot equip), Renamelook onlookcards. Generic renameWardrobeItem: outfitNamesretained; validated itemNames keys hair/skin/accessories + IDs (600entries,80charlabels) preservedbyresolveLoadout. Aliases appliedcards/search/currentlook. Savedlookrename unique60char, matching daily/seasonal snapshots renamed bysamecontent, noitemIDs/files/assignments changed. Cancelsrenameontabchange.
318 fullfoundationpass/2optionalskip;4 finaltargettests passed including actualallcategoryUIrename, savedlookUIrename, Make dock/source/depth/singleupload, aliasvalidation/resolution and matchingroutine/seasonrename collisioncheck. Finalfrontend/Tauri debugbuild succeeded target/debug/mana.exe afterMakepanelreset tweak. No GPUgen/nativechanges/userassetsmodified. docs/ATELIER.md/WARDROBE_INVENTORY.md updated. Live layout visualcheck remains user.

## 2026-10-24 - Make depth setup and fitting undo/redo built

User asked roleofMake, hairdepth there, resizeundo+redo. Make help now explains sourcecleanup/separation vs bodyfitting, onecleanitem skip, unfinishedoutline requiresFinish/separate. Added Makehairfront/backselector and accessorydepthselector, sharingexistingpiece/category values withEdit.
History: coreAtelierHistory past/present/future snapshots of fullpieces+activeId,40pastbounded; comparespiececontent so layerselectionalone no step; newcontent clearsfuture. Editor records committed regions/transform/pieces, skips painting/selectiondrag/bodydrag/range-numberpointergesture, rootpointerup tick records onefinishedgesture. Sourceresets history. Restore sets pieces/active/regions/transform withoutrecordingnewstep. Pendingpointsundo first, legacycleanupfallback whennohistorystep. CtrlZundo;CtrlY/CtrlShiftZredo; existingtextinputexemptionretained. IconUndo/Redo andMakebuttons; oldMakeUndoeditbutton unifiedafterfullsuite. Viewsettings notrecorded. No autosave/persistenthistory.
316 foundationpass/2optional skip (318total) includinghistoryresize/rotation/stretch/cleanup/depthroundtrip, redo invalidation, layerselection exclusion and40stepbound. Finalfrontend/Tauri debugbuild succeeded target/debug/mana.exe afterMakebuttonunification. docs/ATELIER.md updated. No GPU/nativechanges. Usercanreopen.

## 2026-10-24 - Rename live-path fix; hairstyle and accessory Atelier modes built

User authorized all modes, Mana closed. Rename rootcause resolveLoadout manually reconstructed cfg and droppedoutfitNames; now preserves map. Regression exercises validation -> buildWardrobe -> resolveLoadout -> validation/reload.
Atelier Makecategory selector Outfit/Hair/Accessory. Outfit designer unchanged; other categories use isolated Qwenhair/accessory prompts noavatar/no clothingOnly wrapper. Shared editor retained; hair pieces optionaldepthfront/back serialized/read validated; layerselector, categoryspecificlabels/addbuttons. Hairpreview removesoldhair retainsclothesfaceaccessories, uses separatefront/backcomposites at canonicaldepth. Accessorypreview retainscurrentlook and adds selecteddepth (back,behind-body,behind-front-hair,top). Same cleanup/transform/layers/save UX. Existing outfit save path unchanged. Othercategories encode validatedlayerPNGs and nativeatelier_item_save/export; hairfrontrequired + optionalback, accessorysinglefront atvalidateddepth. FullsizePNGoutputs + selectionJSON; category/depth inmetadata; noautoequip. Exportroot exports/atelier, wearablerootappdata/wardrobe. imported_item allowlist extends scan/read to hairfront/back and accessoryslotatelierPNG with same canonical file-reader containment. Partialwritecleanup, no overwrite, dimensionsmatched/slotvalidationbeforewrites. 1024byte metadataheadroom before16MBfallback covers addedcategoryfields. Front/backpreview helper keeps originalrenderordering; separateaccessories needed fordifferentdepths. Hairquality not GPUtested.
313 fullfoundationpass/2skip; final4targetchecks pass including importeditemoptiondiscovery/actualavatar layerorder, rename livepath, previewdepth and savefallback after finalmetadataheadroom. 7nativeoutfit/itemtests pass withrealPNGhairfront/back + all4accessorydepths scan/read and invalidslot/traversal rejection. Finalfrontend/Tauri debugbuild succeeded target/debug/mana.exe. Userassetlibrary untouched bytests; tempfixture paths explicitlychecked beforecleanup. docs/ATELIER.md/WARDROBE_INVENTORY.md updated.
User testing next: rename oldlonglabel; select Hair/Accessory via Make selector, upload/clean/fit pieces, setdepth, saveWardrobe thenequip, restartpersistence. No UIvisualautomation or realQwen gen thisturn.

## 2026-10-23 - Pointer layer reorder, mouse rotation, tabbed dock and outfit renaming

User reports HTML DnD failed, crowded sidebar, wants rename + mousecornerrotation. Layergrip now uses pointercapture gestures (5px threshold, elementFromPoint ondrop, currentdraft snapshot) with no nativeHTML5drag dependency; rowclick selects, sixdotgrip reorders frontfirst. Integration regression drives actual gripdown/move/up and checksorder+transform retention.
Mouse rotation: visible14px handle above selectionbbox, explicit Rotate tool, orAlt-drag; atan2 delta refit around own garmentcenter, Shift15degree snap. Corner remainsfree resize. Cursor indicatesrotation. Tool dock separated Layers/Fit/View/Save tabs; selectingtool opensrelevantpanel.
Wardrobe Renameequippedoutfit form updates optionalcfg.outfitNames displayoverrides, validation bounded200entries/80chars and filtersprototypekeys. Card/search/currentlook labels useoverrides, itemIDs and PNGs notrenamed so looks/equipremainvalid. Configbackup naturally retainsvalidated names.
310 foundationpass/2skip initial; finaltargettests passed for inventory renameflow, validatedpersistencename, editor integration; separatepointergrip regressionpassed. Frontend and final Tauri debugbuild succeeded target/debug/mana.exe. Live desktop drag/rotation feel needs usercheck; no GPUgen. docs/ATELIER.md + WARDROBE_INVENTORY.md updated.

## 2026-10-23 - Rotation, independent stretch and layer drag reorder built

User requested freedom beyond proportional resizing and unified layer options. OutfitTransform gains optionalrotation degrees/stretchX/stretchY validated bounded, legacy defaults preserved and read/save roundtrip. fitOutfit uses centered independentdimensions; placeOutfit rotates canvas drawing; outfitPoint shared forward/inverse handles bodyhit, sourcecleanup and outlineoverlay. transformedBounds uses rotatedcorner AABB. Freecorner resizing uses independentlocalaxes aroundoppositeanchor; Shift retains uniformresize. Rotation/width/height sliders+numbers in layerpanel use refitOutfitTransform to keep selectedboundscenter stationary even for garments offcenter on source sheet. Resetrotationstretch retained.

Layerlist reversed frontfirst, nativeHTML DnD uses private application/x-mana-layer ID and reorderOutfitLayer snapshot; externaldropsignored. All duplicate/hide/order options moved into layerlist, redundant top toolbar hidden inEdit.

309 foundationpass/2optional skip beforepivot refinement;4 targeted regression checks pass afterpivotchange including same editorintegration, rotation/stretched coordinateinverse+saveroundtrip, freecorner and reorderidentity, offcenterpivot invariant. Frontend and final Tauri debug build succeeded target/debug/mana.exe. No UIvisual automation/GPUjobs. docs/ATELIER.md updated. Rotation via dockcontrols; no perspective/meshwarp.

## 2026-10-23 - Rectangle/freehand/magnetic lasso built

User requested all three Photoshop-like selection tools. Added core rectangleSelection (reverse drag + Shift square), appendLassoPoint (distance sampling, bounded adaptive decimation200points), snapOutfitEdge (local alpha/RGB gradient vs distance; flatfallback). Edit toolbar icons plus selection instructions. Drag captured in separate selectionDrag ref; originalsourcecoords from existing body inversefit mapping. Magnetic snapshots selectedpreparedcut pixels once per gesture, no avataredges. Liveclosed outline, up finalizes outline, cancel/lostcapture restorespreviouspoints. Existing Split retains cleanedpixels/removes fromoldlayer and nowactivates Move automatically. Polygon save format unchanged.

307 foundationpass/2optionalskip (309total); added rectangle geometry, boundedlonglasso and split validity; magnetic synthetic alpha/color edges andflatfallback. Frontend/Tauri debug build succeeded src-tauri/target/debug/mana.exe. No native UI visual check. docs/ATELIER.md updated. Magnetic is local edgeassist rather than objectsegmentation.

## 2026-10-23 - Explicit item separation and dock layer list

User reported selecting whole outfit sheet when trying skirt/shoes. Added visible dock Outline an item + Separate selected item + Undo outline point, instructions, layer list and rename. Existing splitOutfitPiece preserves cleanedpixels/removes original region; select newlysplit layer then move via layer button. Added Selectlayer arrowicon; corrected cleanup select on body to hitPiece(bodyPoint,true) instead of inverse active-transform point with sourcehit, so layers with different fits select correctly. No automatic semantic item segmentation.

Three relevant tests passed (splitpixel invariants, independent layer state, editor interaction). Frontend/Tauri debugbuild succeeded target/debug/mana.exe. docs/ATELIER.md adds steps. User outfit/currentdraft not modified bytests.

## 2026-10-23 - Ctrl+Z update packaged

User closed Mana. Tauri debug build succeeded, replacing src-tauri/target/debug/mana.exe with tested Ctrl+Z cleanup undo. Previous app-lock blocker resolved. Ready to reopen; no code changes or extra tests needed this turn.

## 2026-10-23 - Ctrl+Z cleanup undo ready; packaging needs app close

User confirms kimono saved/equipped successfully. Added scoped root onKeyDownCapture for Ctrl/Meta+Z in Make/Edit (nonembedded editor too); ignores alt/shift and input/textarea/select/contenteditable. Pending outline removes lastpoint, else invokes existing undoOutfitEdit group undo; active stroke no undo. Icon uses same handler, tooltip/aria-keyshortcuts and dock hint updated. No movement/layer history introduced.

Full foundation run passed304 with2optional skips and1newmockfailure (mock lacked undoOutfitEdit); corrected test mock to actual core undo, targeted affected integration test passed including grouped undo, typing exemption, Shift exemption, outlinepoint undo and Save-stage ignore. Frontend build passed; Tauri package blocked replacing running target/debug/mana.exe (Access denied). User asked save draft/close then reply closed. Next rerun npm run tauri build -- --debug --no-bundle. docs/ATELIER.md updated.

## 2026-10-23 - Save-history failure fixed; unified tool dock and garment layers

User lost session effort when200KB edit-history cap blocked save. Native metadata/import cap raised16MB; outfitSaveMetadata writes parts once (no duplicate top-level regions), preserves normal full-precision histories. If optional history exceeds16MB, writes bounded flattened metadata with saved PNG source dimensions/identity fit, reports flat-history limitation after successful save. Native validation before writes retained. No autosave/recovery retroactively possible for old discarded drafts; existing drafts remain session-only.

Edit fixed210px left dock owns SVG tools, zoom/opacity, brushsize/tolerance, precisefit, name + direct Savefiles/Wardrobe. Stable sizing avoids label-width shakes. Removed bottom-floating viewcontrols. CanvasViewport native nonpassive wheel handler changes zoom around pointer; pan remains. useHand class corrected for controlledtool. Brushpointer now fixed pointer-eventsnone DOM ring updated imperatively on hover; body hover no longer setState+redraw fullimage. Actualpainting retains live composite. Dedicated Resize always resizes nearestcorner (offset preserved), enlarged18px visualhandles/24px hitradius for Move.

Pieces extended optionalhidden, snapshot/read roundtrip visibility, combined/hit skiphidden. Added duplicatelayer/hideshow/backwardforward over existing same-source independentregions/transform parts. Up to12 garmentlayers, not arbitrary imported multi-image Photoshop doc. Body-to-source pointer clamped to validpixel bounds to avoid export-invalid strokes outside garment source.

305 foundationpass/2optionalskip (307total), includes >200KB history roundtrip+16MBflatten fallback and wheelzoom anchor. 6 native outfit tests pass, realPNG write/read with250KB metadata and oversizereject. Frontend/Tauri debug build succeeded target/debug/mana.exe. No GPUgeneration or live visualUI check. docs/ATELIER.md updated. No user drafts or originals modified bytests.

## 2026-10-23 - Canvas controls and stale eraser cursor fixed

User reported separate controls, insufficient300% zoom, hand pointer under Eraser. Moved existing viewControls into body-stage floating bottom panel for Edit (nonEdit retains top controls), zoom raised to1200%, opacity+zoom unified inside canvas frame. Removed stale Atelier instruction to returnMake for cleanup. Explicit cursor style + tool-change effect clears imperative move cursor left on reused canvas DOM; cleanupcrosshair, movemode move/resize, controlledhand grab. Brushcircle white/black screen-scaled contrasting stroke. Existing live-stroke cutout remains.

303 foundationpass/2optionalskip; regression now checks stalegrab reset, eraserpress sourcecoordinates+brushsize, nativecrosshair, max1200 and prior pan/alpha invariants. Frontend and Tauri debug build success; target/debug/mana.exe updated. No native UI visual test or GPU generation. User should reopen for visual confirmation. docs/ATELIER.md updated.

## 2026-10-23 - Direct single-canvas outfit editing built

User found dual-canvas Edit crowded and body mode switch confusing. Edit now hides source and transparent canvases, uses single body canvas + accessible SVG icon rail (Move/resize, Hand, Eraser, Restore, Outline, Hole, Background click, Undo). Choosing cleanup icons enables body editing immediately; no separate switch required. Original buttons remain for Make, hidden in Edit. Pieces and contextual brush/outline settings remain above canvas. Portrait canvas starts360px wide times zoom, avoiding full-window oversized avatar.

Prepared cutout includes in-progress brush stroke; composite previews live while dragging but saving disabled during stroke. Body overlay draws transformed outline and brush cursor; resize bounds hidden in cleanup/pan. Source coordinate inverse fit retained so body assets unchanged. Controlled hand prop passed to CanvasViewport; Space/middle pan still work.

303 foundation tests passed,2 optional skipped including direct icon routing, body-coordinate mapping, view-only alpha and pan gesture isolation. Frontend and Tauri debug build succeeded; updated target/debug/mana.exe. No GPU generation. Native visual UI not inspected; ready for user layout/brush feedback. docs/ATELIER.md updated.

## 2026-10-23 - Editing desk packaged successfully

User closed Mana after saving. Re-ran npm run tauri build -- --debug --no-bundle successfully; updated src-tauri/target/debug/mana.exe includes editing desk, cleanup on body, hand/Space/middle-mouse pan and reference proportion prompt. Previous 303 passing foundation tests/2 optional skipped still apply; no code changes or extra GPU generation this turn. Ready for user visual testing. Previous executable-lock blocker resolved.

## 2026-10-22 - Editing desk, pan and reference proportions

User accepted previous opacity/zoom but requested easier Photoshop-like interaction and cleanup in Edit. Added CanvasViewport reusable hand/Space/middle-mouse pan with pointer capture and gesture interception; no saved coordinate changes. Edit now shows source + body, cleanup toolbar visible, explicit Clean on body mode reuses cleanup handlers via inverse fit mapping. Move/resize remains default. View controls sticky, buttons compact, source upload hidden in Edit, exact numeric fitting collapsed.

Qwen reference artwork prompt preserves apparent age, head-to-body ratio, height and proportions, with no aging-up/lengthened adult limbs. This is prompt guidance only; no new GPU generation or live UI visual verification performed.

303 foundation tests passed, 2 optional skipped. Tests cover hand/Space/middle pan isolation, zoomed body cleanup mapping, export opacity invariance and existing editor workflow. Frontend build passed. Tauri package reached native compilation but failed replacing target/debug/mana.exe (Windows Access denied, app open). Existing executable remains previous build. Asked user to save draft and close Mana; NEXT ACTION rerun npm run tauri build -- --debug --no-bundle once closed. Do not kill app or lose draft.

## 2026-10-22 - Atelier view controls and taskbar icon startup

User accepted upload, wearable saving and inventory. Added body-preview opacity/See through outfit plus shared 50-300% canvas zoom, scrollable viewports and Reset view. View settings never alter the saved composite. Preview applies outfit once after the last base layer to prevent opacity doubling. Regression tests cover export alpha, multiple base layers and zoomed drag coordinates. Foundation: 302 passed, 2 optional skipped; cargo check passed.

Qwen artwork prompt now explicitly requests exactly one character even when a turnaround has multiple views; user reported twins from sheet while current-avatar reference worked. No GPU generation comparison run this turn; prompt cannot guarantee no duplicates.

Existing executable contains pink M icon (extracted work/mana-exe-icon.png). Added explicit main-window icon on setup, Windows AppUserModelID com.mana.companion, and GUI subsystem for debug as well as release. Taskbar/reopen visual verification remains user check; no shell cache or pin changes.

# Mana development log

## Local picture generation — 2026-10-19

User chose installed stable-diffusion.cpp and requested standalone NetaYume, checkpoints at C:/Users/Admin/AppData/Local/Comfy-Desktop/ComfyUI-Shared/models/checkpoints. Added More → Create picture: checkpoint picker, prompt/negative, size/steps/guidance/seed, GPU/CPU option, manual Generate/Stop, preview and Save to existing image library. Native scans safetensor headers (no weights loaded during discovery), supports SD1/SDXL via C:/AI/stable-diffusion.cpp/build/bin/Release/sd-cli.exe and all-in-one Lumina2/Gemma NetaYume via installed Comfy Python tensor/conditioning libraries. Neta runs headlessly in one owned Python job; no ComfyUI window/server/custom nodes or downloads. Unsupported architectures (Flux/HiDream etc) disabled. Uses existing Comfy .venv Python; other image-generator repository/installed environments are unmodified. Each job exits/releases models; cancellation/close/app exit terminate only Mana-owned process tree, scoped job IDs protect replacement jobs. Models are never copied. Originals/JPEG previews, request and generation metadata saved in exports/images/image-*; explicit library Save stores a prepared JPEG in existing images backup key. No automatic avatar/self-recognition labels. UI suppresses idle/journal model work while open. Tests: both SD and Neta completed one128x128/one-step CPU connection check, not quality approval; Neta import preflight also passed. Native request/header tests passed. Live normal-resolution generation/save/Stop acceptance pending.

## Random morning/night outfit pools — 2026-10-19

User passed seasonal setup and requested random looks from user-set pools each morning/night. Added Wardrobe → Daily looks, opt-in enable, separate snapshot pools (max20 distinct combinations each), current-look/saved-look additions, removal and editable08:00/20:00 defaults in journal timezone. Scheduler checks once/minute and on resume/startup when visible/assets ready/persistence healthy, paused in wardrobe/background picker. Chooses latest due period only, remembers date:slot/choice/time in existing avatar config; no repeated reroll on reopen or missed-period replay, clock rollback guarded. Pools skip unavailable/locked items; empty pool retains current look. Prefer a different current combination when possible; one eligible look is allowed. No model/image generation, seasonal auto-switching or work while app closed. Background/view/seasonal settings and pool snapshots preserved. Pool additions do not change appearance until scheduler enabled and wardrobe closed. Tests255 passed,2 optional skipped. Live schedule acceptance pending.

## Seasonal look setup without new artwork — 2026-10-19

User requested seasonal outfits but has no new outfit assets. Confirmed only default outfit is currently installed. Added Wardrobe → Seasons: assign current look or a named saved look to spring/summer/autumn/winter, manually Apply, and clear assignments. Assignment is a snapshot of skin/outfit/hair/accessories; it does not change current clothes. Northern/southern calendar selector and current-season badge use journal timezone and explicit month labels (not assumed weather). No automatic selection or outfit switching. Existing defaults can be placeholders until actual new artwork is installed. Missing/locked selections apply safe defaults while preserving the assigned snapshot for later. View/background stay unchanged. Seasons/calendar persist in existing avatar config/backups and survive wardrobe resolution. No image/model generation or new asset files. Validation:252 tests passed,2 optional skipped. Live seasonal-setup acceptance pending; additional seasonal clothing artwork remains future work.

## Avatar backgrounds — 2026-10-19

Added Backgrounds control beside avatar view/Wardrobe buttons. Picker offers Original, Cozy room, Garden, Sunset and Starlight as fixed code-native SVG scenes, plus an optional local PNG/JPEG/WebP picture. Background fills only avatar area, separate from character zoom/blink/idle; chat/name text stays unchanged. Selection/custom image persist in existing avatar config and normal backups, survive wardrobe resolution/view changes; saved looks retain current background. Imports use temporary object URLs, bound input10MB/25MP, resize to1600px max dimension, encode JPEG <=450K chars, revoke URL; originals untouched, no external paths/network. Invalid or missing custom data falls back to Original. Remove saved picture supported. Background picker suppresses idle initiative while open. Game toolkit/star-placement acceptance recorded previously; no new game work. No AI generation used. Tests:249 passed,2 optional skipped; live background visual/reopen acceptance pending.

## Games milestone accepted; future autonomous game projects — 2026-10-19

User confirms combined game and visual star placement passed. Current bounded small-game toolkit is accepted; do not repeat its feature checks without a new issue. User's future direction: Mana occasionally initiates a game project, improves it incrementally over days/weeks, tests and plays it automatically, and saves playable results in the game library; manual game requests remain supported. Record as future autonomous-project work, not implemented scheduling/automatic gameplay verification or a current execution request. Current toolkit and smoke checks do not establish independent playtesting competence. Development remains V1.x. Next suggested area: backgrounds/avatar presentation, with broader wardrobe and integrated image generation still open.

## Visual collectible-star placement — 2026-10-19

User passed combined game, noted missing star placement. Added Star brush/visible star cells for star-aware projects, drag painting, erase/floor removal and existing stroke undo/redo. Wall/spawn/goal replacement removes the star in that cell; stars cannot overlap spawn/goal. level.json now owns up to32 unique open-cell stars; route check requires goal and every star reachable. Combined game reads level.stars rather than fixed coordinates. New complete example includes its original three positions in JSON. Existing known combined projects offer Enable star placements, narrowly replacing the legacy coordinate expression and adding defaults while preserving modules/assets/custom level edits; no reload needed. Plain maze projects do not advertise unsupported star brush. Automated tests cover UI placement/undo, validation/routes, legacy upgrade and edited pickups in actual worker. No model generation used. Validation: 247 tests passed, 2 optional skipped. Live star-placement acceptance pending.

## Combined small-game milestone check — 2026-10-19

User passed visual level editing. Added Load complete game (Star maze) combining main.js/player.js modules, level.json visual editing, animation.json, existing character sheet/chime, menu/theme/reset buttons, wall collision, three collectible stars, goal/restart and persistent best/wins/unlock flag/theme. No generated assets or model calls. Automated real-worker route collects all three stars, wins with score50, saves progress, reboots with restored best/wins/theme, preserves progress through reset, and roundtrips normal backup. Edited level preserves all four files/two assets; standalone HTML includes source/assets and stays under250KB. The unlock value is a demonstrated progress flag; only one map is bundled. Load complete game is separate from individual examples. Validation: 245 tests passed, 2 optional skipped. Full small-game toolkit live milestone remains pending this combined test, not claimed accepted or broad V1 complete.

## Visual maze level editor — 2026-10-19

User passed saved-progress demo. Added visual editor alongside compatible maze level.json: Wall, Erase/floor, Spawn, Goal brushes; click/drag or keyboard button activation; 50-step stroke undo/redo; explicit Apply and Discard. Painting protects spawn/goal from walls and moves markers onto cleared cells. Structural validator requires rectangular #/. rows, <=256 cells, 16–64px tiles fitting canvas, valid spawn/goal, speed1–1000. Path check blocks Apply if goal unreachable. Local drafts do not alter executable source until Apply, which replaces only level.json and retains other files/assets/unknown level metadata. Existing Save version/backups/exports retain applied edits. Unsupported JSON gets explanatory text rather than rewritten. Editing disabled during run/generation/check. No visual resizing or general scene editor implied. No AI generation used. Validation: 243 tests passed, 2 optional skipped. Live visual-editor acceptance pending.

## Saved game progress — 2026-10-19

User passed maze/collision/goal/reset. Added api.loadProgress(defaultObject), api.saveProgress(object), api.progressStatus ready/pending/saved/error. Progress is bounded JSON (4096 chars, depth8, 64 entries per container, 256-char strings); host validates and limits writes, no worker filesystem/storage access. Mana stores up to 100 game scopes inside existing code_games backup section. Saved versions share rootId progress; draft source has deterministic scope; saving copies current progress to saved family. Library commits preserve live progress. Host acknowledges after persistence flush/error check. Smoke checks start from defaults and reject saves without writing. Offline exports use scoped browser localStorage, separate from Mana, with failure acknowledgement; file URL/private-browser storage behavior varies. Exported saved versions use root scope. Load progress example demonstrates best score, level unlock, theme, reset and visible save status. No model generation used. Validation: 240 tests passed, 2 optional skipped. Live progress acceptance pending.

## Tile maps and solid collision — 2026-10-19

User passed sprite animations. Added pure bounded tile tools serialized into the isolated worker: api.tileMap(rows,size,ox,oy), map.draw(color), map.move(box,dx,dy) returning a new box with hitX/hitY, and api.overlaps(a,b). # cells and outer map edges are solid. Movement sweeps X then Y to prevent tunnelling and allow wall sliding; initial boxes must fit clear of walls. Rectangular ASCII maps max 256 cells/32 per side, sizes 1–64. Drawing merges contiguous horizontal walls within existing command limits. No gravity/physics engine is implied; games may apply gravity to dy. Load maze example includes editable level.json (rows, spawn, goal, speed), arrows, goal detection and Space edge reset. Same fixed worker works in exports; save/report/backup retain full level. Model instructions include helpers. No AI generation used. Validation: 237 tests passed, 2 optional skipped. Live maze acceptance pending.

## Sprite-sheet animation — 2026-10-19

User passed mouse controls/buttons/menus/scoring. Added api.sprite(name,sx,sy,sw,sh,x,y,w,h) for cropped sheet frames and api.animationFrame(seconds,fps,count,loop=true) for looping or one-shot indices. Source rectangles require integer pixels and positive sizes, max 2048 sheet envelope; renderer also checks decoded sheet bounds. Pixel scaling disables smoothing for each sprite and restores it afterwards. Shared Mana/export renderer supports the same command; smoke checks validate sprite asset names/types. Model instructions include the API. Load sprite example has an embedded small code-drawn PNG, main.js and editable animation.json for idle/walk/react clips. Arrows walk, release idles, Space edge plays a one-shot reaction. Existing project saves/reports/backups/exports retain the sheet/config without extra storage keys. No AI generation used. Validation: 234 tests passed, 2 optional skipped; live sprite acceptance pending.

## Mouse controls and canvas buttons — 2026-10-19

User passed game image movement/sound asset demo. Added shared primary-pointer input for Mana and offline HTML games: scaled 480x280 x/y, inside, down, clicked/released pulses. Quick presses between frames remain queued until an input tick. Blur/cancel/stop clears input; pointer listeners are removed on stop/close. Worker supplies third onFrame argument and api.mouse; api.button(label,x,y,w,h) draws a hover button and returns a primary-press hit. Old two-argument callbacks remain compatible. Load mouse example demonstrates Start/menu buttons, aiming crosshair and click-target scoring. Host run report detail counts pointer-click pulses sent (not gameplay proof). Smoke checks include two simulated pointer presses. Model instructions include the new API. No model generation used. Tests: 230 passed, 2 optional skipped. Live mouse/button acceptance pending.

## Game image and sound assets — 2026-10-19

User accepted multi-file projects and editing level.json. Added import/remove/preview for PNG/JPEG and WAV/MP3, api.image(name,x,y,width,height), api.sound(name,volume), plus Load asset example (move yellow image with arrows; Space chime). Assets are embedded in canonical project source, retained by versions/run evidence/backups/HTML exports; no external paths/network. Up to 8 assets, 80,000 encoded characters combined (about 60 KB), 2048px images, 10s sounds. Code files remain 12/12,000 content characters; canonical projects may exceed 16K under a 180K envelope. Ordinary scripts stay at 16K. Native HTML export limit remains 250KB. Sounds are throttled to 250ms per name and 4 voices; Stop/hidden/close silence gameplay audio. Import decoding validates dimensions/duration without playing. Smoke checks validate referenced names/types but do not decode or play media. Project revision prompts include asset names, exclude binary data; App preserves existing assets after model output. No AI generation used. Validation: 227 tests passed, 2 optional skipped; frontend and native builds passed. New asset live acceptance pending.

## Multi-file game projects — 2026-10-19

Added editable file tabs, add/delete files, a two-file example and local require/module.exports with JSON data. Deterministic bundled source preserves every file through existing saved versions, exact run reports, backups, coding evidence and playable exports. Existing single-file games still work. Limits: 12 flat JS/JSON files, main.js entry, 12,000 content characters and existing 16,000 bundled-source cap. Project drafts/revisions return complete project JSON, checked through the existing isolated smoke check. No model generation used. Validation: 223 tests passed, 2 optional skipped; frontend and native builds passed. Live acceptance pending; broader game tools are not declared complete.

## Coding evidence and playable export accepted — 2026-10-19

User explicitly confirms coding evidence and export games both passed. Mark More → Skills coding-review workflow and standalone playable HTML export as live accepted for current scope. Previous skill-test deferral is resolved. Current game saving/report/revision foundation already accepted; broader multi-file coding and independent correctness assessment remain open. Do not repeat these manual checks or generate new examples absent a new issue.

## Standalone playable game export — 2026-10-19

User deferred coding skill live test and chose more coding/game tools. Added Export playable game to standalone Code playground (current editor source; allowed only while idle). Generates a self-contained HTML page with fixed Run/Stop/canvas/log/source UI, no app/chat/report data. Source is compile-checked and embedded as escaped JSON, title HTML-escaped; script-closing strings remain inert data. Exported page uses same opaque iframe/worker protocol, validated drawings, host watchdog, two-minute limit and hide/Stop cleanup. No user code runs before explicit Run; browser results do not feed Mana reports or skills. Native export_game writes unique create_new .html files under exports/games, bounded250KB; no user-selected path or overwrite. UI exposes selectable full saved path.

Generated exports/games/Star-collector-demo.html for direct user check without models.222 frontend tests passed/2 optional skipped; frontend/native builds passed; native export Unicode/nonoverwrite/size test passed. Export test parses/executes trusted bootstrap in mocked DOM, verifies escaping, no autorun, opaque frame, source message origin, input and Stop. Real standalone browser CSP/worker/render behavior remains user check pending (prior automation gate unresolved). Skill review remains explicitly deferred, not accepted. Next user test: load saved game → Export playable game → open HTML in browser → Run/arrows/Stop.

## Reviewed coding skill evidence foundation — 2026-10-19

User requested skill progress linked to games/reports. Added Coding evidence inside More → Skills: explicit review of movement, persistent state, scoring, restart and power-up behavior using exact-source saved game and reviewed manual report. Smoke/not-assessed/zero-frame reports excluded. Demonstrated results need Worked + normal end, with arrow/Space input for movement/restart. Needs-work can record reviewed failure. Written observation and confirmation required in UI; one review per report/check. Latest review per criterion drives summary, preserving history. This is user-assessed example evidence, not general competence, automatic mastery or model training. Ordinary practice count stages remain separate; no stats/goals/wardrobe changes.

Optional assessment snapshots inside existing mana.skills.v1 persist source code/game/version/run/observation through deletion, restart and backups; old records compatible.50 assessments within200 shared skill records, no pruning. Ordinary relevant skill/coding reply context gets bounded assessment summaries, not full code. See SKILLS.md.221 frontend tests passed/2 optional skipped; frontend/native builds passed. Tests cover eligibility, mismatch/smoke rejection, duplicate/key requirements, summary changes, practice separation and backup/delete survival. No model generation/browser automation. Next user test: choose saved Worked manual report in Skills → Coding evidence, review one behavior, save and check after reopening/restart. Live acceptance pending.

## Automatic game smoke checks implemented — 2026-10-19

User authorized automatic startup/frame/input checks. New gameSmoke.ts runs compile-checked source in existing opaque-frame worker, sends92 frames at simulated dt1/30: idle, four arrow directions, Space and release. Host validates drawing/log messages without rendering to active canvas. Runtime/invalid output/no drawings/timeouts fail; no drawing changes is a warning only. Setup/frame deadlines and8s total host budget, Stop/cancel/hidden cleanup; no shell/files/network expansion. Draft generation now performs check after syntax validation before replacing current editor source. Failure preserves previous source and rejected draft, exposes failed exact-source report; no automatic model retry. Passing check does not verify gameplay or imply full interactive run.

Manual Check game / Stop check in saved-game playground uses current source without model inference. Results enter explicit review/save report flow with optional checkKind=smoke metadata, default user assessment not-reviewed; label persists through backups and revision prompts. Save/discard pending report before new generation prevents losing feedback.219 frontend tests passed/2 skipped; frontend/native builds passed. Tests exercise actual example worker over mocked iframe transport, static-output warning, runtime failure, blank output, foreign-message rejection, stalls/abort cleanup and smoke-report backup metadata. Existing user-tested sandbox retained. No model generation or browser automation used. Live user check pending: load saved game → Check game → review/save smoke report; future draft/revision checked automatically.

## Saved game workflow accepted; incomplete power-up revision repaired — 2026-10-19

User passed save/restart/report/revision workflow checks1–4, but generated power-up revision failed at0 frames with SyntaxError Unexpected token ). Read app SQLite game key read-only: only workingv1 plus895-frame29.7s report saved; no broken revision persisted. User supplied source ends mid api.onFrame before player draw/closing brace and changes const speed; boost state also did not persist correctly. Shared streamChat used max_tokens700. Added bounded optional maxTokens; game drafts/revisions now2000 only, other callers retain700. Strict game requests reject finish_reason length or missing finish completion; no automatic retry. Generated source undergoes compile-only new Function syntax check without invocation before replacing editor source. Rejected draft retained visibly for review while previous source stays. Canvas clears at each Run so prior game's image does not masquerade as current output.

Added Load power-up example with repaired persistent5s boost and independent shield glow/reset/drawing. No hazards exist, so UI explicitly calls shield cosmetic glow. Corrected source exports/code-playground/collect-stars-powerups-fixed.js; saved userv1 unchanged.217 frontend tests passed/2 optional skipped; frontend/native builds passed. New tests cover no execution during syntax check, invalid draft leaving source intact, scoped output budget+truncation rejection, and boost persistence/expiry. No model call or generated retry used. Live repaired power-up/new draft quality pending; accepted persistence/report infrastructure remains passed.

## Saved game versions, run reports and report-based revisions — 2026-10-19

Implemented in More → Code playground. Manual Save as new game / Save new version retains immutable source versions;50 versions total. Stop-run report captures exact source, start/end, host frames/time/keys, end reason/detail and30 recent game-reported logs. User chooses result and writes feedback before explicit Save run report;100 reports max. No pruning or auto goals/skills. Reports link to version only for exact source and keep snapshot after version deletion. Unsaved report/source limitations stated; new run asks before replacing pending report. Revision button uses current source plus up to3 exact-source matching reports, distinguishing measured activity, game-provided text and user assessment. Generation shares existing lock/Stop; new source never autoruns and needs Save new version. Temporary Goals artifact runner directs to standalone saving/report workflow.

New validated mana.code_games.v1 SQLite key registered; backup validators/default for older backups and count preview updated.214 frontend tests passed/2 skipped; native SQLite reopen/deletion test passed; frontend/native builds passed. Tests include versions, source/report mismatch, backup migration, retained snapshots, invalid metrics, revision evidence exclusion and real host snapshot/frame/key/log capture with mocked transport. No new model generation or browser use. Existing live runner accepted; new save/restart/report/revision workflow awaits user check. Details CODE_PLAYGROUND.md. Next user test: Save game → Run/Stop → add feedback+Save report → reopen/restart+load → Draft revision from reports → Save new version+Run; old version stays available.

## Code playground live checks 1–4 accepted — 2026-10-19

User confirms perfect, it works now; tests1–4 passed after frame-state repair. Accept current V1.x playground foundation: Run, keyboard movement, Stop and repaired playable game workflow. First model draft failed due to per-frame state initialization; stronger prompt/example implemented, but this acceptance does not establish correctness of arbitrary future generated games. No further generation or repeated tests needed absent new issue. Source/logs remain session-only; broader projects, saved execution evidence, skill progression and stronger resource isolation stay open.

## Generated game state reset repaired — 2026-10-19

User passed Code playground Run/movement/Stop (checks1–3). First generated game drew but player did not move. User supplied full source: score, x/y and20 random stars were initialized inside api.onFrame, resetting every tick. Saved exact supplied reproduction as tests/fixtures/game-reset-every-frame.js. Repaired same20-star game with top-level state/init, dt-based movement, canvas bounds, non-mutating-length star replacement and Space press-edge restart. Repaired source at exports/code-playground/collect-stars-fixed.js; Load example now loads it, giving user direct no-generation access. Existing in-session draft is not silently overwritten; user presses Load example. Future model request adds explicit state-lifetime/reset guidance plus the tested complete example; this is prompt guidance, not proof every future generated game is playable.

Four sandbox tests passed, now including actual original snap-back reproduction versus repaired persistent movement, score retention, held reset and boundaries; bootstrap/watchdog checks still pass. Frontend/native builds passed. No model call or new generated draft. Live repaired game check pending. Previous full suite212 passed/2 skipped remains baseline; focused tests rerun for this repair.

## JavaScript code playground implemented — 2026-10-19

User authorized code sandbox then small runnable game. Added More → Code playground with editable JavaScript, built-in star collector, explicit Run/Stop, canvas and bounded logs, API help and model-assisted Draft game using existing shared generation lock/cancel. Generated source never autoruns; failed/stopped draft keeps previous source. Standalone source survives panel reopen only during current app session; no new persistence key. Saved code artifacts offer temporary game runner without changing artifact content. Worker runs inside opaque-origin sandbox iframe with restrictive CSP; host watchdog stops nonresponses and two-minute sessions; closing/hiding/collapsing terminates execution. No shell/filesystem/Tauri bridge given to game. No hard memory quota or blanket hostile-code guarantee. Saved goals/skills/verified run history remain unchanged. Corrected capability grounding to describe manual playground and existing saved music playback.

Validation:212 frontend tests passed/2 optional skipped; frontend/native builds passed. Four new tests cover worker/bootstrap source, example movement/scoring, error/output bounds, VM loop interruption and mocked host watchdog/cleanup/message source checks;11 focused capability/sandbox checks passed after grounding update. Actual WebView2 game Run/keys/Stop and optional model Draft game need user check. Browser gate from prior usage block remains unresolved; no browser bypass or model generation used. See CODE_PLAYGROUND.md for exact scope and live test. Current next: open More → Code playground → Run game → arrows → Stop; then optionally Draft game and manually Run.

## User-confirmed avatar image identity — 2026-10-18

Existing two-image avatar resemblance foundation was already accepted on 2026-10-10; do not repeat or claim a new vision model. Added opt-in This image depicts Mana (my confirmation) checkbox per image in More → Saved images. Optional depictsAvatar=true survives validation, deduplication/restart/backups; unchecking removes it. Fresh inspection of identical saved pixels snapshots userConfirmedAvatar=true into chat report. Final chat context acknowledges user-supplied identity while preserving reported visual uncertainty and explicitly avoiding authorship/shared-event claims. Unlabeled attachments retain existing cautious comparison; filenames/model guesses never set label. ImageReportView displays confirmation provenance. Labels do not automatically recognize new/different artwork, and old reports are historical snapshots. Reuse via existing chat Use image again action; no inference from merely checking the label.

Validation: frontend suite208 passed/2 optional skipped; frontend/native builds passed. New regression covers label backup roundtrip, exact-pixel dedupe with renamed filename, strict true validation, removal, report persistence, prompt grounding and absence of pixels in text chat payload. No model inference/download during implementation. Live test pending: attach image → label saved copy → Use image again → ask who it depicts; compare unlabeled image. Browser visual verification remains unavailable under prior usage gate. Broader automatic self-recognition/direct multimodal/provenance work remains open.

## Greeting and song recognition retest passed — 2026-10-18

After confirming recognition hints and both connected hums are wired into Mana, user confirms the requested live Hi Mana / Sing Sora checks are already done. Treat greeting/song-vocabulary hint retest as passed for this scope. Hands-free conversation, named songs, post-song listening resume and Stop already accepted. Both connected hums installed from user-selected candidates. No more voice/music generation or repeated checks needed absent a new issue. Recognition remains probabilistic; this is acceptance of tested phrases, not universal accuracy.

## Connected Sunny little hum accepted and installed — 2026-10-18

User selected the connected Sunny version. Installed humming-bright-connected-audition/bright-hum-connected.wav as musical-moments/bright-hum.wav, verified identical hashes; manifest duration4.59755s, source/revision and listening approval updated. Previous active clip retained as bright-hum-before-connected.wav. Both active hums now use user-selected connected phrasing; existing playback/request/initiative routes unchanged. No extra inference or build needed.

## Sunny little hum connected audition — 2026-10-18

User authorized one Sunny candidate using accepted connected phrasing approach. Extended audition_humming.py with --bright: existing seven-note bright melody, varied durations/continuous phase/portamento/phrase dynamics, same cheerful-r2 reference as old bright hum. One 4.6s guide converted through cached offline CPU Seed-VC30 steps. Candidate exports/singing/humming-bright-connected-audition/bright-hum-connected.wav; finite/non-silent and RMS matched to current bright hum, comparison.json records peak/duration/hash. Current active bright-hum.wav unchanged; compare once and await preference. No EQ polish, full song, model download or app build.

## Connected Soft little hum selected and installed — 2026-10-18

User prefers the previous connected candidate over the subsequent warmer EQ version. Installed exports/singing/humming-connected-audition/soft-hum-connected.wav as musical-moments/soft-hum.wav; hashes verified equal, manifest duration5.0039s and listening approval updated. Old soft hum retained as soft-hum-before-connected.wav. Existing soft-hum playback route now uses selected candidate in previews/requests/initiative. Sunny little hum unchanged. User described connected candidate as better with slight robotic quality; do not claim complete naturalness. No extra inference or build needed for external audio replacement.

## Humming naturalness audition — 2026-10-18

User reports robotic humming. Inspected original generator: additive synthetic guide uses uniform note timing, gaps and oscillator restarts. Created scripts/audition_humming.py, a bounded audition-only tool: same six-note soft melody with varied durations, continuous phase, short pitch transitions, gentle vibrato/dynamics and one phrase break. One 5.01s guide converted using existing CPU Seed-VC, 30 steps and default-r2 reference, offline cached models only. Output exports/singing/humming-connected-audition/soft-hum-connected.wav (5.004s). Level matched to original RMS0.22147, peak0.657, finite/non-silent; comparison.json records values. Original soft-hum hash unchanged (a23b43f3...). Active clips/routes/manifests untouched. Synthetic guide remains a limitation; naturalness is unproven until listening. Present original vs candidate once; no further renders pending user feedback. This is a short audition, not a full song or approved replacement.

## Greeting recognition hints — 2026-10-18

User reports Hi recognized as Ai. Added Hi, Hello, Hey, Good morning/afternoon/evening and How are you to Whisper vocabulary hints alongside names/song vocabulary. No forced AI-to-Hi replacement; ordinary transcripts remain unchanged. Existing 440-byte total bound retained. Frontend/native builds and vocabulary regression test passed; real greeting accuracy awaits user check.

## Song vocabulary hints for microphone recognition — 2026-10-18

User screenshots show repeated sing→Xing/Singh/Shing/Sin and Trails→Rails misrecognition; correctly recognized Sing Sora successfully plays configured song. Whisper previously received only character/user names. Added recognitionPrompt vocabulary context with sing/hum and current enabled Chat clip titles/aliases, prioritizing aliases per entry, deduplicating and bounding whole prompt to 440 UTF-8 bytes under native 500-byte cap. useWhisper receives live vocabulary via ref; regular transcript text remains unchanged, with no forced spelling replacements or fuzzy song playback. This may improve decoding but actual microphone accuracy needs user retest. No larger model, download, synthetic generation or extra recognition pass. Frontend/native builds and 10 focused recognition/noise/cancellation/parser checks passed, including multilingual byte bounds. Repeated-reply errors in screenshots are downstream chat failures after misrecognized commands, not evidence of microphone failure cause. Chat UI polish is visible in screenshots; no further layout request.

## Chat voice controls polish — 2026-10-18

Grouped hands-free and manual recording actions. During hands-free, hide manual recording/settings buttons and duplicate top Stop voice; primary Stop hands-free remains. Manual playback keeps Stop voice/Stop song. Renamed top Voice to Voice settings and lower Voice input to Input settings. Added textual state badge with distinct listening, speaking/music, work and error styling, plus compact meter and responsive wrapping. Recognition/playback behavior unchanged. Completed stale supported Music Studio roadmap entries and added accepted karaoke/hands-free song requests; deferred fine-tuning/high-note work stays open. Production frontend/native builds and 15 focused voice regression checks passed. Browser visual verification unavailable under prior usage gate; user layout acceptance pending.

## Hands-free song playback accepted — 2026-10-18

User confirms Mana can sing from hands-free requests. Screenshot shows successful saved-song playback notes for Trails v3 (Whereabout of the Stars v3) and Reach Out to the Truth, with Hands-free: playing song status. Spoken request routing and song playback accepted. Misrecognized phrases remain a speech-recognition limitation; exact enabled titles/aliases still apply. User subsequently confirms both remaining live checks passed: listening resumes after the song finishes, and Stop hands-free stops playback mid-song. Hands-free song-request workflow is fully accepted for this scope. No further generation or tuning needed.

## Hands-free song requests connected — 2026-10-18

User passed ordinary hands-free conversation, then screenshots confirmed song requests went to ordinary chat and were repeated instead of played. ChatPanel now intercepts recognized musical commands before onSend, resolves enabled saved Chat clips by exact normalized title/alias and plays existing audio through shared voice playback. Accepts character address and dictation commas (e.g. Mana, sing Trails / Sing, Reach Out to the Truth). No fuzzy guesses for misrecognized titles such as Sting trails; add aliases in Chat clips for short names. Generic sing/hum requests use existing selection. Unknown songs report available titles and stop hands-free with visible feedback instead of inventing a rendition.

Dedicated loading/playing song phases keep microphone closed and bypass only the hands-free music-stop guard; spontaneous music remains blocked. Playback completion uses existing cooldown before capture resumes. Stop/hidden app/error handling preserved; session counter suppresses obsolete completion callbacks. Successful requests use existing user-message/music-note history and replay path. No song generation or transcription model changes.

Validation: production frontend and native debug builds passed; 206 frontend tests passed, 2 optional skipped. New command parsing tests cover named address, punctuation, aliases, ordinary sentences and rejected misheard titles; existing cancellation/noise tests pass. Live song request/playback/resume and Stop during song await user check; browser verification remains unavailable under prior usage gate.

## Latest vocals and editor accepted; hands-free next — 2026-10-18

User confirms revised Cover Builder tools UI is better and latest generated Mana original song has no unclear-word issue. Keep current approved vocal settings; no new vocal tuning or generation is needed. User requests moving to hands-free. Existing explicit Whisper conversation loop was accepted on 2026-10-10. Two focused endpoint/noise-filter regression tests passed on resumption. Current missing documented song feature: named music requests through hands-free are not intercepted yet. Clarification pending on whether to prioritize voice song requests, conversation improvements or reviewing the current experience.

## Native editor build completed — 2026-10-18

Native debug build completed successfully after Mana was closed. Includes the compact dark tools dock, responsive piano roll, clip fades and instrument note editing. Bundled arrangement_job.py and builder_notes.py hashes match current source. Frontend production build previously passed; visual/user acceptance of the revised dock remains pending. No new audio generated.

## Compact editor tools dock — 2026-10-18

UI refinement after user screenshots: selected track tools now open in a bounded dark bottom dock inside the music editor, outside the scrolling track grid. Timeline retains at least 140px; tools have an explicit Close tools button and their own bounded scroll. Compact trim/fade, track and note controls use matching dark fields and buttons. Piano-roll width follows its container using ResizeObserver, removing the large unused area on wide windows while retaining horizontal scrolling for longer sections. Audio/render behavior unchanged. Production frontend build passed. Visual verification remains pending because the earlier browser usage approval gate is unresolved. Final native rebuild still requires Mana to be closed.

## Clip fades and instrument note editing — 2026-10-18

Implemented in Cover Builder's inline Track tools. Selected clips have Fade in/out seconds and visual fade shading; the same smooth envelope is applied during live playback and saved mixes, including seeks into fades. Fades persist with projects/backups and Undo/Redo. Splitting retains outer fades and removes fades on the newly split internal edges.

Instrument tracks have a piano roll for one editable 1–60 second source section per track: load cached conversion notes or import saved notes JSON, add/delete notes, drag pitch/time, edit start/end and strength, then Render edited section. Rendering uses existing local sample instruments directly, without transcription or song generation, and replaces only that source section. Existing original audio and Undo are retained. This is instrument-note editing, not recorded vocal pitch correction. Cached performed notes include conversion transposition/velocity; raw detection files remain available. Older tracks without a cache can use the existing explicit detected-note preview once or import notes; loading never silently retranscribes.

Validation: frontend suite 205 passed, 2 optional skipped; production frontend build passed. Three direct-note Python tests and existing replacement regression passed; native note validation test and an earlier native debug build passed. Final native rebuild is pending: Windows denied replacing mana.exe while Mana was open. Bundled Python scripts match current source hashes. Close Mana and rerun the native build before claiming final installation. A one-second local two-note render produced finite, non-silent audio without detection (one-sample resampling tolerance). No full songs generated or models downloaded. Browser visual verification remains unavailable because the earlier browser approval usage gate is unresolved; user acceptance of these new controls is pending.

## Word karaoke accepted — 2026-10-18

User confirms word-by-word karaoke works and explicitly passes it. Transcription can miss/misrecognize words; user accepts Edit / paste as the correction workflow. Defer recognition-quality improvements; do not run more transcription/audio tests or tune models unless requested. Existing playback/seek timing and editable word lyrics accepted.

## Word-by-word karaoke implemented — 2026-10-18

Song Player lyrics support optional per-word start/end/text while keeping legacy line-only lyrics compatible. Native Whisper CLI uses -oj -ml1 -sow for actual word timestamp segments; group up to8 words into readable lines, retain timing gaps, skip music-only symbols, clamp final words to audio duration and retain line fallback for multiword segments. No evenly-spaced guessed timings. Existing Generate/Regenerate lyrics explicitly transcribes the saved vocal/mix locally. Cancel/timeout/temp cleanup preserved; JSON bound16MB.

UI highlights current word, marks sung words and reads live audio clock at20Hz during playback; pause and native seeking update exact position. Word data validates, persists through studio metadata/backups and clips/rebases with excerpts. Edit/paste exports enhanced LRC word start/end markers, preserving gaps; plain LRC still works. Existing line-only songs need Regenerate lyrics once for word highlighting; no song audio regeneration needed.

Validation: actual installed Whisper small.en transcribed one6s saved B clarity sample in4s and returned individual offsets; wording remains an estimate (one extra word recognized). Committed sanitized timestamp fixture tests native parser. Full frontend suite203 passed/2 optional skipped (205 total);5 native lyric tests passed; production frontend and native debug builds passed. Native/TS tests cover timing boundaries, gaps, backward seeks, pause positions, validation fallback, editing, excerpts, metadata persistence and real CLI-shaped offsets. No model downloads/new song generation. Browser UI not checked because prior approval usage gate remains unresolved. User acceptance pending.

## Original Song workflow accepted — 2026-10-18

User confirms the song finishes and explicitly passes the workflow: Original Song → Mana cover → Save. Minor unclear words remain but user accepts them and requests leaving this feature as-is for now. Treat current original generation/clarity guidance, duration-aware lyric planning, full preview/seeking, cover conversion and saving as accepted for this scope. Do not continue vocal tuning, regenerate tests or propose more fixes absent a new user request. Cover Builder and separated Studio menus were previously accepted.

## Duration-aware lyric planning and actual length — 2026-10-18

User reports sung output understandable with some unclear words, but90s ends mid-Verse3. Implemented automatic-lyrics planning BEFORE audio-code generation: installed LM inspire mode returns text/metadata only, then conservative line/word budget uses target duration and requested BPM (90 fallback), reserving intro/outro time. Keep complete opening lines and a closing line under an Outro heading; reject missing lyrics/closing line too long. Then generate codes from fitted lyrics. No post-code lyric edits. Supplied lyrics remain unchanged. Existing code/WAV duration cap, explicit BPM and approved sung guidance3.0 retained. Caption requests brief intro/clear ending within target. Heuristic fitting is not measured singing alignment or guarantee of natural cadence.

Preview shows Requested vs Actual audio lengths using ready project WAV duration, indicates auto-lyric shortening and warns if code/final-audio cap reached (possible cut ending). Generated lyrics remain a plan, not timed proof all words were sung. Flags retained for current draft only; requested/actual durations already persist through original brief/project metadata.

Validation:6 focused Python tests pass, including mocked text-only planning → fitted-lyric code generation ordering, supplied-lyrics preservation, closing-line/line/word budget, duration/BPM regressions. Replayed saved90s sung plan original-1792317727993187200 without models:36lines →15lines, closing line reserved. Frontend production build passed. Native rebuild completed after the user closed Mana; bundled original_song_job.py hash matches source. No actual generation or new audio; end-to-end new LM path/audio ending and UI await acceptance.

## Vocal-mode mismatch found and form retention fixed — 2026-10-18

User resumed unclear-word work. Inspected9 recent numeric original-* app jobs: all instrumental=true, [Instrumental] lyrics, guidance1.0, seed42. Latest original-1792317109315880500 requested/returned90s. These do not exercise approved sung guidance3.0; this does not establish an explanation for every earlier vocal artifact. Form default was Instrumental only and conditional unmount on menu switch discarded vocal/lyrics/prompt choices.

Changed OriginalSongPanel initial mode to With guide singer and now keep the form mounted behind hidden wrapper across menu switches. Player slot only supplied on Original Song to avoid duplicate shared audio refs. Generation panel explicitly states whether output contains instruments only or English guide singing. User can still deliberately choose instrumental; backend1.0/3.0 routing unchanged. Form retained during app session only (no new restart persistence). No model generation or voice repair. Frontend/native builds and four focused generation-routing tests passed. New sung app output and any remaining word-level defects still need actual listening; no claim of complete clarity fix.

## Original preview player immediately visible — 2026-10-18

User screenshot showed ready full preview with only Play preview. Cause: player JSX depended on loaded URL, which was populated only after manual Play. Now mount native audio controls whenever originalDraft exists and automatically load saved preview bytes on ready/return to Original Song. Explicit autoplay flag keeps auto-loading paused; Play/native controls start playback. Native controls expose seek/time/volume without first requiring Play. Loading uses cancellation/token checks; navigation/replacement stops obsolete fetches. No generation or settings changes. Frontend build and native debug build passed; no browser claim (prior gate unresolved).

## Full Original Song preview and seeking — 2026-10-18

User requested full preview because15s often contains only instrumental intro, plus seek slider. Original Song now generates a full-length preview directly using selected10–180s duration; no short-preview prerequisite. Optional15s intro check remains folded away. Native original_song_start no longer rejects previewOnly duration>20; shared validated10–180s limit remains. All previews stay out of auto-discovery. Save this version to library adds the exact ready audio/brief/lyrics to persisted studio metadata without a second generation; requires matching creative settings+requested duration, a full preview, unsaved status and capacity. Latest title applied on save. Saved preview audio remains external; source request retains previewOnly=true, so normal library persistence/backup keeps saved entry but raw discovery does not independently restore it if metadata is lost.

Original Song has full-width native audio controls above the form (play/pause/time/scrub slider/volume); existing audio ref/time/volume/cancellation logic retained. Shared player mounts once per menu; legacy hidden player no longer owns original preview controls. New variation changes seed; explanation that same idea/seed can reproduce rendition. No model-setting changes: accepted lyrical guidance3.0 retained; partial word clarity remains an acknowledged limitation. No new audio generated.

Validation: production frontend build, two focused original-song frontend tests, native original_request_validation test and native debug build passed. No browser verification attempted because previous usage-related browser approval gate unresolved. UI acceptance pending.

## User-approved lyric clarity setting now production — 2026-10-18

User confirmed B-stronger-lyrics has understandable words. Wired only that tested setting into scripts/original_song_job.py: base-model synth guidance_scale3.0 for sung Original Song; instrumentals remain1.0. Preserve original vocal prompt/enrichment, BPM and duration fixes. Four focused tests passed, including lyrical3/instrumental1. No additional audio generated. Accepted evidence: exports/singing/original-word-clarity-ab-2026-10-18/B-stronger-lyrics/original-song.wav. This is guide-vocal intelligibility acceptance, not Mana identity, full-song quality or proof all pitch artifacts are gone.

Native build completed successfully after the user closed Mana. Bundled original_song_job.py SHA256 matches source; accepted lyrical guidance3.0 is included. No frontend change or extra generation.

## Authorized current-vs-clarity comparison — 2026-10-18

User explicitly requested generation of current Original Song and improvement candidate for unclear words. Produced two14.64s stereo48k previews under exports/singing/original-word-clarity-ab-2026-10-18/{A-current,B-stronger-lyrics}/original-song.wav. A uses current production run; B reuses exact A planner codes/lyrics/caption/seed42/bpm92/duration15/model50steps and changes only synth guidance_scale1.0→3.0 (documented base-model CFG support). One LM planning run, two synth renders. Files finite/non-silent; comparison.json records identical conditioning and sole changed setting. No app generation settings changed; B is experimental, not claimed improved before listening. English opening: Stay beside me in the light. These are guide singers, not Mana. Offer A/B once for preference.

## Separate Studio menus — 2026-10-18

User requested UI-only separation after screenshot showed Original Song squeezed beside library/player. Replaced Create dropdown with explicit Original Song, Create Cover, Cover Builder, Song Player, Edit Tracks and Chat Clips menu buttons. Default screen Original Song. Original Song/Create Cover/Edit Tracks/Chat Clips use full-width focused workspace; library and saved-song player are visible only in Song Player (two-column layout). Cover Builder retains accepted full-width editor. Create Cover has a centered form and its own menu. Navigation clears prior playback, preserves existing generation callbacks; no audio/backend/settings changes. Responsive narrow layouts added. Saved libraries retained.

Production frontend build (TypeScript/Vite) and native debug build passed. Browser visual verification was blocked by automatic approval review reporting usage limit; action not executed. Do not claim screenshots or visual acceptance. Do not bypass gate or repeat attempted browser checks while unresolved. Preview harness work/studio-menus-preview.html ready for a later permitted UI check. User has not yet accepted new menus. No generation, separation or new listening requests.

## Current scope: duration and BPM only — 2026-10-18

User explicitly stopped vocal-artifact work due usage (10% remaining). Do not continue vocal repairs, separation, prompting experiments or generate previews. Only requested issues are35s vs15s preview and71 vs92 requested BPM. Existing shipped helper fixes verified: composer tempo line reaches numeric bpm before LM; requested bpm restored in synth plan if planner drifts;5Hz codes capped to requested duration; final saved WAV cannot overrun requested duration. Shorter generator output remains shorter (no silent padding or time stretching); numeric BPM conditioning does not establish measured audible BPM. Source helper and built bundled helper hashes match; latest native build already succeeded.

Strengthened regression recreates the exact35.2s/71BPM failure with mocked CLI output, checks92BPM supplied to both LM and synth,75-code/15s cap before synth and exact15s saved WAV despite35.2s fake renderer output. Four tests passed in0.154s. No actual generation, no vocal code changes, no rebuild needed for test-only edits.

## Local27s repair candidate — 2026-10-18

After emphatic NOW WHAT, made one non-generative DSP repair candidate from existing separated vocal residual. original-direction-preview-2026-10-18/original-song-repair-27s-candidate.wav attenuates estimated vocal upper band above3.5kHz only26.8–27.5s (80% lowpass blend,75ms fades). Applied vocal delta to original mix; did not reconstruct full mix or regenerate. Source unchanged. Verified all PCM samples outside affected0.7s are bit-identical and duration35.2s preserved. This is a local de-essing candidate, not confirmed pitch correction or proven fix. May soften consonants or affect separator leakage. Details repair-27s-candidate.json. No repeated listening question; no model jobs or app code changes. User frustrated by repetition/usage: keep responses concise and no more speculative generations.

## Bounded code audit after usage complaint — 2026-10-18

User explicitly confirms artifact is vocal; do not ask again or request repeated listening. No further audio generation unless explicitly requested. Audited saved first-preview raw ace-request00.wav against original-song.wav: SHA256 identical, stereo48k,35.2s. No application resampling/pitch transform introduced between renderer output and played saved WAV. Installed base-model documented defaults match50steps/guidance1; no evidenced setting error found for vocal squeal. Exact upstream synthesis cause remains unknown; do not claim model corruption, language mismatch or a verified fix. Keep first preview as preferred understandable baseline; later multivariable trials failed. No source changes/new audio in this bounded audit. Avoid speculative changes/generation and repetitive docs/tests.

## Six-second artifact stem diagnostic — 2026-10-18

User asked next. Separated only original first preview24–30s using installed Mega lead/vocal extractor; no new song generation or full-song separation. Saved exports/singing/original-direction-preview-2026-10-18/issue-27s-stems/{source-24-30s.wav,lead-extracted.wav,backing-extracted.wav,lead-vocal.wav,all-vocals.wav,instruments.wav,diagnostic.json}. PCM listening files share gain0.94935; all6s finite stereo44.1k. Reported artifact at27s = excerpt3s. Separation is estimated and may leak/create artifacts; ask user whether reported squeal is in vocal or instruments before repair. Source remains unchanged; production code unchanged.

Diagnostic initially stalled during librosa import because Numba tried unwritable cache/temp locations under sandbox. Stopped only owned diagnostic python processes, traced the stack, reran successfully with NUMBA_CACHE_DIR set to resolved work/numba-cache. Reuse this cache setting for local audio diagnostics. CUDA extraction itself completed normally after cache fix. No downloads or additional generation.


## Restore first-preview vocal baseline — 2026-10-18

User clarified first35.2s preview was understandable apart from random high-pitched parts near27s; later plain/caption-locked trials worsened intelligibility. User agreed to return to first preview and asked next. Reverted speculative plain-midrange/no-harmonies prompt and use_cot_caption=false; restored original expressive female guide direction and LM enrichment. prepare_render_plan now preserves the planner caption that conditioned its audio codes rather than overwriting caption afterward. Keep independent duration/code cap and explicit BPM fixes. Four focused tests passed, including caption/code consistency. No new audio generated.

Saved mixed-audio STFT summary artifact-27s-analysis.json in original-direction-preview-2026-10-18: high-frequency energy bursts around26–27s, but mixture cannot establish voice vs instrument or exact cause. No claim that artifact is fixed. Existing24–30s excerpt remains diagnostic baseline. Do not switch models or rerun whole songs based on failed multivariable auditions. User original preview remains preferred baseline, with high-pitched sections unapproved.


## Caption-lock audition ready; native build completed — 2026-10-18

User closed Mana. Native cargo build now succeeded; bundled original_song_job.py hash matches source. One actual caption-locked short preview generated in exports/singing/original-caption-locked-preview-2026-10-18, reusing the previous plain-vocal test's prompt, English verse, seed42, requested15s and92BPM; caption lock is the changed condition. Output10.4s stereo48k finite/non-silent. Verified raw planner caption equals original request (lock actually honored), synth caption and supplied lyrics match, renderer BPM92. Actual measured musical tempo/intelligibility are not established by metadata. No full song/Mana conversion. Offer this clip for user vocal-clarity review; prior plain-vocal preview failed as unintelligible. Do not claim audible fix before acceptance.


## Guide-vocal clarity failure and caption-lock fix — 2026-10-18

User rejected the14.64s plain-vocal preview as unintelligible/apparently another language. Intended lyrics and vocal_language were English; do not treat metadata as intelligible-singing evidence. No original vocal has passed quality review. User said "next"; investigated existing files/settings only, no generation.

Found actual conditioning mismatch: saved LM plan rewrote the single-voice caption into layered harmonies/glockenspiel, generated codes for that caption, while our post-plan correction restored the original caption only for synth. Added native use_cot_caption=false in build_request so the installed LM locks caption before code generation (documented in installed docs/ARCHITECTURE.md and implemented pipeline-lm.cpp caption lock). Keep duration/BPM safety and raw planner evidence. Four focused tests pass, including caption-lock reaching the CLI request. Fix addresses a proven instruction mismatch; vocal clarity cause and audible improvement remain unconfirmed until a new user-reviewed test. Do not claim quality fixed or generate multiple candidates.


## Plain guide-vocal control test and generation fixes — 2026-10-18

After user asked "what now?", implemented scripts/original_song_job.py fixes: exact composer Tempo line maps to numeric native bpm; vocal direction defaults to one plain midrange singer without layered harmonies/falsetto/ad-libs. Keep requested caption/supplied lyrics/duration/BPM in synth plan; retain unmodified planner JSON as ace-planner-original.json. Limit5Hz audio codes to floor(duration*5) before synth and cap final WAV as fallback (20ms tail fade only if truncated). This limits preview duration; it does not guarantee a complete cadence or fix singing artifacts. External ACE installation untouched.

Four focused Python tests passed, including mocked end-to-end overlong WAV handling and raw-plan evidence retention. One actual controlled15s preview produced14.64s stereo48k finite/non-silent output with73 codes and renderer bpm92; supplied short verse retained. Saved exports/singing/original-plain-vocal-preview-2026-10-18/{request.json,ace-request.json,ace-planner-original.json,ace-request0.json,result.json,original-song.wav}. Guide singer only; no full song or Mana conversion. This changes multiple conditions, so it is a practical controlled audition rather than proof of which condition caused the earlier squeal. Audible improvement/user acceptance pending; do not regenerate without listening review. Render metadata BPM is not an independent measured-tempo verification.

Native rebuild compiled the code but failed replacing target/debug/mana.exe with Access denied while Mana was open. Do not kill app; finish native build after user closes Mana. No frontend changes/build needed this pass. Prior original fixture at27s remains failed.


User located the original guide-vocal high-pitched artifact near27s. Saved an unchanged24–30s excerpt at exports/singing/original-direction-preview-2026-10-18/vocal-issue-24-30s.wav (issue near excerpt0:03). No new generation, filtering or pitch change; exact cause remains unconfirmed.

## Original guide vocal failed listening review — 2026-10-18

User reports parts of original-direction-preview-2026-10-18 become a high-pitched sound. Treat guide-vocal quality as failed, not approved; do not make a full song or Mana conversion from it. Exact affected timestamps requested, pending. This is ACE-Step guide audio before Seed-VC, so do not alter the accepted Mana conversion/melody pipeline in response.

Read-only inspection: generated planner caption adds layered vocal harmonies and expressive ad-libs; possible contributor, not established cause. Near-full-scale samples only0.0011%, which does not establish broad clipping as the cause. Cannot diagnose exact audible artifact without the affected span. No new generation. Next controlled audition should use a short supplied verse, one plain midrange singer and no harmonies/ad-libs; make no claim this fixes it until user listens.

Duration investigation: LM produced176 audio codes at5Hz, exactly matching35.2s output despite15s metadata. Installed read-only pipeline-lm.cpp allows duration*5+100 tokens; suggests preview code-budget overrun, independent of vocal artifact. Tempo currently exists only in prose (native BPM field unset); installed docs support explicit bpm. These are identified integration issues to address separately before further costly generation.


## First new-direction listening test — 2026-10-18

User authorized one original-song preview. Ran production scripts/original_song_job.py once using the actual composeOriginalPrompt/validateOriginalBrief helpers: cozy hopeful quiet evening; warm/hopeful mood; warm piano, fingerpicked guitar, soft strings; requested92 BPM; verse/chorus structure; gentle-piano style; guide singer; automatic English lyrics; seed42; requested15 seconds. Saved exports/singing/original-direction-preview-2026-10-18/{request.json,ace-request.json,ace-request0.json,result.json,original-song.wav}. Preview-only, not a saved library song; no Mana conversion or full-song job.

Job succeeded; WAV finite/non-silent stereo48k, actual35.2 seconds (requested15). Planner returned71 BPM (requested92) and a much longer lyric/section plan than the request, with daytime/nature lyrics despite the quiet-evening idea. These are concrete prompt-adherence/duration issues; do not mark original prompting complete. No audible quality/user acceptance yet. Offer this existing output for listening; do not regenerate automatically. Next targeted work should investigate planner duration/audio-code length and explicit tempo control in the installed CLI, preserving its read-only installation and keeping short test usage low. No code changes/build required for this generation-only test.


## Original-song prompting controls — 2026-10-18

Cover Builder unified layout is user accepted ("perfect"); user moved back to unfinished original-song prompting. OriginalSongPanel now groups song idea/style/vocals/lyrics, optional musical direction (mood, featured instruments, tempo 40–240 whole BPM or Auto, song structure), and preview/full-song actions. The combined prompt is inspectable and capped at the existing 2000 characters; directions become part of the actual brief.prompt, so native requests, existing metadata/discovery/backups and preview fingerprints retain them without a schema/runtime change. Changing directions invalidates full-song preview matching; title/duration retain existing behavior. Style presets still add their existing palette in the generator. These are musical requests, not guaranteed exact tempo/instrument/section control.

No model jobs/audio generation ran. Existing saved fixtures inspected: original-generator-audition/request00.wav (14.24s instrumental), original-lyrical-production-check/original-song.wav (14.24s guide singer with supplied original lyrics), original-full-production-check/original-song.wav (60s instrumental), all stereo48k. Audio quality and new prompt adherence remain unapproved; offer the two short existing samples first. They predate the new controls and do not validate new-direction audio quality.

Verification: two focused original-song tests passed (request composition/fingerprint invalidation, length/tempo validation, saved prompt retention and prior backup compatibility). Browser mocked callback verified actual composed brief, full-song unlock on matching preview, lock on tempo/vocal changes, invalid-tempo block and lyrics visibility. No live generation invoked. Frontend and native debug builds passed. Screenshot: exports/singing/original-song-prompt-controls-2026-10-18.png. New original-song UI acceptance pending.


## Unified editor toolbar — 2026-10-18

All Cover Builder controls now live inside the music editor. The top project row contains the cover name, New draft and Save cover to library; the next row groups Undo/Redo and Add vocal/instrument/backing voice. Playback groups Play/Stop, cursor time, snap/zoom and master volume. Clip actions stay together, and editor help is collapsed by default. Project setup disclosure and external bottom save/volume bar are removed. Processing status/details and Stop processing are inside the editor. Empty projects retain the same toolbar and an add-track prompt.

Verified in the browser fixture: title edit, Undo/Redo, New draft and undo restoration, empty-state vocal availability, five restored lanes, master volume within editor, no Cover Builder buttons outside editor. Production frontend and native debug builds passed. No audio generation/model jobs. Previous full test result remains 200 passed / 2 optional skipped; not rerun for this reversible layout change. Screenshot: exports/singing/cover-builder-unified-toolbar-2026-10-18.png. User acceptance pending.


## Mixer-only track controls — 2026-10-18

The right inspector is removed. Each lane has source/target instrument dropdowns, Convert, collapsible pitch/extra note hold, Mana voice for vocal tracks, and Restore where applicable on its left header. Convert prepares a candidate; Listen and Use conversion explicitly audition/apply it. Vocal-to-instrument conversion retains the vocal and adds an instrument track. Choosing settings alone does not start processing.

Track tools opens exact clip trimming, naming, offset, source auditions, harmony/backing sections and advanced conversion tools inline below that track, within the same mixer scroll area. Direct full-mix Play, cursor, mute/solo and volume behavior are preserved. No right menu or separate inspector scroll panel remains.

Validation: production frontend and native debug builds passed. Browser fixture verified target selection, inline tools expansion/collapse and absence of the inspector. Existing saved audio was reused; no model/conversion jobs or full-song regeneration ran. Previous full regression result remains 200 passed / 2 optional skipped; not rerun for this layout change. Screenshot: exports/singing/cover-builder-inline-controls-2026-10-18.png. Native build completed; user has not yet accepted this new layout in Mana.


## 2026-10-11 — Finished-cover excerpt extraction

Implemented frame-aligned native WAV slicing with range checks, safe generated paths, separate excerpt files and a blocking-worker task. Pool controls load the result into the existing audition/approval flow. Tests cover exact audio frames, truncated WAVs and invalid ranges. No voice model or conversion settings changed.

## 2026-10-11 — Studio accepted; compact song pool

User passed studio tests 1–4 and requested a denser pool for larger collections. Added title/alias search, compact artwork rows, expandable aliases, enabled counts and accessible enable/preview/remove icon buttons with native tooltips. Existing approval, playback and persistence paths remain in use. Singing-quality tuning remains deferred.

## 2026-10-11 — Music Studio stage 1

Replaced the narrow cover drawer with a full-size pastel main view, keeping ChatPanel mounted to preserve chat state. Added nested studio project metadata to existing initiative storage/backups, bounded resized JPEG artwork, safe completed-cover discovery, request metadata for new jobs, and WAV-header duration inspection. The center player owns cancelable WAV loading/Blob cleanup and shared preview occupancy; mix/vocal/instrument selection, seeking, pause/stop and volume are available. Returning to chat pauses media but retains forms and permits the existing conversion job to complete. Deferred distortion and trembling work remains untouched. Browser checks at 1280×720 and 820×560 found and fixed a small-window grid overlap; user acceptance of desktop playback/artwork/conversion remains pending.

## 2026-10-11 — Pastel Music Studio plan agreed

The user confirmed whole-song conversion works but reported high-note distortion. They chose to defer singing-quality tuning and agreed to a full-size, music-player-style studio in Mana's pastel colors. Recorded the library/player layout, album artwork, cover workflow, reviewed chat excerpts without reconversion, saved project settings, export, and later instrument recreation/original generation in [MUSIC_STUDIO_PLAN.md](MUSIC_STUDIO_PLAN.md). This step updates documentation only; no studio implementation was requested yet.

## 2026-10-11 — Whole-song conversion

Added explicit whole-song mode through the Songs UI, native singing job arguments and Python decoding (`offset=0`, no duration crop). Existing Seed-VC chunking handles the longer guide. Complete-vocal outputs are checked for duration and padded only for sub-second tail differences before remix. Demucs stem/model references are released before conversion to reduce concurrent memory use. Long covers can be previewed without becoming eligible for the short chat pool; preview reads are capped at 256 MB. Tested a repeated real-vocal guide of 61.25 seconds with deliberately conflicting start/length inputs: complete output duration passed. Build and 55 native tests passed. No singing quality defaults were changed.

## 2026-10-11 — Conversion stability audition

The user preferred the gentler-pitch cover but still heard trembling. Prepared paired fixed-seed guidance 0.7/0.4 auditions while retaining 60 steps, guide smoothing, Default 2 and quieter backing. The shared Python job accepts optional bounded guidance and seed arguments for offline experiments; UI defaults and approved pool audio are unchanged. Listening quality and voice-identity tradeoffs remain pending.

## 2026-10-11 — Trembling diagnostic and conservative F0 audition

The user found the 60-step cover slightly better but still shaky. Prepared an optional guide-only F0 smoother, preserving source audio, silence and large note boundaries. Synthetic checks retained vibrato and reduced rapid jitter; the actual guide changed minimally and converted-pitch metrics showed no stability improvement. Kept a separate baseline/candidate audition and recorded this negative result instead of replacing approved clips. Production still uses no smoothing. Further timbre/conversion investigation remains open.

## 2026-10-11 — Cover quality comparison

Following successful song-pool manual testing, the user reported that cover singing needs refinement. Prepared matched-RMS guide/vocal/mix comparisons for the latest twelve-second cover, plus a 60-step Seed-VC candidate with the same Default 2 reference and pitch settings. Outputs are finite, audible and unclipped; perceptual quality and separation fidelity remain listening questions. No approved pool audio or production quality default was replaced. `singing_job.py` accepts an optional bounded offline diffusion-step setting, defaulting to the existing 30 steps.

## 2026-10-11 — Song pool and grounded named requests

The user approved the current-reference ten-second sung cover and requested additional songs plus named selection. More → Songs extends the supplied-guide converter with a reviewed short-song pool, case/punctuation-normalized titles and aliases, enable/remove controls and backing gain. Pool metadata lives inside musical initiative state, with backward-compatible backup migration. Generated audio stays external. Unknown titles offer available entries instead of invented performances. Original songwriting and acoustic instrument recreation remain future scope; the speech-derived lyric audition did not pass listening review. See SONGS.md for acceptance checks.

Started 2026-10-09. Backfilled from current project documentation, available session
evidence and Git. This records decisions and verification, not every tool call or
a complete historical audit. Older details without reliable dates are grouped rather
than assigned invented timestamps. No legacy data was migrated by writing this log.

## 2026-10-10 — Four voice delivery selections accepted

User confirmed revised cheerful and gentle both passed. Accepted selections are the current configured main reference for default, the longer thoughtful clip, and revised combined cheerful/gentle files. Updated review manifest with delivery approval while retaining unverified transcript status. No active settings or audio changed. Next runtime work is independent Japanese reference/English reply language support, verified per-preset transcripts and selectable presets.

## 2026-10-10 — User-directed reference revisions

User rejected the rebuilt default because of remaining BGM and explicitly chose the main reference currently configured in Mana. Rejected the longer cheerful delivery; requested earlier audition-cheerful followed by audition-default. Passed the longer thoughtful. Requested earlier audition-gentle followed by audition-thoughtful; clarified via question that this combination belongs to Gentle.

Created ignored exports/voice-review/revised-references with cheerful (8.443 s) and gentle (8.461 s), each with one 250 ms joining pause. Source samples/order preserved; no extra denoising, gain or pitch change. Duration, finite samples and non-clipping checks passed. Previous files and active settings are unchanged. The new combinations need listening/transcript checks; thoughtful remains the passed longer clip. Selection provenance is recorded in manifest.json.

## 2026-10-10 — Approved styles and longer reference candidates

User approved the short style auditions and the approximately eight-second target. Prepared exports/voice-review/references-8s: default 8.136 seconds, cheerful 7.680, thoughtful 8.100 and gentle 8.289. The earlier short audition manifest records style approval separately from unverified transcripts.

Default was reconstructed from the original Fight! MP3 using the same team-play phrase. Measurement found about 3.86% of samples above 0.999 in the existing main_reference.wav, consistent with prior clipping; attenuation cannot restore that waveform. Its original MP3 segment had no such clipping. Kept a byte-preserved previous reference for comparison; the active setting/file remains untouched. Automatic Japanese transcription of the rebuilt default matches the user's corrected wording.

Cheerful/thoughtful candidates are single continuous excerpts from the Bike Ride source at offsets 152.38–160.06 and 311.96–320.06 seconds, with Demucs vocal separation. Gentle uses six complete caring phrases (014/268/048/107/155/159) with 250 ms gaps because a confidently gentle continuous passage was not established. New excerpts/additions need listening comparison; draft ASR has errors and does not certify speaker identity or expression. Originals are available for assessing separation artifacts.

Level-matched candidates toward RMS 0.1 with a 0.95 peak cap; no pitch shifting/time stretching or extra denoising. All candidates measured 7–9 seconds and zero full-scale clipped samples; peaks below 0.57. Source hashes remain unchanged. This is review/export work, not runtime preset installation. Japanese reference-language control, user-verified transcripts and a selectable preset interface remain the next runtime step.

## 2026-10-10 — Voice collection triage and corrected performance feedback

User clarified that slow conversion occurred while ComfyUI was running; after restart a ten-second song generated quickly enough. Generation speed is currently acceptable, so optimization remains optional rather than a reported standalone failure. Chat acoustic singing preference is light guitar or piano accompaniment.

Inspected the supplied Downloads/Yuuki Voice folder: six MP3 sources plus 269 stereo 44.1 kHz WAV cuts, totaling 229.4 seconds. Every WAV cut is below the current GPT-SoVITS 3–10 second reference range (0.221–2.691 seconds). All have roughly 0.1 RMS, suggesting prior normalization; none showed measured full-scale clipping or byte-identical duplicates. These measurements do not establish freedom from background music, artifacts or mixed speakers.

Prepared ignored exports/voice-review with a CSV/JSON catalogue, unchanged copies grouped by provisional styles/content, local Japanese Whisper-small draft transcripts, longer-source review excerpts and four 3.787–4.424 second audition references. Provisional counts: cheerful 43, thoughtful 38, gentle 18, neutral 20, names 31, battle context 43 and reactions/unclear 76. Style labels are based on draft phrase content and acoustic triage, not listening-certified emotional delivery or identity. Short-clip ASR errors/repetitions remain explicitly unverified. Four auditions join only a few complete matching phrases with 250 ms gaps; no denoising/pitch/gain change and no runtime adoption. A single naturally continuous phrase remains preferable when available. Current user-approved reference remains the baseline.

Verified all 269 source hashes remain unchanged, all categorized copies match, and audition WAVs meet duration/finite-sample/non-clipping bounds. Original audio stayed in Downloads; no audio upload. Cached multilingual Whisper-small was used locally, with CUDA for short-clip batches where memory was available. Review needs human listening before final labels/transcripts or cleanup. Cleanup should be selective and compared against originals; training utterances stay separate rather than one WAV per category. Reference/reply language controls remain the next runtime implementation task.

## 2026-10-10 — Custom voice and singing manual acceptance; next direction

User confirmed all four manual checks passed. Five-second singing conversion feels slow. Correcting the main reference transcript improved custom speech; the earlier exported speech sample sounded sleepy. User liked the generated guide backing mix. The confirmed romanized transcript is: “Chiimu purei wa tokui na hou da yo. Shinrai dekiru minna to issho ni nanika o suru no tte sugoku tanoshii shi ne.” This supersedes the automatically guessed English reference transcript for future tuning; do not overwrite the user's runtime settings while documenting it.

Inspection found `prompt_lang` and `text_lang` both hardcoded to English. Next priority is independent Japanese reference / English reply language controls and a verified Japanese-script transcript. Singing currently launches a fresh Python process, reloads separation/conversion models, forces CPU and uses 30 diffusion steps. Warm workers, reference/stem/result caching, measured preview/final quality presets and a VRAM-aware GPU option are proposed, not yet implemented or benchmarked.

User requested two singing surfaces: short occasional humming/acoustic singing in chat, including short renditions of requested songs; and a separate studio for prompt-based original songs or uploaded-song covers with vocals extracted and instrumentation regenerated toward Mana's style. Studio should offer anime-style short arrangements and full-length versions. Chat spontaneity should be explicitly enabled, infrequent and interruptible, with cached approved motifs for responsive playback and no singing over microphone capture or other audio. Voice-only versus light acoustic accompaniment remains a preference to resolve; retain the user's word “acoustic” rather than silently choosing one.

Voice identity plan: a stable default reference, deliberate expression presets from the same speaker, fixed model versions and comparison phrases, then optional dedicated Mana fine-tuning with clean consistent recordings. Speech and singing may need separately tuned models tied to the same voice identity. Pitch/effects alone do not establish a unique speaker identity. Prompt music generation and arrangement changes need a music backend beyond GPT-SoVITS/Seed-VC; the installed ACE-Step setup is a candidate to benchmark, not a verified full-song integration. No new runtime/code change in this acceptance/planning update.

## 2026-10-10 — GPT-SoVITS speech and supplied-guide singing

User chose the existing GPT-SoVITS setup and singing to a supplied guide, then supplied the soundtrack MP3 in Downloads. Inspected local APIs and selected the existing main_reference.wav plus v2 pretrained weights for speech. The draft reference transcript comes from automatic transcription and has not been user-verified. No training or original song composition was performed.

Integrated an owned hidden CPU service, loopback HTTP WAV generation, selectable custom voice, preview, shared preferences, cancellation and approximate audio-energy mouth animation. Generation keeps hands-free in its playback-launch phase until real audio starts. Found and corrected two integration hazards: a full stdout pipe can prevent polling completion, so WAV base64 responses use bounded temporary files; Windows cp1252 logs caused GPT-SoVITS to return silent WAVs after a Unicode print failure, so Python starts with UTF-8 and playback rejects silent samples.

The supplied file includes backing music. Installed Demucs 4.1.0 in a project-local venv inheriting Seed-VC packages, copied Seed-VC sources into ignored project data, and used the same reference for F0-conditioned conversion. Separation and conversion run in a single owned Python process so Stop cannot leave a child conversion process behind. Source files stay unchanged; stems, converted vocals, backing remix and logs are exported. First run downloads weights. CPU conversion is bounded to a selected 1–60 second segment and a 30-minute UI timeout.

Verification: 151 frontend checks passed with two optional live checks skipped; 55 Rust checks passed; frontend build and cargo check passed. Tests cover backup defaults/canonical validation, WAV bounds, silence mouth rest, cancellation during custom launch, and large result-file cleanup. Actual CPU speech produced 5.3 seconds of non-silent 32 kHz audio; native proxy returned 310,672 base64 characters without error. The first segment at offset ten seconds completed technically but its separated vocal was nearly silent, so it was not accepted as a meaningful singing test. Analyzed the 19.87-second guide and selected five seconds starting at one second (separated vocal RMS about 0.14). This vocal segment produced 44.1 kHz converted vocal and backing mix. Added a near-silent vocal guard before conversion and verified that the ten-second segment is rejected. An initial vocal render clipped about 4.4% of samples at PCM encoding; intercepted upstream WAV saving to normalize before encoding, then matched the guide vocal RMS for the backing remix. Final vocal and mix each measured 4.992 seconds, peak at most 0.98 and zero samples above 0.999. Model similarity, music quality and live custom hands-free still require user listening/acceptance. The reference speech, isolated guide and converted audio are available under ignored exports for comparison. Build retains the existing large-chunk advisory.

## 2026-10-10 — Future icon-button enhancement

User requested a future switch from word-heavy buttons to icons, with tooltips. Added a deferred
V1.x interface-polish checklist to the roadmap: consistent recognizable icons, hover/focus tooltips,
accessible action names and clear state indicators. Text can remain where an icon would be ambiguous.
Documentation only; no buttons converted in this update.

## 2026-10-10 — Hands-free manual acceptance complete

User confirmed repaired test 4 passed, completing the earlier tests 1–3. Screenshot shows
“No speech detected” and the hands-free session stopped with background fan noise; earlier sound-caption
chat entries remain historical messages. This accepts all four manual foundation checks, not all possible
noise environments. The repeated stop notice visible in the screenshot remains a minor UI polish item.
No code changed in this acceptance update.

## 2026-10-10 — Hands-free background noise repair

User confirmed loop tests 1, 2 and 3 passed (automatic send, reply/resume, Stop). Test 4 could
not pass with fan/background audio: Whisper produced [Music] and [XBOX SOUND], sent into chat.
User currently has no headphones. Added 700 ms initial background calibration, requiring signal
above 2.5 times the measured floor (minimum RMS threshold unchanged). UI asks the user to wait
briefly during calibration. Caption-only bracketed/parenthesized noise and musical symbols are
blocked before automatic send, stopping the loop with feedback. Ordinary speech mentioning music
remains allowed. This is heuristic noise handling; real voice-like background or hallucinated plain
words can still fool it. Build passes; 148 frontend tests pass, 2 optional live tests skipped.
Retest background-only stop and spoken greeting above the fan is pending. Earlier noisy messages
are left untouched as chat history. No native or model change.

## 2026-10-10 — Hands-free voice loop

User authorized explicit hands-free mode. Start requires ready chat, available audible voice and no current
draft/image/review/busy microphone. Whisper input uses amplitude-based SpeechEndpoint: 300 ms sustained
signal, 1.2 s quiet endpoint, 8 s no-voice timeout, existing 15 s maximum capture. This is heuristic pause
detection, not a learned VAD. Transcripts automatically call the normal chat send path; the current assistant
ID baseline prevents replaying history. Chat waits for a new completed assistant reply, starts speech,
then resumes capture after playback with a 700 ms cooldown. Standard automatic speech is suppressed for
the session to avoid double playback; saved automatic preference is unchanged. Stop cancels capture/CLI,
playback and a pending session reply. Hidden app/model loss/errors stop the loop. Session is never persisted.
Voice input review remains the default outside hands-free; failures to send preserve transcript for review.

Production build and frontend tests pass (147 passed, 2 optional live tests skipped). Endpoint tests cover
pause, sustained voice, short noise, silence and continuous speech; existing cancellation tests remain.
No native code change. Full live loop/playback feedback/Stop acceptance is pending; no real microphone
or synthesized endless conversation was initiated by the agent.

## 2026-10-10 — Voice input layout polish

User authorized de-crowding the growing voice/image controls. Added compact voice-input toolbar with
collapsed-by-default recognizer/language/path setup, full-width transcription review and bounded scrolling
for expanded settings/review. Record/Transcribe/Cancel stay accessible while setup is collapsed; errors
remain visible. Avatar comparison toggle appears only while an image is attached. Whisper capture
provides a 100 ms display timer and RMS-derived input meter using audio already captured for transcription;
no additional recording or persistence. Meter clears outside recording, capped timer shows 15 seconds;
this is signal level, not voice detection or transcription confidence. Windows recognition has no input meter.

Production build passes; 146 frontend tests passed, 2 optional live tests skipped. Existing cancellation test
updated for the additional meter effect; meaningful signal tests cover silence, invalid samples and clipping.
No native behavior changed. User subsequently confirmed all four voice-input polish checks passed. Screenshot shows the compact collapsed toolbar and restored chat space; timer/meter and review checks are accepted based on the user report.

## 2026-10-10 — Whisper live recognition confirmed

User reports accurate real-microphone transcription. Screenshots show “Hello Mana, how are you today?”
and “My name is Aishi” correctly in review, with the first greeting subsequently visible in chat.
This confirms microphone permissions/capture, local recognition for those phrases and review-to-chat use.
Record this as successful live phrase recognition, not a measured general accuracy rate. Cancellation,
silence handling and the automatic 15-second limit remain covered by implementation/automated checks
rather than a reported complete manual test set. No code changed for this acceptance update.

## 2026-10-10 — Local Whisper transcription

Windows name tuning still misheard live Hello Mana as All were with uncertain alternatives. User authorized a stronger local transcription model. Installed whisper.cpp CPU x64 release b5454 (CLI version 1.9.5) and ggml-small.en.bin (487,614,201 bytes) under ignored data/whisper; model SHA256 verified against publisher metadata: c6138d6d58ecc8322097e0f987c32f1be8bb0a18532a3f88f734d1bbf9c41e5d.

Added explicit WebView microphone capture with permission handling, 15-second cap, 16 kHz mono WAV encoding and silence check. Native Whisper owns one hidden CPU CLI process, a 180-second inference timeout and temporary input/output deletion through session Drop. Normal app exit cleans up; hard crashes can leave temp files. Cancel while permission/launch is pending invalidates late results and closes streams. Review uses the existing edit/add/discard flow; Windows remains a selectable fallback. Whisper paths persist as mana.whisper.v1 and old backups gain default paths; audio/runtime/model are excluded from backup. Installed English model is not automatic language detection or voice training.

Synthetic 3.4-second TTS WAV produced Hello Mana How are you today? in about five seconds on CPU, both console and production-style output-txt paths checked; smoke files deleted. No live microphone was opened during agent checks. Build passes with existing nonfatal chunk-size advisory; frontend 145 pass, 2 optional live tests skipped; Rust 53 pass. Tests cover WAV format/resampling/clipping/silence, old backup compatibility, cancellation during pending microphone permission and session temp cleanup. Real microphone accuracy, permissions and record/transcribe/cancel UI acceptance pending.

## 2026-10-10 — Dictation names and review improvements

User tested live capture successfully but reported Mana becoming Mantle and Hello becoming Pedal.
This confirms capture-to-draft, not recognition accuracy or the cause of errors. User authorized tuning.
Added a companion-name/greeting grammar alongside unrestricted dictation, using configured character/user
names sent as bounded JSON data. No global replacements or automatic corrections. Native result includes
confidence and up to four alternatives. Frontend keeps recognition in an editable review box; Add to draft
is explicit and Send is blocked until review is accepted/discarded. Scores are not accuracy percentages.
This grammar primarily assists isolated names and greetings; arbitrary speech may still struggle.
Synthetic in-memory “Hello Mana” tested through the production helper with its microphone input replaced
by a WAV stream yielded exact “Hello Mana”, confidence 0.985, no competing alternative. No microphone
opened or audio file saved by the check. Build passes, 142 frontend tests passed (2 live tests skipped),
49 Rust tests passed. Live retest needed for names, ordinary sentences, alternatives and discard.

## 2026-10-10 — Microphone draft input (manual acceptance deferred)

User authorized implementation but cannot test the microphone currently. Added local Windows System.Speech dictation using a hidden owned PowerShell helper; installed recognizers enumerate without listening. Explicit Microphone starts one-phrase recognition from the default device; Cancel discards pending results and kills the helper. Recognition appends to the current draft, preserving edits made while listening; Send remains manual. Native polling enforces a 30-second wall limit and process cleanup on exit, frontend cleanup on unmount. Speech playback is gated while listening. No audio storage or new backup keys; language is session-only.

Read-only inventory found MS-1033-80-DESK (en-US). Synthetic speech generated into an in-memory WAV and transcribed through installed dictation yielded “Hello world” (first phrase); no microphone or speaker used and no audio file created. Frontend tests cover validation, preserving typed text and cancellation during pending launch; native tests cover input validation and idle stop. Real microphone permissions, accuracy and device cancellation remain unverified. Do not mark manual tests passed. Build succeeds with a nonfatal Vite chunk-size advisory; 141 frontend tests pass, 2 optional live tests skipped; 48 Rust tests pass.

## 2026-10-10 — Avatar comparison manual acceptance

User confirmed repaired tests 1, 2 and 4 passed, alongside the prior comparison-off test 3.
Screenshots show tentative resemblance for Mana artwork, the glasses difference, hair/clothing
comparison for the cardigan character, and headset/clothing differences for the dark-uniform character.
All four manual checks are accepted for the avatar-reference foundation. This does not establish
perfect visual accuracy or verified identity. Remaining tuning examples: the X hair clip is called
a forehead mark, and a plain white background is called a room. These are recorded limitations,
not reasons to undo the accepted reference feature. No code changed for this acceptance update.

## 2026-10-10 — Avatar comparison acceptance failures and prompt repair

User reports only test 3 (comparison off) passed. Test 1 falsely called the attached character Aishi;
test 2 discussed the book without appearance differences; test 4 omitted glasses and invented prior reading.
The screenshots do not establish whether the underlying vision report compared the reference accurately.
Code review confirms the reference argument reaches vision; there was no required comparison format or
comparison-specific final chat instruction. Vision now requests five nonempty sections: Attachment,
Avatar reference, Similarities, Differences, Resemblance, explicitly checking glasses and headset ornaments.
Incomplete reports fail visibly and preserve the attachment instead of silently accepting description-only output.
A marked comparison report adds final chat guidance after brief style: include resemblance plus concrete
comparison evidence, never infer Aishi identity or invent previous activities. These are model instructions,
not a guarantee of visual accuracy or compliance. Build passes; frontend 139 passed, 2 optional live tests
skipped. Retest 1, 2 and 4 remains pending; no live two-image inference was run in this repair.

## 2026-10-10 — Current avatar reference

User requested avatar reference next. Added avatarReference.ts to composite current wardrobe layers with neutral eyes/mouth on white at 640 pixels maximum. Chat checkbox defaults on for the session; missing avatar disables it. Attachment remains first in the two-image vision request, reference second. Comparison asks for similarities/differences and separates headset decorations from anatomy; it cannot prove identity or authorship. Current avatar is regenerated on inspection, not stored as a library entry or affected by stage zoom/blinks/speech. Comparison reports are retained with ordinary image descriptions. Production build and frontend tests pass; manual two-image model acceptance remains pending.

## 2026-10-10 — Saved image attachments

User accepted local image persistence as the next V1.x item after confirming inline test 2 passed.
Prepared JPEGs now live in SQLite app_state under mana.images.v1, included in validated JSON backups.
Image reports reference deduplicated pixels by ID; chat and archives show thumbnails. Use image again
attaches the stored copy for fresh vision inspection. More → Saved images provides search and explicit
deletion, preserving descriptions and earlier backup copies. Images are saved after successful vision
inspection and flushed before handing the report to chat. Aborted inspection retains the composer attachment.
A stop during the persistence flush can leave an unlinked library image, which can be deleted explicitly.
Limits are 100 images and 8 MB encoded JPEG data; originals are resized to 1280 pixels maximum.
No automatic pruning, identity recognition or direct pixel input to the chat model is introduced.
Older backups default to an empty image library; older reports and review-panel text remain description-only.

Validation: production build passes; frontend 136 passed with 2 optional live tests skipped; Rust 46 passed,
including SQLite reopen and pixel deletion preserving chat links. User confirmed manual desktop tests 1–4 passed: restart retains the thumbnail; Use image again
performs fresh inspection; backup/restore retains pixels; deleting pixels preserves descriptions.
Screenshots show the library dropping from one image to zero and restore preview finding one
image in the backup. Identity recognition remains unverified: Mana describes the library scene
but remains uncertain after the user identifies the character as Mana. Headset ears are still
sometimes described as anatomical cat ears; this acceptance covers persistence, not visual accuracy.

## 2026-10-10 — Current image scene grounding

User passed inline attachment tests 1, 3 and 4. Image-only test 2 failed: the stored
vision report correctly described a brown-haired character in a wedding dress by a
stone church with petals, but the chat reply described the prior controller/game image.
The earlier gaming-image reply also falsely identified the character as Aishi and
invented “our game.” Self-recognition is still unverified; filename influence is possible,
not established as the sole cause.

Fresh attached-image requests now send only the latest user image turn, omitting earlier
image/chat guesses. App context keeps identity/current mood/clock but omits unrelated
work, goals, memory and narrative evidence. Filenames remain in stored UI metadata but
are excluded from model image context. A final grounding instruction prioritizes current
description and forbids unconfirmed person/self identity or shared-game claims. Both
initial and corrective requests use this focus. Normal text follow-ups retain history;
cross-image comparisons are not a verified feature of this focused path.

Validation: production build and 134 frontend tests passed (two live-model tests skipped).
Regression uses the gaming→wedding sequence and checks the old scene/filename are absent
without changing stored history. Native code unchanged. User reported manual re-test #2
passed: image-only wedding submission now describes brown hair, purple bow, white lace
dress, pink blossoms and arched windows. A subsequent image-only submission describes
a character beside a robot in a futuristic workshop rather than carrying over the wedding
scene. All four inline-attachment checks are now user-passed. Fine detail interpretation
(such as decorative versus anatomical cat ears) remains a tuning limitation.
Pixel retention is future work, not added here;
current restart retention remains question/description only.

## 2026-10-09 — Establish the historical record

### Local image understanding foundation

Inline attachment follow-up: user authorized moving image entry into chat after the panel
flow passed. Added Attach image/preview/remove alongside the composer. Sending invokes
saved vision configuration, verifies capability, starts a separate server when needed,
then passes bounded report metadata into the existing chat request. Original question
remains visible; description is collapsible and retained in chat/archive/backup/export.
History payload includes report text as uncertain source evidence, never image pixels.
Cancellation/failure keeps the attachment and draft; no chat turn is added before successful
inspection. Image-only submissions get a default question. The pipeline has a four-minute
timeout, uses normal generation lock, and stops only its own vision process in finally.
Existing external servers remain untouched. Normal chat still drives voice/lipsync.

User noted the earlier report confused headset cat-ear decoration with anatomical ears;
added a grounding reminder without claiming this fully fixes model inference. No confirmed
self-recognition/reference matching yet. Frontend tests cover history/archive/backup/export
roundtrip and rejecting pixel fields, existing-server adoption, wrong-port rejection and
owned cleanup on cancellation. Production build and 133 frontend tests passed (two live
checks skipped); native commands unchanged from the 45-test validated vision foundation.
Manual pending: attach/question/Send with automatic vision startup; image-only Send;
Stop during startup/inference and retry; restart with retained description and no pixels.

User chose to preserve Qwen3 chat and use a separate vision model. Read-only inspection
found the chat server reports vision false, RTX 5070 Laptop 8 GB with about 3 GB free,
and an installed Qwen3-VL-8B Q4_K_M plus matching F16 projector. Implemented More → Images
with independent hidden llama-server ownership, port 8081, CPU/default projector offload
disabled, local PNG/JPEG decoding/downsize, transient preview, capability check and image
inference. Discussion explicitly shares uncertain description text with normal chat; it
does not imply direct vision in the chat model or picture-based identity/authorship.
Owned server stops on close/exit; existing external servers are disconnected only. Opening
the panel pauses initiative and automatic journal generation. Settings persist in the
new generic app_state key mana.vision.v1 and backups; old backups default empty setup.

Live smoke: scripts/vision-smoke.py launched a separate owned CPU server on port 18081
with the installed pair, verified vision capability, then sent a generated red/blue test
image. Reply: “Two vertical rectangles side by side: left is red, right is blue.” Passed;
smoke server was terminated/reaped and chat server remained unchanged. No downloads or
changes to user's app settings/chat. Runtime log is ignored by Git.

Validation: production build, 130 frontend tests (two live-model checks skipped) and
45 Rust tests passed. Tests cover inline
image payload/capability gating, configuration/old backups, bounds and local resizing.
User reported manual checks 1–4 passed: detected pair startup, real PNG inspection,
review/Discuss with Mana, and restart with retained setup and cleared image. Shared
description and conversation correctly remained in saved chat. Screenshots show a
detailed character/outfit description of Mana Full.png and the subsequent spoken chat
reply. That reply calls the character “me”; this is an identity inference from textual
context (including the filename), not verified visual self-recognition. Reference-based
recognition/provenance remains open. User expressed interest in future inline chat
attachments. Cancel/close during loading or inference remains a separate manual check;
CPU inference may be slow and detailed OCR remains unverified.
Sources: official llama.cpp server and multimodal documentation (GET /props, image_url,
--mmproj and --no-mmproj-offload).

### Manual read-aloud foundation

Speed/volume follow-up: added integer-bounded rate (-10..10) and volume (0..100) to
`mana.speech.v1`, passed as JSON into System.Speech before playback. Defaults preserve
existing behavior (rate 0, volume 100). Old backups missing these two fields are upgraded
with defaults without changing voice/automatic settings; explicitly invalid values still
reject restore. Both manual and automatic playback use the preferences captured at start;
edits apply to the next playback. Volume 0 mutes speech without changing system volume.
Native viseme timing naturally follows speech rate. Voice controls now use a responsive
grid and checkbox-specific styling to avoid the generic chat search input's large width.

Validation: 127 frontend tests passed (two live checks skipped), 44 Rust tests passed,
production build passed. Added preference roundtrip/old-backup/range checks and native
control rejection; WAV+viseme smoke test uses rate +2 and volume 40. User reported
manual checks 1–4 passed: normal/slower/faster playback, volume 100/30/0, lipsync/Stop,
and restart retention with automatic playback using saved controls. User also tried
speed +10. Screenshot shows Zira Desktop, automatic playback enabled, normal speed
and volume 100%. Backup restore with these controls remains a separate manual check.
Sources: Microsoft SpeechSynthesizer Rate and Volume properties.

Lipsync follow-up: the hidden speech helper attaches a C# VisemeReached handler and
writes bounded numeric timing events on stdout. A Rust reader forwards events with a
playback ID to the frontend. Current playback alone controls five existing vowel images;
silence and completion reset the mouth, and Stop invalidates the ID immediately. Older
events and stale status checks cannot move/reset a newer playback. With a usable Windows
voice, ordinary chat streaming no longer drives the text-timed mouth; Test/browser fallback
keep the original preview behavior. Existing artwork limits articulation, and native helper
startup/device buffering can affect perceived timing. No audio upload or new saved data.

Validation: native WAV synthesis test also verifies nonzero viseme events; all 43 Rust
tests and 127 frontend tests pass (two live-model tests skipped). Production build passed.
User reported manual lipsync checks 1–4 passed: Speak on an existing reply animates
the mouth, automatic playback animates a new reply, Stop voice restores the resting
mouth, and Speak works with the model off. Restart without replaying mouth motion
remains a separate manual check. Source: Microsoft System.Speech VisemeReached docs.

Follow-up: added validated `mana.speech.v1` preferences to SQLite and backups; older
backups default automatic playback off. Voice selection is preserved even if unavailable,
with an explicit notice rather than substitution. Opt-in automatic playback observes new
assistant IDs, waits for generation to complete, cleans reply text and consumes each once.
Loaded history, failed/interrupted replies and occupied/unavailable playback are skipped;
no delayed queue. Turning the option off stops playback. Frontend checks cover preference
roundtrip, old backup defaults, streaming completion, replay prevention and skipped replies.
126 frontend tests passed (two live-model checks skipped), production build and 43
Rust tests passed. User reported manual follow-up steps 1–4 passed: selected Zira and
enabled automatic playback, heard a new completed reply, stopped voice playback, and
restarted with both settings retained and no old-chat replay. Screenshot shows Microsoft
Zira Desktop selected and automatic read-aloud checked. Backup restore and unavailable
saved-voice handling remain separate manual checks.

Implemented Windows System.Speech through a hidden, owned PowerShell process. Text
and voice are JSON on UTF-8 stdin, never interpolated into executable script. Speak
uses cleaned completed assistant text; errors/debug attempts are excluded. Voice
enumeration is independent of llama-server. Stop kills/reaps the helper; app exit does
the same. Browser preview reports desktop-only availability. Kept selection session-only
for the original slice; the follow-up above adds saved preferences and automatic playback.

Installed voices enumerated (David/Zira Desktop and David/Mark/Zira); local WAV synthesis
smoke check passed. Frontend: 124 passed, two live tests skipped. Production build passed.
All 42 Rust tests passed, including Unicode JSON-to-WAV synthesis and owned helper
cancellation. User reported manual steps 1–3 passed: voice selection, audible Speak
and Stop voice. Screenshot shows Microsoft Zira Desktop selected; the desktop app
lists David Desktop and Zira Desktop (voice availability can differ by process).
Model-off playback, every available voice and app-exit cleanup remain separate manual
checks. At that stage avatar lipsync was still text-timed; the follow-up above connects
native speech timing to the mouth.

### Skill practice foundation

Manual follow-up passed model-off save (one coding record/stage 1), restart retention
and duplicate rejection on the same v21 work source under coding. Corrected “1 records”
to singular in counts/milestones. Deletion/recalculation and live count recall remain
separate manual checks; no new behavioral tests are needed for this text-only fix.

User selected skills as the next V1.x item. Implemented explicit practice confirmation
from saved work or activities with user contributions, categorized coding/writing/
creativity. Kept practice-count stages separate from the legacy wardrobe coding
stat: draft generation is not executed work or demonstrated competence. One source
can count once per area, with a snapshot surviving source deletion. Milestones are
derived from counts and reversible on deletion. Added native storage key, backward
compatible backup default/count preview and count-only ordinary-chat context.
No automatic grants, model generation or personality/relationship changes. Manual
checks still needed: model-off save, duplicate rejection, reopen persistence and deletion.

Validation: 124 frontend tests passed, two live-model tests skipped, 40 Rust tests
passed, and production build passed. Tests cover deduplication, reversible count
milestones, source snapshots and old-backup defaults without coding-stat changes.

### Direct interpretation revisions and scope correction

The user requested direct editing and challenged the premature suggestion of moving
to V2. Added Edit as revision, independent of model availability, with the same
review editor and preserved source snapshots. A new version links to its parent and
does not inherit reply approval. Saving rejects empty/unchanged drafts, missing parents
and full capacity. Original versions remain untouched; opening a draft does not persist
anything. Editor focus/scroll brings the draft into view. Save/delete/approval use a
storage/editability guard separate from model readiness. Both generated and manual
revision saves require changed wording. Current work remains V1.x; voice, skills,
multimodality and runnable work are still unfinished. Automated checks below verify
revision invariants; model-off editor behavior still needs manual review.

Validation: 123 frontend tests passed, two live-model tests skipped, production build
passed. Rust tests were not rerun because this change has no native storage changes.

Documentation follow-up: updated the current repository to
[Aishi-mana/ManaAI-CV-2](https://github.com/Aishi-mana/ManaAI-CV-2.git). Extracted
the existing roadmap/checklist into ROADMAP.md without resetting progress. Created
PROJECT_STRUCTURE.md from inspected source layout, moving the avatar-layout section
there. ManaAI.md retains vision/design/implementation detail and links to both guides.
README and changelog navigation now use the new locations. This was documentation
work; Git remotes were not changed. Verified local link targets and section extraction;
application tests were not rerun for document-only changes.

Created CHANGELOG.md for user-facing changes and this file for engineering decisions,
manual findings, validation and deferred work. Git currently contains four early
2026-10-08 commits; substantial later development remains uncommitted. A working-tree
feature entry does not mean a release was shipped or a commit was created.

## 2026-10-09 — Legacy Python cross-check

Read the legacy manifest, Living Mana vision and roadmap in `C:/AI/ManaAI/docs`.
Recorded the mapping in [Legacy-comparison.md](Legacy-comparison.md). Legacy
completion labels were not verified by auditing Python runtime/code.

The current app covers much of the companion foundation and has explicit reviewed
preservation flows. The legacy vision adds a richer experience → memory → reflection
→ meaning → identity → behavior thread, plus a persistent home and social world.
Legacy v3.3/v3.7 labels are independent of this project's V1/V2/V3 scopes. Kept V1
foundation completion scoped to the current roadmap; added continuity work to V1.x.
Legacy files/data remained untouched.

## 2026-10-09 — Event history, episodic memories and timeline

Built recorded events from changes in saved application records. Mounted existing
state is the baseline, so opening the app does not invent past events. Unchanged
saves/deletions do not become achievements. Snapshot outcomes distinguish reviewed
drafts, deterministic previews, user-recorded completion and simulated reflections.

Added reviewed episodic notes/special moments with source snapshots, tags, limits
and relevant ordinary-chat recall. Kept them separate from fact memories to preserve
provenance without retrofitting the relational memory schema. Source/history deletion
does not remove a separately saved snapshot; users can delete notes explicitly.

Timeline merges one event with its reviewed note. Original event time and note-save
time stay distinct. Date grouping uses the configured journal timezone. Current bond
and affection are displayed as fictional current stats; no historical curve is invented.

Manual screenshots showed a saved thought, v21 design draft and v21 preview win
(23 turns), then an episodic note tagged json and a special moment tagged game.
Timeline special-moment filtering and thought search returned the expected rows.
One recall example retrieved the 23-turn win, but also blurred draft Fireball data
with preview capability. Recorded this as grounding risk, not proof of all factual recall.

## 2026-10-09 — Themes, lessons and proposed beliefs

Added model drafts from selected reviewed moments with editable review, explicit
save, evidence snapshots and revision history. Revisions preserve earlier versions;
source deletion does not break the saved evidence. Stop/failure/discard/close does not
save a generated interpretation. Shared model lock prevents conflicting generation.

First live lesson inferred preferences, strategic pacing and JSON comfort from one
preview result. Tuned toward practical lessons and topic-based themes. Second version
still overstated verification of JSON transitions and preserving outcomes. Added
recorded-result → proposed comparison/check → untested-scope guidance.

Belief interpretations propose a modest working outlook with evidence and limits,
not established traits, another person's feelings or relationship stages. A manual
example based on a saved simulated thought remained tentative and acknowledged
that one event did not establish a reflective pattern. This example passed review.

## 2026-10-09 — Explicit narrative reply approval and context debugging

Added per-version approval, disabled by default and not inherited by revisions.
Ordinary chat selects up to two relevant enabled versions. An enabled descendant
supersedes linked ancestors; missing deleted links limit lineage resolution. Approval
survives backup/restore. No automatic identity, mood or relationship-stat update occurs.

Live requests initially exceeded the local 8,192-token capacity (8,817 and 8,902 tokens).
Found current context duplicated in the system and latest user message; removed the
duplicate. Added bounded retries for explicit context-overflow errors by dropping
older request history only. Current evidence stays intact and saved chat is untouched.

Subsequent replies still substituted damage details for the lesson. Read-only SQLite
inspection confirmed Lesson v3 was enabled while older versions and the belief were
not. A reconstruction using saved state confirmed lesson selection and guidance, but
also showed two prior damage-focused answers, 4,566 characters of work context and
a final Detailed-style reminder encouraging values/examples. This was a reconstructed
request, not an exact captured historical wire payload; causation remained an inference.

Implemented a focused route for relevant approved lesson/revision questions: latest
user request instead of older conversation, no generic work excerpts or duplicate
episodic context, and task-specific guidance after general style rules. Ordinary
questions retain normal context. A saved v3 phrase about ensuring consistency still
encouraged an unchanged-result interpretation. The user reviewed and saved v4:

> The recorded battle preview ended in a win after 23 turns. We can compare future
> revisions' outcomes and battle logs to understand what changed; the turn count may
> legitimately differ. This result alone does not establish balance, and full-game
> behavior remains untested.

With v4 enabled and v3 disabled, the live reply mentioned changed outcomes and the
preview's limited scope. It still said outcomes/turn counts could reveal whether moves
were balanced. Approval/retrieval looks correct in this example; response grounding
is a partial pass. User agreed to defer this wording issue rather than continue tuning.

## Verification checkpoints

These are historical test results, not tests rerun when this log was created.

| Checkpoint | Frontend passed | Live-model tests skipped | Rust passed | Production build |
| --- | ---: | ---: | ---: | --- |
| Recorded events | 112 | 2 | 37 | Passed |
| Episodic memories | 113 | 2 | 38 | Passed |
| Timeline | 114 | 2 | Not rerun for this frontend change | Passed |
| Themes/lessons | 115 | 2 | 39 | Passed |
| Lesson prompt tuning | 116 | 2 | Not rerun | Passed |
| Belief interpretations | 117 | 2 | Not rerun | Passed |
| Approved narrative context | 118 | 2 | Not rerun | Passed |
| Context-overflow recovery | 120 | 2 | Not rerun | Passed |
| Lesson application guidance | 121 | 2 | Not rerun | Passed |
| Focused lesson requests | 122 | 2 | Not rerun | Passed |

Tests cover persistence/backup compatibility, source preservation, approval/relevance,
revision handling, timezone grouping and overflow recovery. Passing prompt assembly
tests does not prove live model adherence. Screenshots establish only the behaviors
actually visible; reload/restore/capacity behaviors need their own checks.

## Earlier development — dates not independently established here

Current docs record SQLite migration/recovery, identity/fact memory, decay/reinforcement,
state and fictional relationship stats, reflections/daily journals, opt-in initiative,
waiting/time/pause context, reviewed follow-ups, goals/interests, versioned work and
deterministic battle reports, shared activities, backup/safety recovery, archives,
exports, wardrobe looks, More navigation, personality controls and manual thoughts.

The user reviewed export examples across conversations, diary, all three activity
types, work and playtests, and tested More-menu Escape dismissal. Personality Brief
and Detailed examples eventually passed selected manual checks. These observations
are available in session history; this backfill does not reconstruct all intervening
code edits or certify every feature's complete test matrix.

## Deferred work and next checks

- Narrative grounding: outcomes/turn counts support investigating balance, not proving
  it. Check other topics and enabled belief/theme replies, not only repeated preview prompts.
- Personality: Detailed examples, low-playfulness consistency and mood/profile interaction.
- Activities: shared-story continuation can linger; challenge feedback can offer too many ideas.
- Reliability: long-session stability, exact request observability and proactive token budgeting.
- Product roadmap: skills/voice/multimodality, safer runnable work, meaningful V2 home,
  broader bounded routines and eventual Manaverse. No autonomous identity evolution promised.

## Future entry format

For each meaningful development session, add a verified date and record:

- Request/problem and resulting behavior.
- Decision and why it fits the current scope.
- Relevant files or feature area.
- Automated checks actually run; skipped checks and manual evidence separately.
- Remaining limitations and next action.

Keep CHANGELOG.md concise and user-facing. Update README.md and ManaAI.md when
behavior/scope changes. Preserve old findings when resolved, adding the resolution
instead of silently rewriting a historical failure into a pass.
# 2026-10-10 — Runtime reference profiles

Connected approved recordings with matching editable transcript drafts. Copied the three style WAVs unchanged into project data and recorded source hashes. Added legacy backup schema expansion, enum validation and independent language arguments through the native request. Production build, 152 frontend checks and 55 Rust checks passed; two optional live checks skipped. Japanese synthesis revealed a missing fastText language model; downloaded the official model and verified its expected MD5. All four Japanese-reference/English-reply synthesis checks then produced non-silent WAVs. Generated delivery quality still needs the user's listening check.
# 2026-10-11 — Musical moments

Rendered three original synthetic humming/open-vowel guides through the installed Seed-VC pipeline with approved Mana reference recordings and quiet additive acoustic backing. Verified non-silent WAVs with no detected clipping. Added shared custom-audio playback and late-load cancellation, saved musical settings inside initiative state, backward-compatible backups, idle/quiet-hours/pause/mute guards and direct typed requests. Production build and 160 frontend tests passed; two optional live tests skipped. Generated voice identity and musical naturalness still require user listening approval. No singing model was trained.

## 2026-10-11 — Excerpt handoff feedback

User passed check 1 only; remaining excerpt checks are pending. A 38-second input was correctly rejected by native validation, but the error was below the controls and the approval path still pointed to the full cover. Added local visible validation/status, cleared the full-cover default and failed-attempt audition, and automatically opened approval after successful extraction.

## 2026-10-11 — Edit pool titles and aliases

User passed all excerpt checks. Added a pencil-icon editor with Save/Cancel and cross-song name collision checks, preserving clip files and enabled state. Clarified excerpt duration labeling.

## 2026-10-11 — Mix balance and WAV export

Finished projects offer Mix balance & export below the player. Vocal/instrument gains preview existing aligned stems without conversion, with shared peak reduction to avoid clipping. Save new mix creates a separate library entry and retains gains in metadata; existing audio and pool clips are preserved. Export copies the saved selected mix/vocal/instrument version to a new WAV filename chosen in the save dialog; existing destinations are rejected. Audio stays external to JSON backups. Mixing needs both saved stems and uses browser decoding, so large songs can take memory/time. Pool metadata editing passed user acceptance.

Manual checks: (1) preview vocal-only and quieter backing, (2) save a new mix and check original and new version after restart, (3) export mix/vocal/instruments and listen externally, (4) cancel export or choose an existing file and check it stays unchanged.

## 2026-10-11 — Mix and export accepted

User confirmed all four mix/export acceptance tests passed. New arrangements and original song generation remain future work; existing singing distortion/trembling remains deferred.

## 2026-10-11 — Arrangement audition prototype

Mix/export manual tests 1–4 passed. Prepared a 12-second excerpt at 15 seconds from the saved Whereabout cover for piano and plucked-guitar backing auditions. The offline script estimates triads/beat timing from the saved instrumental and synthesizes instruments; it is not a learned full arrangement or an exact transcription. Mana vocal remains the existing saved conversion. Candidates stay outside the approved pool and library until listening review. Arrangement controls are not yet enabled.

## 2026-10-11 — Piano arrangement controls

User accepted the piano/guitar audition and preferred piano. Finished covers now offer New accompaniment with Piano and Gentle piano, start and 1–60 second duration. Uses the original saved instrument stem to estimate triads and beats, synthesizes piano and combines the existing cropped Mana vocal; no new voice conversion. Gentle piano uses fewer notes, softer filtering and lower backing level. Output is a separate library project with vocal, instrument and mix WAVs, compatible with mixing/export and explicit short-pool review. Existing owned job progress/Stop/cancellation and interrupted-project recovery apply. Original covers and approved pool audio are preserved. Jazz/rock and full-length arrangements are future work; chord estimation is approximate.

Manual acceptance: (1) restart, select a separated cover and render Piano at start 15/duration 12; (2) render Gentle piano and compare; (3) test Stop and invalid/out-of-song selections; (4) restart and check saved arrangements, export or review a short pool clip.

## 2026-10-12 — Arrangement range validation

User confirmed Piano and Gentle piano sound distinct and work. Fixed out-of-range attempts creating failed library entries: validate start/duration against known project length and both actual WAV stem durations before adding a project or launching Python. Show a role-alert message directly under Make arrangement. Native launch rechecks the range before creating its output folder. Existing failed entries remain removable manually. Stop/persistence/export acceptance is not inferred from this feedback.

## 2026-10-12 — Piano arrangements accepted

User confirmed arrangement acceptance tests 1–4 passed after the range-validation fix: Piano/Gentle piano rendering, invalid-range rejection and Stop, saved projects across restart and export/chat-pool workflow. Jazz and rock auditions remain pending; existing high-note distortion and trembling remain deferred.

## 2026-10-12 — Jazz and rock listening auditions

Prepared matching 12-second comparison clips using the saved vocal and prior chord/beat estimates. Jazz adds seventh piano voicings, chord-tone bass and light synthesized percussion; rock adds synthesized distorted power chords, bass and stronger percussion. Vocal timing is unchanged; no swing or new voice conversion. Duration/peak assertions passed. Files remain unapproved audition candidates outside the pool and library; style controls await listening review.

## 2026-10-12 — Sax and electric-guitar candidates

User liked jazz/rock drafts but expected sax and electric guitar. Prepared revised unapproved auditions with a synthetic reed/formant sax lead and plucked-string distortion/cabinet guitar model on the same 12-second comparison. These are synthesized approximations, not recorded instrument samples. Existing vocal and approved arrangements remain unchanged. Await listening feedback before UI integration.

## 2026-10-12 — Jazz and Rock controls

User approved revised sax-led Jazz and electric-guitar Rock auditions. Both styles now appear in New accompaniment beside Piano/Gentle piano. Production rendering uses the approved synthetic reed/formant sax and plucked-string amp/cabinet guitar model with bass/percussion, preserving saved vocal timing. Existing 1–60 second preflight, owned Stop/job lifecycle, separate library save, stems, mix/export and explicit pool approval apply. Arrangement helper is bundled with the desktop app. Manual checks pending: render both styles, reject invalid ranges without adding entries, Stop, and verify restart/export/pool review.

## 2026-10-12 — Arrangement preview and recognition limitation

User passed Jazz/Rock controls but reported an unrecognizable arrangement on Reach Out to the Truth. Current chord/beat estimates omit signature riffs and instrumental melody; recognizability is unresolved. Added Preview arrangement with no library entry, playback and Save this preview (exact files, no rerender). Unsaved preview files remain on disk but are excluded from discovery; preview approval does not add to chat pool. Saved preview metadata uses existing backups. Range validation and Stop apply. Manual checks: preview without song-count change, pause and save the exact preview, invalid-range/Stop, restart and check saved playback. Melody/riff-preserving rendering remains future work.

## 2026-10-12 — Recognition auditions

Preview passed user acceptance. Prepared 12-second Reach Out to the Truth comparisons using its saved vocal: original-backing reference, current rock, estimated prominent instrumental pitch line resynthesized as guitar, and hybrid retaining part of the original backing. Hybrid deliberately retains exact source riffs; it is not complete instrument replacement. Polyphonic melody estimates remain approximate. Duration/peak checks passed; recognizability awaits listening feedback. No production renderer or approved audio replaced.

## 2026-10-12 — Isolated guitar transcription experiment

Ran htdemucs_6s guitar separation and Basic Pitch 0.4.0 ONNX transcription on a 12-second saved Reach Out to the Truth instrumental. Transcription dependencies installed with --no-deps in separate data/transcription-packages; production music runtime not modified. Saved guitar MIDI/note events, original guitar reference, transcribed guitar check and sax replacement. Sax line thins polyphonic events to one voice; original non-guitar instruments are retained, making this an instrument-swap experiment rather than full jazz rearrangement. Listening review pending; no production UI or approved audio replaced.

## 2026-10-12 — Refined sax performance audition

User found isolated-guitar MIDI substitution recognizable but poorly played. Added an offline continuity-based melodic voice selection candidate, replacing first-arriving-note thinning. The candidate retains 18 sustained notes, uses a fixed octave shift into sax register, softer synthetic reed spectrum, smoother attack/release and delayed subtle vibrato. It does not use sampled sax, manually corrected transcription, or beat quantization. Fewer notes may lose riff detail; listening comparison is pending. Original non-guitar backing and Mana vocal stay in the mix. Duration/finite-sample/peak checks passed. Production styles remain unchanged.

## 2026-10-12 — Sample-based sax audition

Downloaded the FluidR3_GM alto-sax note bank from gleitz/midi-js-soundfonts into project data; recorded CC BY 3.0 source/attribution beside assets and exported auditions. Parsed embedded sample data without executing remote JavaScript. Compared prior 18-note melody through sample playback with a 22-note candidate using finer timing and isolated-guitar fundamental support. Both 12-second mixes retain Mana vocal and non-guitar backing; finite/duration/peak checks passed. No claim of corrected ground-truth transcription; listening approval pending. Production styles unchanged.

## 2026-10-12 — Instrument parts review

Added Instrument parts tab. Original combined accompaniment is usable immediately with Mana vocal; Prepare instrument parts creates a separate 1–60 second review project using six-stem Demucs. Estimated guitar/piano/bass/drums and residual Other/mixed rows offer playback, gain and mute. Their sum retains the saved accompaniment (residual includes unassigned/leaked material). Style recommendations sit beside Keep original replacement selectors; unapproved substitutions are disabled. Preview/save mixes use aligned stems and clipping protection; safe stem metadata persists with existing project backups. Original exports/pool clips remain intact. Manual checks: combined original mix; prepare and audition parts; mute/gain preview/save; restart/export and invalid range/Stop.

## 2026-10-12 — Checked-part preview and review refresh

User passed stem-review checks and noted piano-like material in Other; labels remain separator estimates, not instrument identification. Changed instrument mute checkboxes to Include in mix, added vocal inclusion, Preview checked and Preview all (all parts/vocal at current levels). Save uses checked parts and preserves selections via muted metadata. Review state now synchronizes on project readiness/media/settings changes, fixing stale rows when a project becomes ready or a saved mix is selected without switching tabs. Manual check pending for checked/all preview and immediate saved review refresh.

## 2026-10-12 — Experimental guitar-to-sax preview

Checked/all preview and review refresh passed user acceptance. Prepared projects now offer Guitar replacement → Sax (experimental). Preview transcribes the isolated guitar with project-local Basic Pitch ONNX, selects a continuous line, then renders attributed FluidR3_GM alto-sax samples. Original remaining stems and cropped Mana vocal are retained. This is a timbre-swap experiment, not a full jazz arrangement; uneven transcription remains unresolved. Current review checkbox/gain edits are separate from replacement preview. Save replacement preview retains exact files without regeneration; preview-only jobs do not appear in discovery. Native validates all input stem paths/durations before launch. Output carries instrument attribution. Requires existing data/transcription-packages and data/instrument-samples assets; no runtime install/download from UI. Production smoke verified 12s, safe peaks and unchanged non-guitar stems. Manual checks: preview/no new entry, Stop, save/restart/remaining stem playback, original selection still works.

## 2026-10-12 — Bundled replacement data-path fix

Desktop replacement failed with missing basic_pitch despite installed project-local dependencies. Python derived data paths from its script location, which changes when bundled. Native arrangement requests now pass explicit project data_root; replacement and separation cache lookup use it. Missing setup errors identify the actual folder. Regression copied scripts into a relocated resources directory and rendered a 12-second sax mix using the project data folder successfully; 59 native tests passed. Desktop replacement acceptance remains pending.

## 2026-10-12 — Solo replacement audition

User confirmed bundled dependency fix but expected isolated sax when previewing replacement. Preview sax only now loads the generated sax stem; Preview replacement mix separately loads the complete mix. Cached preview files are reused, with no regeneration or added library entry. Fixed explicit stem playback being intercepted by an existing arrangement preview. Saving still keeps the complete replacement project. Manual solo/full listening acceptance pending.

## 2026-10-12 — Unified replacement dropdown previews

User requested dropdown-driven playback instead of extra replacement buttons. Guitar → Sax now feeds row Preview, Preview checked, Preview all and Save mix. The first audible sax use generates/cache-resolves the replacement without adding a library entry; subsequent previews reuse it. Keep original returns to the original guitar path. Checked-part exclusions and current gains apply; Preview all includes all dropdown-selected parts. Removed separate sax/full/save-replacement controls. Save mix retains selected sax stem metadata alongside the complete mix, while the original project stays intact. Transcription quality remains experimental. Manual check: dropdown toggle changes checked/all/solo preview, excluded guitar does not play, saved mix/restart uses sax, Stop suppresses late playback.


### Guitar replacement options — 2026-10-12

Added sampled Piano and clean Electric guitar alongside Sax in the guitar replacement dropdown. All use the shared row Preview, Preview checked/all, and Save mix controls. The existing guitar melody transcription is retained; piano and electric guitar retain its register, while sax keeps its existing octave placement. These are experimental melody replacements, not full chord/strumming reconstruction. Existing vocal and other stems remain unchanged. Guitar-to-piano has a separate replacement-piano label and file to preserve an existing piano stem. Replacement paths and labels survive library backup validation. FluidR3_GM note-bank attribution is included with exports.

Validation: production build; frontend tests; 59 native tests; five-second real piano and electric-guitar renders with finite, audible, peak-bounded audio and unchanged other stems.

Manual checks after restarting Mana: choose Piano then row Preview; choose Electric guitar then Preview checked/all; Keep original returns to guitar; Save mix and reopen confirm the chosen replacement and original piano part remain.


### Replacement phrasing refinement — 2026-10-12

Refined Sax, Piano and Electric guitar playback: instrument-specific attacks/releases, ringing piano/guitar tails, softer sax phrase starts and shorter connected attacks, and crossfaded sax sustain extension when a note outlasts its sample. Conservatively repairs short low-confidence pitch detours surrounded by the same note, while retaining strong short notes and real rests. No rhythmic grid quantization or random timing changes. MIDI now exports the performed melody and register rather than the raw polyphonic transcription.

Generated matched-level 12-second before/after solo and full-mix auditions in exports/singing/phrasing-comparison. Real section retained 20 notes in both versions; improvements here concern articulation, not proven pitch-detection accuracy. Regression checks cover weak versus strong detours, preserved rests, release tails, finite exact-length audio and unchanged other stems. Listening approval remains pending. Existing saved mixes are unchanged; restart Mana to use the updated bundled renderer for new previews. Single-line transcription still cannot reconstruct full original guitar chord/strumming performance.


### Source-supported gap repair and guitar tone audition — 2026-10-12

Short detected rests (25–240 ms) now extend the preceding note only when its frequency band and RMS remain supported inside the gap relative to the source note's ending. Does not quantize note onsets or fill long rests. Sustained-tone/silent-gap/long-rest regression checks passed. The 12-second Reach Out comparison bridged eight source-supported gaps; this does not establish correctness of all transcription notes.

Generated matched-level solo and full-mix comparisons in exports/singing/gap-tone-comparison, including clean versus sampled distorted electric guitar. Distorted guitar is audition-only via the renderer tone argument; the UI/default clean guitar is unchanged pending listening approval. Existing saved mixes remain unchanged. Source: FluidR3_GM distortion_guitar-mp3.js, same CC BY 3.0 attribution as other banks.


### Live HQ Natural V3.0 single-bank audition — 2026-10-12

User supplied data/instrument-samples/LiveHQNatural/Live HQ Natural SoundFont GM.sf2 (945,937,616 bytes). README and embedded metadata identify V3.0, UnderxPipe1985, engineering credit Pipe Nacho, and source Musical Artifacts artifact 1176. User reports CC BY 4.0 from listing; README/embedded metadata have no explicit license. Retained attribution, copyright, source, license provenance and audition modifications; underlying keyboard/Zenology sample permissions not independently verified.

Installed official portable FluidSynth 2.6.1 Windows x64 runtime under data/fluidsynth/runtime for local auditions, without changing the production instrument renderer. Parsed 186 presets. Successfully rendered matched-level 12-second Concert Grand (GM 0), Alto Sax (65), Strat Clean Guitar (27), and Distortion Guitar (30), zero-based program numbers. All four use the same gap-repaired transcription and no added chorus/reverb for fair tone comparison. Solo/full mix files and bank-info.json are under exports/singing/livehq-audition. Existing source stems, app defaults and saved projects unchanged. Listening approval pending before integration.


### Live HQ trial integration and separate guitar tones — 2026-10-12

Instrument parts now offers an Instrument bank selector: Live HQ Natural (trial, initial selection) and FluidR3 (previous sounds). Guitar replacements include Sax, Piano, Clean electric guitar and Distorted electric guitar. The bank affects replacements only, never Keep original or existing chord-based New accompaniment. Row Preview, Preview checked/all and Save mix share the selection. Cache keys include bank and guitar tone to prevent stale comparison playback. Saved mixes retain actual rendered WAV paths and distinct electric-guitar-distorted labels through library/backup validation.

Live HQ uses in-process FluidSynth 2.6.1 via the portable DLL in data/fluidsynth/runtime, with no audio-device driver or detached subprocess. Owned-job Stop also terminates the renderer; soundfont and DLL are local dependencies, not embedded in the app. Missing dependencies show an error rather than silently playing another bank. Rendered replacements use bank-specific attribution files. Existing projects and pool clips remain unchanged.

Validation: production build; 59 native tests; frontend suite and metadata roundtrip test; real five-second production renders for all four Live HQ presets plus FluidR3 distorted guitar, with bounded finite audio, attribution present and unchanged other stems.

Manual checks after restarting: (1) Live HQ Piano/Sax row Preview, (2) Clean versus Distorted guitar Preview checked/all, (3) switch FluidR3/Live HQ and Keep original, (4) Save mix/reopen retains rendered tone, and Stop prevents late playback. Trial listening approval pending.


### Separate-library listening comparison — 2026-10-12

Located user's AccurateSalamander, BlackAndGreenGuitars, and nested Weresax/Weresax downloads. Installed official portable sfizz 1.2.3 Windows x64 under data/sfizz/runtime for auditions only. Rendered Accurate-Salamander recommended DAW flat piano, Weresax Sax.sfz, and Green twang guitar with identical MIDI to the Live HQ comparison. Added a driven/filtered guitar audition from the clean Karoryfer performance, not a separately recorded distorted patch.

All three SFZ jobs completed without renderer errors; audio verified finite and audible, trimmed to 12 seconds and matched to the same source guitar RMS with peak protection. Solo and original-minus-guitar replacement mixes, logs, render-info.json and instrument attribution are saved in exports/singing/separate-library-audition. Included licenses: Accurate-Salamander/Salamander CC BY 3.0; Karoryfer guitar and Weresax CC0. Production dropdown/defaults remain unchanged pending listening decision.


### Separate libraries added alongside retained banks — 2026-10-12

User approved the separate-library auditions. Added Separate libraries as the initial replacement bank choice, retaining Live HQ Natural and FluidR3 for comparison until final selection. Uses Accurate-Salamander recommended DAW flat piano, Weresax Sax.sfz and Karoryfer Green twang guitar. Distorted guitar applies the approved drive/filter processing to that guitar performance. Keep original bypasses replacements. Existing shared preview/checkbox/volume/save behavior and bank-aware cache keys apply.

Production SFZ rendering uses the local sfizz DLL in-process with offline sample streaming enabled, sample-accurate event offsets and 512-frame blocks. It does not launch a detached executable or install an audio driver. The downloaded libraries, runtimes and older bank files are all retained. Original saved projects remain unchanged; saved new mixes retain actual rendered audio paths.

Verification: build passed, 169 frontend tests passed (2 optional skipped), 59 native tests passed, all four real separate-bank production renders passed finite/audio-duration/peak checks, attribution copied and other stems unchanged. Manual checks after restart: separate-bank Piano/Sax previews; Clean/Distorted guitar; switch back to Live HQ/FluidR3 and Keep original; save/reopen and Stop.


### Melody selector comparison — 2026-10-12

Started melody fidelity work after separate-bank approval. Source analysis shows polyphonic guitar/chord candidates; independent pYIN tracking was mostly uncertain, so no pYIN corrections were forced. New selector discounts a lower octave only when a competing upper-octave candidate has sufficient detector confidence and direct spectral support, and increases pitch-transition penalties. Restored repeated pick attacks only where source onset detection and a same-pitch detector event agree. Does not quantize timing or invent notes in silent gaps.

Generated original guitar, before/after Karoryfer clean-guitar solos, and full mixes in exports/singing/melody-comparison. Current candidate has 28 articulated notes versus 20 previously; octave transition count increased from 2 to 5, so this is a listening candidate, not a verified melody correction. Synthetic checks preserve a clearly supported low note and silence while preferring a well-supported competing upper octave. Samples/voice/bank choices unchanged. Listening approval required to judge whether candidate improves melody fidelity; original implementation snapshot retained in data/arrangement_replacement_before_melody.py.

The melody candidate is retained in data/arrangement_replacement_melody_candidate.py for audition. Restored the approved production selector while listening is pending, because additional octave jumps make automatic replacement premature.


### Melody candidate v2 — 2026-10-12

User found first candidate better, requested further improvement. Kept production unchanged and refined audition module data/arrangement_replacement_melody_v2.py: raises competing upper-note confidence threshold and tracks detector event age so a fresh stronger lower pick is not overridden by an older upper sustain. Source-confirmed repeated attacks remain.

Matched 12-second Karoryfer comparison in exports/singing/melody-v2-comparison: previous candidate 28 articulated notes/5 large pitch transitions, v2 27 notes/2 large transitions. Finite audible exact-length renders and synthetic checks for fresh pick, supported upper octave, weak competing upper candidate, real low notes and silence passed. Fewer large jumps is diagnostic, not proof of correct transcription; listening approval pending. Approved production renderer and all instrument banks retained.


### Melody timing candidate v3 — 2026-10-12

Built on user-preferred v2 for another listening comparison; production remains unchanged. Aligns attacks by at most 45 ms only where source onset detection and a same-pitch detector event agree. Updates contiguous shared boundaries without reordering notes or removing real pauses. Conservative weak-detour repair requires a <=100 ms low-confidence note between matching neighbours plus weak source energy; strong short notes and rapid runs remain.

Matched 12-second Karoryfer solo/full mixes in exports/singing/melody-v3-comparison. Both baseline and v3 retain 27 notes and two large pitch transitions; seven attack times adjusted, with corresponding contiguous note lengths updated. Weak-detour filter changed none on this section. Finite audible exact-duration rendering and synthetic source-only/order/rest/fast-note/weak-versus-strong checks passed. Listening approval pending; v2 retained as baseline and all original sources/banks intact.


### Approved melody/timing pass wired into app — 2026-10-12

User requested in-app listening with all replacement instruments. Promoted data/arrangement_replacement_melody_v3.py into scripts/arrangement_replacement.py. Shared transcription now includes v2 octave competition/event freshness, source-confirmed repeated attacks and v3 bounded source alignment/conservative weak-detour filtering for Sax, Piano, Clean guitar and Distorted guitar across all banks. Existing vocal and non-replaced stems remain untouched. Preview checked/all renders the complete prepared-section mix; replacement sections retain their existing 1–60 second limit, not full-song processing. Saved old mixes remain unchanged; restart/repreview generates the updated selection.

All four Separate libraries production render checks passed: finite audible exact duration, peak bounded, attribution copied and unchanged other stems. Native tests/resource refresh passed. Manual checks: four instrument previews, full mix via Preview all, Keep original, Save mix/reopen.


### Source-supported riff tail extension — 2026-10-12

User reported hard stops compared with original riff endings. Shared replacement transcription now follows source energy at the detected pitch for up to 400 ms beyond detector note-off, bounded by the next attack and excerpt end. Ends at loss of pitch-band/RMS support rather than stretching across true silence. Applies to all replacement sounds/banks; samples and source attacks/pitches unchanged.

Matched comparison in exports/singing/riff-tail-comparison: three note tails extended, retaining 27 notes, two large pitch transitions and unchanged attacks. Added synthetic sustained-tail/silence/next-attack/input-preservation checks. Listening comparison pending; updates affect new previews/saved mixes only. Clip boundary still limits tails, so this does not add audio beyond the selected section.


### Guitar release-envelope listening candidate — 2026-10-12

User still hears hard stops after source-tail extension. Inspected Karoryfer Green twang mapping: main picked-note ampeg_release is 0.25 s. Prepared a candidate with 0.65 s main release using in-memory sfizz SFZ loading at original patch path (relative includes preserved). Release-noise and inactive feedback settings unchanged; source library files untouched. Production stays on current approved pipeline while auditioning.

Matched comparison in exports/singing/release-envelope-comparison keeps all 27 notes, note lengths/attack times and pitches identical. Finite exact-length audio and differing release waveform verified. This isolates sample release rather than further pitch edits. Fading ringing can continue into a pause, but no new picked notes or sustained holds are inserted. Selected section boundary still limits tails. Candidate is data/arrangement_replacement_release_candidate.py; listening approval pending.


### Release comparison on requested 9–19s passage — 2026-10-12

User requested the heavier 9–19-second passage rather than the earlier 12-second comparison. Located existing 19-second Reach Out prepared stems in arrangement-1791744247383209600, verified request source points to 1791717415984. Rendered full 19-second current and 0.65-second release candidate with Karoryfer distorted guitar, then cropped 9–19 seconds so ringing from preceding notes is retained. Same 48 notes/pitches/attacks in both releases. Original accompaniment with Mana vocal also supplied for comparison. Finite exact-duration audio verified; trimmed one padding frame from source stems. Files in exports/singing/release-19s-comparison; production unchanged pending listening.


### Guitar-only release pass 2 — 2026-10-12

User preferred longer release but requested the next pass without mix, focused on original 9–19s. Prepared data/arrangement_replacement_release_v2.py with 0.9-second main picked-note release and up to 30 ms held-note overlap at connected different-pitch picks. No overlap across real rests (>25 ms) or same-pitch retriggers; source pitch and attack sequence remain unchanged. No reverb, vocal or other instruments in auditions.

Guitar-only full 19-second and extracted 9–19s baseline/candidate WAVs are in exports/singing/release-solo-pass2. Both have 48 notes; 31 connected handoffs changed their end time. Verified unchanged pitches/attacks, finite exact-duration peak-bounded audio, and synthetic real-rest/same-pitch/input-preservation cases. Original separated guitar included for reference. Production remains unchanged while listening; previous 0.65-second candidate retained.


### Dry overlapping-note guitar audition — 2026-10-12

User requested polyphonic test and assessment of crossfades/fades/reverb/delay/sidechain suggestions. Kept 0.65-second picked-note release as listening baseline; no production changes. Generated original guitar, single-line baseline and overlapping-note Karoryfer distorted guitar-only 9–19s excerpts, cropping complete 19s renders. Same preset/release/gain target, no vocal/backing/reverb/delay.

Experimental polyphonic path retains raw Basic Pitch events >=90 ms and confidence >=0.4, prevents overlapping same-pitch note-offs, and caps concurrent candidates at six. 102 overlapping candidates versus 48 single-line notes. These may include harmonic/chord detection errors; retained candidates are not proven notes/physical fingering. Finite exact-duration audio and same-pitch/order/voice-count bounds checked. Files and note lists in exports/singing/polyphonic-guitar-comparison; script data/polyphonic_guitar_audition.py.

DAW suggestions assessed: small fades/crossfades help discontinuities and joins, but cannot reconstruct missing riffs. Reverb/delay can mask rests and are optional later polish, while sidechain changes the balance against backing and cannot fix a guitar-only transcription. Evaluating dry overlap first. Sources: iZotope Vocal Editing 101 and Ableton Live Audio Effect Reference. Listening approval pending.


### Direct riff-tail envelope comparison — 2026-10-12

User rejected polyphonic guitar and requested extend-then-fade on single melody. Compared original prepared guitar and matched single-line 0.65s-release output using local pre/post note RMS. Source still carries energy at multiple phrase ends while generated energy falls earlier. Generated dry audition extends only source-supported phrase gaps by continuing a captured ending-note cycle with continuous boundaries, smooth fade-in and cosine fade-out. No extra pitches, vocal/backing or reverb; artificial continuation can alter texture and requires listening review.

Treated ten endings over complete 19s, including eight in requested 9–19s passage. Each continuation ends before next source attack, within 450ms and within excerpt. Output finite, exact duration and peak-protected. Original, baseline and candidate guitar-only 19s/9–19s WAVs plus tail-report.json are in exports/singing/riff-extend-fade-comparison. Production unchanged; polyphonic and 0.9s release candidates rejected as listening defaults.


### Melody-preserving source-supported overlap audition — 2026-10-12

User identified likely original riff overlap versus generated serial handoff. Previous post-gap extrapolated fade was not helpful. Kept preferred single-line pitches/onsets and 0.65-second release, extending held notes underneath later attacks only when the source still supports the previous pitch. Bound 220ms beyond next attack, avoid real rests and same-pitch retriggers, cap at the next occurrence of the same pitch. Does not restore extra raw chord candidates or add effects.

48 original melody notes retained; 21 held endings overlapped across later attacks in the full 19s diagnostic. Guitar-only before/after 9–19s and full19s files are in exports/singing/riff-overlap-comparison; data/arrangement_replacement_riff_overlap.py is audition only. Finite exact-duration peak-protected audio, unchanged pitches/attacks, synthetic source-support/silence/rest/retrigger checks passed. Spectral support remains heuristic, not verified source fingering. Production unchanged pending listening.


### Source-supported overlap accepted as next candidate — 2026-10-12

User heard an improvement and approved the melody-preserving source-supported overlap version as the next candidate. Current listening baseline: data/arrangement_replacement_riff_overlap.py, with 0.65-second main guitar release, preferred single-line melody, and source-supported note carry beneath later attacks. Reference audio: exports/singing/riff-overlap-comparison/next-9-to-19-solo.wav. Preserve earlier candidates for comparison. Production renderer remains unchanged; candidate acceptance is recorded without implying in-app deployment or final approval of instrument reconstruction.


### Accepted overlap candidate with Mana and backing — 2026-10-12

User requested full-mix audition before app integration. Mixed accepted overlapping melody and previous baseline with identical original-minus-guitar backing at 30% and Mana vocal at 100%, then peak protected. Full 19s and cropped 9–19s WAVs stored in exports/singing/riff-overlap-fullmix, with attribution copied. Exact duration, sample-rate agreement, finite audio and peak checks passed. No new transcription or changes to sources/production renderer. Full-mix listening approval pending.


### Approved guitar overlap promoted to the app — 2026-10-12

User passed the full-mix audition. Promoted data/arrangement_replacement_riff_overlap.py to scripts/arrangement_replacement.py. Clean and distorted guitar now retain the preferred melody and attacks while source-supported endings ring beneath later attacks, bounded to 220ms and avoiding real rests and same-pitch retriggers. Separate Libraries uses the approved 0.65-second main guitar release through an in-memory SFZ adjustment; downloaded samples remain unchanged. Sax and piano retain the existing melody and timing path. All three instrument banks and previous auditions are retained.

All four Separate Libraries production replacement smoke checks passed (finite audible output, duration, peak bounds, attribution and unchanged other stems), and 59 Rust tests passed with bundled resources refreshed. Restart Mana and generate a new replacement preview to use this renderer; previously saved mixes stay unchanged. Replacement excerpts remain limited to 1–60 seconds. Reconstruction remains a candidate with heuristic source support, not exact recovery of the original performance.


### Independent melodic-part replacements — 2026-10-12

Added independent replacement dropdowns for piano, bass and Other/mixed beside guitar. Each can use sampled sax, piano, clean guitar or distorted guitar from any retained bank. Row Preview renders only that part; Preview checked/all and Save mix resolve every selected audible replacement sequentially. Cache keys include source name/path, project, target, range and bank; up to 50 generated previews are retained in memory. Saved mixes keep distinct source-row identities so two parts using the same target are not merged or dropped. Keep original bypasses reconstruction. Source selection is validated in Rust and Python, and rendering excludes exactly the selected source while keeping all other stems.

Uses the current melody reconstruction rather than full chord/instrument recovery. Other/mixed can lose chords or contain separation leakage; bass can move into the selected instrument range. Drums remain original because replacement needs rhythm/percussion detection. Existing guitar candidate and all banks retained; no further guitar tuning in this pass. Replacement previews remain 1–60 seconds.

Validation: frontend build passed; 169 frontend tests passed with two optional checks skipped; 59 Rust tests passed and bundled scripts refreshed. Real 3-second piano, bass and Other/mixed to sax jobs passed duration, finite audible output, peak bounds, source exclusion and unchanged-other-stem checks. Manual simultaneous replacement, save/reopen and listening checks remain for the user.


### Additional sampled instruments and drum-kit replacement — 2026-10-12

User passed independent melodic-part checks and requested drums plus more instruments. Added Live HQ steel and nylon acoustic guitars, finger and acoustic bass, violin, string ensemble, flute and harp to melodic replacement dropdowns. These explicitly use existing Live HQ presets regardless of the selected three-bank comparison choice; piano, sax and electric guitars retain their bank behavior. Bass-source detection permits lower notes, with fixed register placement for bass targets. No new downloads or sample-library changes.

Drums now have Keep original plus Standard, Rock/Power, Jazz, Brush and Electronic kit choices. Separate rhythm path estimates source-timed independent low/mid/high band attacks (kick/snare/closed-hat MIDI candidates) and renders the chosen bank-128 kit on percussion channel 10. It does not quantize onto a new beat grid, and retains simultaneous band candidates. This is approximate hit classification, not complete recovery of tom fills, open hats, cymbals or playing technique. Drum-kit/melodic-source mismatches are rejected in Rust and Python.

Row Preview, Preview checked/all and Save mix use the selected kit/instrument through the same sequential cache/mix flow. Keep original retains recorded drums; source-row identities and other stems remain intact. Excerpts remain 1–60 seconds. Guitar tuning is deferred per user request.

Validation: all eight added melodic presets and five drum kits rendered audible finite peak-bounded 3-second production audio with correct source exclusion, unchanged other stems and attribution. Drum kit output distinction, silence rejection, synthetic simultaneous kick/cymbal detection, and drums-first fresh-process dependency loading passed. Final frontend build and 59 Rust tests passed; frontend suite passed 169 checks with two optional checks skipped. In-app listening/save checks remain for the user.


### Synths, keyboards, harmonica and ocarina; finer extraction direction — 2026-10-12

User passed the new drum/instrument checks and requested synths, keyboards, harmonica, ocarina and more original instrument extraction. Added twelve existing Live HQ presets: Rhodes electric piano, FM electric piano, church organ, accordion, harpsichord, clavinet, harmonica, ocarina, square synth lead, saw synth lead, warm synth pad and polysynth. All work through existing per-part preview/cache/mix/save controls. No new downloads, sample edits or changes to approved drum/guitar reconstruction.

User chose strings and wind instruments as the priority for finer source extraction. Current htdemucs_6s has fixed vocal/drums/bass/other/guitar/piano outputs; additional replacement tones do not create new isolated source stems. Official Demucs documentation confirms the fixed six-source model and notes piano bleed/artifacts: https://github.com/facebookresearch/demucs . AudioSep is a candidate for text-guided musical instrument separation with CPU/CUDA and chunked inference support: https://github.com/Audio-AGI/AudioSep . It needs its own runtime/checkpoints and an audition; it is not installed or wired in this pass.

Next extraction experiment: isolate strings and selected winds on a short original-accompaniment excerpt, compare against current Other/mixed, and audition each estimate plus residual. If acceptable, add an optional finer-extraction workflow with target selection, cancellation/progress, solo previews and approval before adding estimated parts. Preserve source timing and duration; subtract accepted aligned estimates from the source residual to avoid double-counting, and retain a remainder stem so the complete unedited mix reconstructs the source. Sequential extraction from the remaining audio may reduce overlap but can accumulate errors. Label estimates honestly; do not infer definite instrument presence from a nonzero output, promise perfect separation, or automatically run it for every cover. No finer source extraction has been added yet.

Validation: all twelve presets passed real 3-second production audio checks for duration, finite audible output, peak bounds, attribution, correct source exclusion and unchanged other stems; electric piano/FM and square/saw outputs differ. Frontend build and 59 Rust tests passed, bundled scripts refreshed. Manual in-app listening remains for the user.


### Sample-source labels and additional installed SFZ variants — 2026-10-12

Replaced experimental-transcription suffixes on sax, piano, clean guitar and distorted guitar options with the actual selected bank: Weresax / Accurate-Salamander / Karoryfer when Separate Libraries is selected, or Live HQ / FluidR3 when those comparison banks are selected. Reconstruction limitations remain in the explanatory text.

Inspected installed READMEs and top-level SFZ patches. Added Weresax sxnth synthesizer and saxcordion (accordion-like sound made from sax samples), Karoryfer black-guitar and combined black/green-guitar twang patches, and Accurate-Salamander treble +2.5dB and bass +1.5dB variants. These are variations of the installed sax/guitar/grand-piano samples, not new isolated-source families. Named variants always load their stated separate library even if the comparison bank changes. Existing approved sax, piano and green-guitar defaults and downloaded files stay intact. Other guitar articulation/key-switch files and Salamander live/minimum configurations are not treated as additional instrument families.

Validation: six variants passed production renders using the same 3-second source melody, with finite audible duration/peak-bounded output, source exclusion, unchanged other stems and attribution. Each pair produced distinct audio. Frontend build and 59 Rust tests passed; bundled scripts refreshed. User listening and source-label switching checks remain.


### Strings and winds separator prototype connected — 2026-10-12

Installed official AudioSep source under data/AudioSep, retained MIT/CLAP notices, and downloaded the official AudioSep and CLAP checkpoints (about 3.6GB total), verifying both against official LFS SHA256 hashes. Additional dependencies are isolated in data/audiosep-packages. Existing music-tools PyTorch 2.7.0 CUDA 12.8 works on the RTX 5070 laptop GPU. Tokenizer/configuration files are cached in data/audiosep-model-cache; app jobs use offline cache and never upload audio. Official implementation/source: https://github.com/Audio-AGI/AudioSep .

Added scripts/fine_separator.py using upstream ResUNet30 and a strict-loaded text-only CLAP Roberta pooler/projection/normalization path. Ignores only the older checkpoint's obsolete position-ID buffer for Transformers compatibility. Five-second overlapping inference windows cover short inputs and tails. Queries are string-instrument family and wind-instrument family, applied sequentially to remaining source audio. FLOAT WAV output retains signed residual without clipping. This estimates requested sounds; audible output does not prove that an instrument is present, and leakage or musical artifacts remain possible.

Music Studio → Review instrument parts → Separate strings & winds accepts a 1–30 second excerpt and saves a separate library entry. Uses Other/mixed when prepared parts exist, otherwise original accompaniment. Adds Strings (estimated), Winds (estimated) and Other/mixed remainder; existing guitar/piano/bass/drums stay intact. Estimated parts support the same original/replacement dropdowns, solo/checked/all preview, volume/mute and save-mix flow. Repeating extraction retains prior estimates while further splitting the remaining Other part. Stem labels and levels persist through backup validation. Original covers stay intact. Standard owned singing-job cancellation and progress are reused; invalid duration is blocked before creating a project/job.

Validation: 10-second Whereabout accompaniment audition produced finite aligned strings, winds and remainder files in exports/singing/strings-winds-audition, with source reconstruction error below 1e-5. Production 3-second prepared-parts job passed seven-part alignment, exact source-part sum within 1e-5, unchanged guitar/piano/bass/drums and peak-protected mix checks. Frontend suite passed 169 checks (two optional skipped), plus the new finer-part backup/path test; 59 Rust tests and final build passed, bundled scripts refreshed. User listening, in-app extraction/replacement/save and Stop checks remain.


### Strings/winds listening failed; extraction demoted to audition — 2026-10-12

User tested Reach Out to the Truth and Whereabout of the Stars and reported quiet noise rather than recognizable strings/winds. Earlier file-integrity, alignment and exact-sum checks did not establish instrument separation quality. This supersedes the earlier prototype's listening-readiness implication. Original covers and user-saved outputs are preserved.

Checked standalone CLAP versus separator-checkpoint text projection/embedding weights: exact matches, so no observed encoder-weight mismatch. Known isolated violin/flute samples are nearly reconstructed, but that is a trivial one-source test. Specific piano/harp/violin/flute prompts on the same Whereabout excerpt return highly similar source-correlated outputs, providing no reliable instrument identity. A known simultaneous violin/flute mixture with distinct timing showed SI-SDR improvement of -0.116dB for violin and +0.102dB for flute: essentially no separation improvement for this test. Reports/audio are in exports/singing/separator-query-comparison and exports/singing/separator-mixture-check. These tests do not prove general model failure, but do not support useful strings/winds extraction in Mana yet.

Changed Music Studio finer extraction to an experimental audition. It creates preview-only outputs, provides separate strings/winds/remainder audition buttons, and requires an explicit Keep this audition in library action. It no longer automatically inserts a new library project on extraction success. Library cap checked before saving; changing the selected project or generating another preview clears the audition. Clear text warns about leakage/noise and unconfirmed instrument presence. Existing files, covers, voices, replacements and standard part separation remain available. Frontend build passed.

Next quality work must compare a more suitable separator or model on controlled mixtures plus real audible instrument sections, and obtain listening approval before treating finer source extraction as usable. Numerical file checks or louder normalization must not substitute for recognizable separated audio.

### Banquet separator candidate prepared — 2026-10-12

Prepared an offline Banquet/query-bandit audition using the official MIT source and recommended ev-pre-aug checkpoint from Zenodo record 13694558. Audio queries use our violin/flute samples; tests compare a known overlapping mixture against its true sources and audition a ten-second Whereabout accompaniment section at 80 seconds. Runner: data/banquet_audition.py; outputs: exports/singing/banquet-separator-audition. Strict checkpoint loading, official size/MD5 validation, finite aligned output and controlled SI-SDR reporting are required. Dependencies are isolated; current app behavior and saved library remain unchanged.

Official download attempts failed with gateway/time-out and certificate errors; TLS verification was retained. User is downloading the checkpoint manually and will notify when placed in data/query-bandit/checkpoints. No Banquet audio or quality result is available yet. Test and listening review must precede integration. SAM Audio was also considered, but official gated checkpoints require access not available in this session.

### Banquet verified and auditioned; quality gate not passed — 2026-10-12

User supplied the official ev-pre-aug.ckpt. Exact size and official MD5 matched; strict model loading passed, including all PaSST query-encoder weights. Local GPU inference completed for the controlled violin/flute mixture and Whereabout accompaniment at 80–90 seconds. Tested both raw tiled sample queries and trimmed/RMS-normalized queries.

Controlled SI-SDR improvement: raw violin +1.279dB; raw flute -8.045dB. Trimmed normalized queries: violin -0.859dB, flute -6.265dB. Flute outputs were nearly silent. Query preparation did not resolve the separation problem. Banquet is not ready for app integration with these references; these narrow synthetic-reference results do not establish general model failure. Real-song outputs are auditions, not confirmed instrument stems. Output report and audio: exports/singing/banquet-separator-audition. Listening copies apply level adjustment only, explicitly distinguished from raw results. Current app remains unchanged and finer extraction remains audition-only. Next investigation should use representative real instrument queries or an alternate separator before accepting strings/winds extraction.

### Recorded sax/piano controlled audition — 2026-10-12

Prepared a 10-second known mixture from recorded Weresax alto and Accurate-Salamander piano notes, retaining separate truth tracks and using separate query phrases. This is a sample-based controlled test, not a live performance or strings test. Banquet strict checkpoint loading passed. Piano SI-SDR improvement +7.376dB; sax -21.192dB with very weak output. This demonstrates useful piano selection in this case but does not support wind separation with the tested query. No app integration. Audio/report: exports/singing/banquet-recorded-samples-check; listening copies have level adjustment only. Runner: data/banquet_recorded_samples_check.py. Changed audition input resampling to scipy polyphase to avoid excessive memory consumption on recorded samples; app runtime unchanged.

### Sax-specific Demucs candidate audition — 2026-10-12

Kept Banquet piano as a separate candidate from existing Demucs piano extraction; Banquet sax remains rejected. Downloaded author Xavier Riley's MIT saxophone-specific checkpoint from https://huggingface.co/xavriley/demucs_v3_saxophone_separation . Verified SHA256 4a801bc00f0e21d476edef1d9fa25dbcb088e3bae0a4092e590167ae26dbe360. Strict loading worked with existing Demucs 4.1 runtime despite model card listing 3.0.6; outputs are Sax and BackingMono. Author notes high-register limitations. This targets sax, not all winds or strings.

Runner data/sax_demucs_audition.py produced aligned finite 10-second controlled-mixture and Whereabout 80–90 second auditions. Known recorded sax/piano mixture sax SI-SDR improvement +4.554dB, versus Banquet -21.192dB on the same mixture. Real-song extraction does not establish sax presence. Raw and level-adjusted listening files plus report saved under exports/singing/sax-demucs-audition. User listening review pending; no app or library changes.

### Real sax recording audition prepared — 2026-10-12

User had no local sax recording. Found composer Kevin MacLeod's Mystery Sax via the official Incompetech catalog (ISRC USUAN1700082), documented tenor sax/percussion/synths and actual musician performance. Downloaded the freely published MP3 from the composer site; stored CC BY 4.0 attribution and excerpt/separation changes in data/separator-test-recordings/ATTRIBUTION.md, copied beside audition outputs. No dataset access gates bypassed.

Extended sax_demucs_audition.py with validated local input/start/1–30 second arguments; invalid duration test blocks before checkpoint load. Ran 30–45 second song excerpt through verified sax-specific Demucs; finite aligned Sax and BackingMono output. Original and level-adjusted listening files in exports/singing/sax-demucs-song-audition. No ground-truth stem available for this recording, so no accuracy metric claimed. User listening pending; app/library/song pool unchanged. This follows the earlier controlled +4.554dB sax test, and does not validate broader winds or strings extraction.

### User-selected Elvis sax passage audition — 2026-10-12

Ran user-supplied Elvis Special Theme (Final Ver.) Bravely Default II OST.mp3 from 60–75 seconds through the verified sax-specific model. Finite aligned original/Sax/BackingMono files and level-adjusted listening copies saved separately in exports/singing/sax-demucs-elvis-audition, with source notes. Earlier Mystery Sax audition preserved. No accuracy claim without ground-truth stems; listening review pending. Not added to library/song pool and no license determination made. Runner now supports an explicit output directory for keeping song auditions separate.

### Whereabout matched sax/piano listening comparison — 2026-10-12

At user request, ran sax-specific Demucs and Banquet piano independently on the same original Whereabout accompaniment excerpt, 80–95 seconds. Banquet piano queried with recorded Accurate-Salamander piano phrase from the controlled check; output finite and aligned. Sax output finite and aligned. Original and separate level-adjusted auditions saved under exports/singing/whereabout-sax-piano-audition; raw outputs/reports retained. These are independent estimates, not non-overlapping stems suitable for summing. No ground-truth score or confirmed sax-presence claim. Listening review pending; no app/library changes.


### Optional sax and Banquet piano extraction connected — 2026-10-13

Music Studio → Review instrument parts → Optional instrument extraction now offers Audition sax and Audition Banquet piano for saved 1–30 second accompaniment sections. Both use the full saved accompaniment, including on a project with existing Demucs parts. Each generates an extracted part and a signed remainder that reconstruct the original accompaniment, rather than adding an overlapping estimate on top of original stems. Preview each part and Keep this audition in library to save a separate project. Existing covers/Demucs parts remain in their original projects. The saved extraction project has standard Include in mix checkboxes, volume, replacement choices, Preview checked/all and Save mix; sax-extracted and piano-banquet labels/mute/levels survive validation/backups and reviewed-mix saves.

Added bundled scripts/optional_separators.py: verified sax-specific Demucs checkpoint and strict-loaded Banquet piano checkpoint; local GPU when available, CPU fallback. Banquet uses isolated dependencies and a retained 10-second recorded piano query under data/separator-references/piano.wav. Bounded eight-second windows with overlap-add prevent large GPU allocation; output is aligned to the 24k job audio. No audio uploads or automatic model downloads. Backend rejects oversized ranges and missing model/query files before creating a job. Owned-job Stop behavior is reused. Existing strings/winds AudioSep audition remains experimental and separately available; broad winds/strings are not declared ready.

Validation: frontend build passed; existing frontend suite passed 170 checks with two optional skipped, and the new optional-extractor backup test passed. 59 Rust tests passed. Production sax and piano extraction modes on a three-second Whereabout section passed finite/aligned audio and exact extracted-plus-remainder reconstruction within 1e-6. Model hashes and strict loading verified. User in-app checks pending: audition/save sax, audition/save Banquet piano, checkbox previews/save/reopen, and invalid range/Stop.


### Unified separator menu; keyboard/trumpet research — 2026-10-13

Merged standard and optional extraction controls into one visible Separate instruments panel at the top of Review instrument parts. One Separator dropdown lists standard Demucs guitar/piano/bass/drums, alternate Banquet piano, dedicated sax Demucs, and AudioSep strings/winds explicitly experimental. Shared start/duration controls and one Audition selected separator action replace the scattered prepare/extract buttons. Standard Demucs now follows the same preview-only audition and explicit Save audition to library flow. Per-part preview buttons show all returned parts; audition title identifies which result is loaded. Original projects and mix-checkbox workflows remain unchanged. Standard limit 60 seconds; optional limit 30; existing preflight/backend validation retained.

Keyboard/trumpet research: official MVSep Mega 53 model release https://github.com/ZFTurbo/Music-Source-Separation-Training/releases/tag/v1.0.21 supports keys, digital-piano, piano, organ, synth, trumpet, brass and other families. Author recommends at least 16GB VRAM, warns individual-stem quality may be below specialized models and outputs can overlap. Laptop is 8GB, so do not declare compatibility or integration before bounded/CPU trial and listening review. The hosted newer version differs from public weights; no audio uploaded. Keyboard should be labeled by subtype rather than silently equated to acoustic piano. New targets remain next-stage auditions, not enabled menu entries.

Validation: build passed, frontend regression suite 171 passed with two optional skipped. UI checks pending: find all four choices in the one menu, audition/save standard parts, audition/save optional piano or sax, and verify duration errors/Stop and original project preservation.


### Mega-53 keyboard/trumpet candidate audition — 2026-10-13

Downloaded official MSST source and MVSep Mega-53 v1 release https://github.com/ZFTurbo/Music-Source-Separation-Training/releases/tag/v1.0.21 . Verified release SHA256: config 7e198062a251587088adb91215a4f44ab59e67bd62fcc805cf54d6e7dfc51103; checkpoint c62820893bbf86d4e734f966bd142d9157cfc8bb8e79e9d8f9ea553f3ff3519f. Checkpoint size 1368919887 bytes. Three inference dependencies isolated in data/mega-packages; existing runtimes unchanged. Strict model loading passed with official configuration; tuple tags safely converted to tuples without evaluating arbitrary YAML objects.

Runner data/mega_separator_audition.py uses upstream active_stem_ids to run only trumpet, digital-piano, keys, organ and synth outputs, four-second windows/three-second hop with overlap-add, inference/autocast float16 and batch one. RTX5070 laptop 8GB peak allocated memory about 2.858GB for this test. This validates short selected-output inference only, not official full 53-stem/long-window memory behavior.

Known four-second LiveHQ trumpet plus Rhodes/electric-piano mixture: SI-SDR improvement +17.668dB trumpet, +14.125dB digital-piano, +16.441dB keys. Organ nearly absent; synth not a correct target for this mixture. These are sample-based controls, not a live performance. Whereabout 80–90 second real accompaniment produced useful-audition-sized keys/digital-piano output and near-silent trumpet, without asserting instrument presence from amplitude. Raw/aligned finite results, truths, original, level-adjusted listening copies and report in exports/singing/mega-keyboard-trumpet-audition. Controlled test about 2.14s inference; song about .90s, excluding model loading/rendering/download. Keys/digital-piano overlap and are alternative estimates, not additive stems. Listening approval pending. No app/menu integration or audio upload.


### Keyboard, electric piano and trumpet wired — 2026-10-13

Added Keyboard / keys, Electric piano and Trumpet choices to unified Review instrument parts → Separate instruments. Uses approved Mega-53 model locally with one selected output, four-second/three-second-hop overlap-add, GPU autocast and CPU fallback. Existing verified models/dependencies remain in project data; no downloads/audio uploads during extraction. Each 1–30 second audition creates its named extracted part and a signed remainder preserving the saved accompaniment. Explicit preview/save remains required; originals kept. Saved parts support checkbox/volume, replacement instruments, preview checked/all, reviewed-mix saving and backup labels. Keyboard and electric piano are alternatives with possible overlap, explained in menu.

Backend preflight checks range and model/config presence before spawning a job. Production verifies checkpoint SHA256 and strict weights load. New labels: keyboard-extracted, electric-piano-extracted, trumpet-extracted. Bundled optional separator script refreshed via Rust build.

Validation: frontend build passed; 171 frontend checks passed with two optional skipped; 59 Rust tests passed. Extended backup test preserves new labels alongside sax/piano with muted state/levels. All three production modes on a three-second Whereabout section passed finite aligned audio and extracted-plus-remainder reconstruction within 1e-6. Listening approval was obtained on earlier Mega-53 auditions; in-app control/save checks remain: all three appear and audition, save with original retained, checkbox/volume preview then save/reopen, invalid range and Stop.


### Original-song generation stage 1 — 2026-10-13

Added Original song tab to the full-size Music Studio. Inputs: title, 1–2000 character prompt, Gentle piano/Light acoustic guitar/Jazz/Anime-inspired rock/Synth-pop, instrumental toggle, optional English lyrics up to 6000 characters, 10–180 second full duration, seed 0–2147483647. First make an approximately 15-second preview; full generation is enabled only for matching prompt/lyrics/style/instrumental/seed. Duration and title can change without invalidating the creative settings. Longer song is a newly generated rendition, not an exact extension of the preview. Actual generated duration is read from the WAV.

Reuses existing read-only C:/AI/acestep.cpp/build/Release/ace-lm.exe and ace-synth.exe plus installed GGUF models in C:/AI/Manaverse-BGM-Generator/models. No new model downloads or changes to the other projects. New bundled scripts/original_song_job.py plans caption/lyrics/audio codes then renders with base Q8 model at 50 steps. Original generated audio and request/enriched plan/seed metadata live in exports/singing/original-*; preview jobs are excluded from discovery and do not enter library automatically. Full songs persist as original projects and are rediscovered with actual title/duration/prompt/seed/lyrics. Audio stays external to JSON backups.

Instrumental is the default. Lyrical generation uses a generated guide singer, explicitly not Mana voice. Play generated audio/Generated lyrics are available after generation. Create Mana cover opens the existing cover form with generated audio, voice separation and whole-song conversion selected; the user reviews conversion settings and starts the established Mana voice pipeline. Saved lyrical originals expose the same action under Song details. No silent voice conversion or claim that ACE-Step output is Mana. Original instrumentals play/export directly; source review/mix needs separated singing stems. Chat pool approval remains separate.

New original_song_start native command validates inputs/runtime/model presence before job creation and shares the owned singing-job slot. Cancellation kills only the original job's owned process tree on Windows, covering the native child; other singing job behavior remains unchanged. Frontend timeout is 30 minutes. No local web server required. Original-only draft actions do not edit library metadata before a saved project exists.

Validation: local 15-second instrumental native audition rendered 14.24s stereo48k WAV; production lyrical draft with original test lyrics rendered 14.24s finite WAV; production 60-second instrumental rendered exactly60s and retained request/results. Frontend build passed; 172 frontend checks passed, two optional skipped. 61 Rust tests passed, including original request boundary validation, actual owned child-process cancellation, and original mix-only discovery compatibility. Metadata/seed/lyrics backup and preview fingerprint test passed. Listening quality and manual UI acceptance remain for the user. High-note/trembling voice conversion issue remains deferred.

Manual checks: (1) restart Mana, Original song tab, make/play short preview; (2) create 30–60 second full song, reopen/restart and verify metadata/play/export; (3) turn off Instrumental, use own lyrics or blank for automatic English lyrics, preview then open Create Mana cover; (4) change prompt/seed to require a new preview, reject invalid duration/seed, and Stop during generation.

### Cover vocal diagnosis auditions — 2026-10-13
Prepared `exports/singing/cover-diagnosis-2026-10-13` using the same existing 12-second extracted guide, approved default-r2 reference, seed 42 and guidance 0.7. Vocal-only comparisons: extracted guide, 30 steps, 50 steps, and 50 steps with the existing conservative F0 smoothing. Listening exports use common RMS target 0.10 with peak ceiling 0.95; no backing, reverb, pitch shift or note quantization. Converted duration is 11.993 seconds versus 12-second guide. All generated samples were finite. App defaults and approved song pool remain unchanged. Listening approval is pending.
Earlier smoothing metrics barely changed guide pitch (adjacent-change median 5.924 to 5.878 cents); this does not establish that pitch tracking is the source of the perceived trembling. Compare guide versus conversion first, then isolate step-count and smoothing changes. Next reference comparison or fine-tuning depends on that audition; no promised quality improvement from additional diffusion steps.
Reproducible runner: `scripts/audition-cover-diagnosis.py`; manifest `comparison.json` records settings and levels. The initial sandbox attempt stalled in audio loading; the owned worker was stopped and successfully rerun with native-library access.

### Singing-reference comparison — 2026-10-13
User preferred the 50-step pitch-smoothed candidate but still heard trembling. Prepared `exports/singing/singing-reference-audition-2026-10-13`: previous candidate versus the same 12-second guide converted with an eight-second isolated vocal from the previously approved current-voice cover `1791658128634-current-voice`. Both use seed 42, guidance 0.7, 50 steps and conservative pitch smoothing, with matched RMS and no accompaniment. Both outputs are 11.993 seconds and finite. This reference is itself converted audio, so it may recycle artifacts; it is an exploratory conditioning test, not a clean ground-truth singing dataset or approved training material. App defaults and pool unchanged. Listening approval pending. Reproducible runner: `scripts/audition-singing-reference.py`.

### Lower-key vocal auditions — 2026-10-13
Prepared `exports/singing/cover-key-audition-2026-10-13` comparing original key, -2 and -4 semitones. Same 12-second guide, derived Mana singing reference, seed 42, 50 steps, guidance 0.7, F0 conditioning and conservative pitch smoothing; automatic F0 adjustment disabled. All audition WAVs are vocal-only, common RMS target 0.10/peak ceiling 0.95, finite, and 11.993 seconds long. Original-key control reuses the identical previous conversion. No production UI/defaults or approved clips changed. Optional worker parameter `semi_tone_shift` defaults to zero and rejects booleans, non-integers and values outside -12..12 before loading audio. Runner: `scripts/audition-cover-key.py`. Listening approval pending; key changes do not establish a cure for trembling. A finished transposed mix would also require matching accompaniment transposition.

### Legacy Applio singing comparison — 2026-10-13
Read existing `C:/AI/Applio` and `C:/AI/ManaAI` without changing their configurations or models. Legacy core/rvc.py uses VoiceConverter, ContentVec, FCPE, volume envelope 1.0, protect 0.33; affinity profiles choose index 0.70–0.85 and speech pitch +6..+9. Singing audition deliberately preserves original key (pitch 0) with index 0.70, no autotune, denoise or postprocessing. Existing model/index: `C:/AI/ManaAI/models/rvc/ManaVoicev1.pth` and `.index`; detected F0-enabled RVC v2, 40 kHz HiFi-GAN.
Applio's bundled env failed importing copyreg; used legacy Mana's configured `.venv/Scripts/python.exe` successfully instead. No installation repair attempted. Offline model loading and disabled bytecode; output and Numba cache stay in current project. Runner `scripts/audition-applio-cover.py`.
Outputs `exports/singing/applio-cover-audition-2026-10-13`: same 12-second extracted guide converted with FCPE and RMVPE, matched RMS target 0.10/peak cap 0.95, vocal-only, previous Seed-VC candidate copied as control. Both outputs finite, audible and 11.98 seconds. CPU startup/import/model preparation 19.39s; FCPE conversion 13.93s, RMVPE 4.25s. Timing includes extractor setup and sequence cache effects: RMVPE runs second with shared voice/embedder models warm; not a controlled speed benchmark. Listening approval pending; no app integration/default or approved song changes.

### Whereabout FCPE audition at 2:50 — 2026-10-13
User preferred FCPE's lesser trembling and requested a longer Whereabout test starting 2:50. Used saved full-song guide vocal `exports/singing/1791669063502/guide-vocals.wav`, 170–200 seconds, with existing legacy Mana model/index, original key, FCPE, index 0.70, protect 0.33, volume envelope 1.0, ContentVec; no autotune, denoise or postprocessing. Saved `exports/singing/applio-whereabout-170s-2026-10-13/original-vocal.wav` and `mana-fcpe.wav`, common RMS 0.10/peak ceiling 0.95, vocal-only. Finite audio and duration verified: guide 30s, Mana 29.98s. CPU conversion 11.05s plus startup/model loading 4.77s in this run. Full download English Whereabouts cover duration is 288.078s matching saved stem's 288.044s; the other similarly named download is only 12.024s. App, legacy configurations and approved pool unchanged; listening approval pending. Runner `scripts/audition-applio-whereabout.py`.

### Alternate vocal extraction at 2:50 — 2026-10-13
After user heard echo/doubling in the Demucs guide where FCPE trembles, extracted original downloaded Whereabouts English cover at 170–200s with installed Mega 53-stem BS-Roformer: lead-vocal, back-vocal and combined vocal outputs. Local GPU, verified checkpoint SHA256, 4s windows/3s hop overlap-add; no new downloads. Raw estimates stored as FLOAT (lead peak 1.098 remains unclipped); listening copies normalized independently to RMS 0.10 with peak cap 0.95. Independent heads are estimates, not additive ground-truth parts. Backing-track audition amplification is documented (gain 2.095); its apparent loudness is not evidence of original balance.
Converted lead-only and combined-vocal estimates using unchanged legacy Mana model/index, FCPE, pitch 0, index 0.70, protection 0.33, ContentVec, no autotune/denoise/postprocessing. Both finite and 29.98s; CPU conversion 10.12s/9.40s respectively. Previous Demucs-FCPE control copied without regeneration. Outputs `exports/singing/vocal-extraction-170s-2026-10-13`; extraction and conversion manifests preserve settings and levels. Original mix and extracted tracks available for listening to distinguish harmonies/reverb from separator artifacts. No claim that alternate extraction is cleaner until listening; no app defaults/configurations, legacy installations or pool changed. Runners `scripts/audition-vocal-extraction.py`, `scripts/audition-applio-extractions.py`. Initial checksum helper updated for existing Python3.10 before successful extraction. Listening approval pending.

### Lead-only FCPE versus Seed-VC — 2026-10-13
User selected Mega lead-only extraction and requested engine comparison. Same raw 170–200s lead-only stem supplied to existing RVC FCPE candidate and Seed-VC (50 steps, guidance .7, seed42, pitch smoothing, original key, previously derived eight-second Mana singing reference). RVC result reused exactly; Seed-VC newly generated. Vocal-only RMS-matched 0.10/peak cap .95 auditions at `exports/singing/lead-engine-comparison-2026-10-13/1-fcpe.wav` and `2-seed-vc.wav`. Finite sample checks and duration checks passed: 29.98s FCPE /29.989s Seed-VC. Seed-VC worker total40.05s including loading, so not directly comparable with FCPE's earlier conversion-only10.12s. This compares whole engine candidates and their established conditioning, not pitch trackers in isolation. Production defaults, pool and legacy installations unchanged. Listening approval pending. Runner `scripts/audition-lead-engines.py`; manifest records source, reference, levels and timing.

### Approved lead-only → zero-shot Seed-VC cover flow — 2026-10-13
New Music Studio covers default to Mega lead-only extraction, Seed-VC's F0-enabled 44.1 kHz singing model, 50 steps, guidance 0.7, seed42 and conservative guide pitch smoothing at original key. The approved eight-second derived singing reference is copied to stable `data/custom-voice/references/mana-v2/singing.wav` with provenance; chat voice configuration is unchanged. Create-cover form exposes Lead only (recommended) / Voice & harmonies (Demucs), plus a checkbox to use Mana's singing reference or the selected chat reference. Dry vocal input can skip separation.
Lead extraction runs in a hidden owned subprocess using the installed Mega checkpoint and short overlapping windows; its GPU model exits before CPU Seed-VC conversion. Stop now terminates the cover worker's owned process tree. Missing separator setup is rejected before native job folder creation; worker verifies the checkpoint checksum and refuses silent fallback. Resource bundle includes cover_lead.py and singing_pitch.py; explicit project data root supports packaged workers. Lead and backing are scaled together if necessary before PCM encoding to prevent clipping. Backing is original mix minus the combined-vocal estimate, rather than original mix minus lead, to avoid deliberately retaining the original singer's backing harmonies. Extraction remains estimated and can contain artifacts. Input files and old cover audio remain unchanged.
Cover metadata/backups/discovery preserve extractor choice; old entries without this field retain Demucs metadata. FCPE remains an audition fallback and is not integrated or selected as production default. Original-song guide-to-cover uses the same Create cover flow.
Validation: 173 frontend tests passed, two optional skipped; build passed; 61 Rust tests passed including owned-process-tree termination. Production 30s whole-input smoke verified GPU extraction → CPU conversion, valid duration and finite/unclipped guide, backing, vocal and mix. Output `exports/singing/production-lead-cover-smoke-2026-10-13`. Listening approval of this production run remains a manual check.
Manual acceptance after restarting Mana:
1. Create a Whereabout excerpt starting170s, length30s, Lead only and Mana singing reference enabled; listen to Mana vocal for the approved stability.
2. Play Full mix and Instruments; confirm alignment, backing volume and absence of obvious doubled original lead.
3. Test Whole song or a dry sung guide with separation disabled, then reopen Music Studio and verify older covers still play.
4. Stop while extracting; confirm processing stops and another cover can start. Demucs remains selectable for comparison.

### Local trembling report near 1:12 — 2026-10-13
User's new full Whereabout cover is `exports/singing/1791861784048` (Mega lead, Seed-VC50, pitch smoothing, seed42, singing reference). Extracted original mix, actual guide and full converted vocal at 62–82s into `exports/singing/whereabout-72s-diagnosis`; normalized listening copies with no accompaniment for vocal stages. Rerendered the same saved lead with identical voice settings as a separate20s conversion; original full output preserved. Rerender changes sequence context/RNG progression and is a candidate, not proof of a chunk-boundary defect.
Guide RMVPE trace at70–75s:454 voiced frames,2 voicing transitions, no adjacent voiced pitch jumps over600cents; range228.79–414.26Hz. Existing smoothing leaves this range effectively unchanged. No evidence from these checks for an octave-jump or rapid voicing-flicker correction; they do not rule out extraction/timbre artifacts or finer pitch instability. Input and candidate audio finite; loudness matched for audition. App settings and pool unchanged. Await comparison of full-cover vocal vs local rerender (1:12 occurs10s into clips) before selecting a repair or changing pipeline. Runner `scripts/diagnose-cover-72s.py`; pitch trace and manifest saved.

### Combined-vocal local repair candidate near1:12 — 2026-10-13
Following user's observation of echo in the lead at clip11s (~73s song), recovered the saved combined-vocal estimate as source-segment minus backing-extracted (both raw FLOAT, saved before production PCM scaling). No new model extraction needed. Compared normalized lead and combined guides at62–82s, and converted combined guide with unchanged Seed-VC50, guidance.7, seed42, pitch smoothing and singing reference. A separate full vocal candidate replaces only70–77s with this local conversion and400ms linear crossfades. All floating samples outside that patch are exactly unchanged; original full cover and mix are untouched. The combined estimate may still contain backing voices/reverb; no assertion of cleaner sound or solved echo without listening. Files finite, unclipped and valid duration; output `exports/singing/whereabout-72s-combined-candidate`. Manifest records recovery method, patch region/gain and listening approval=false. Full repair candidate is vocal-only; approved integration/remix is pending listening. Runner `scripts/audition-cover-local-repair.py`.

### Dedicated vocal de-reverb audition — 2026-10-13
Combined-vocal alternative still retained echo according to user; tested author anvuew's mono Mel-Band Roformer de-reverb checkpoint (SDR20.4029), source https://huggingface.co/anvuew/dereverb_mel_band_roformer, author-listedGPL3.0, revisioncef05ad. Downloaded913097978bytes into data/vocal-dereverb; SHA256 verifiedf099ee717eb57fb0ad5eb0e7c9ad6787c36168140b61ce2b158b90c2c4ecee79. Existing MSST code/dependencies reused, checkpoint loaded weights_only=True and strict state validation. No downloads to legacy installations; no recording uploaded.
Cleaned only existing62–82s lead with GPU8s/6s overlap-add; saved original, cleaned and removed-material auditions at exports/singing/whereabout-72s-dereverb-audition. Removed-material RMS0.0180 vs original lead0.1436; separately normalized removed-material audition gain5.547, so its listening loudness does not represent original balance. Small removed energy does not establish successful echo removal. Author notes mono variant stronger on reverb but less able to remove harmonies and instrument leftovers; avoid assuming it handles a doubled lead.
Converted cleaned guide with unchanged Seed-VC50/guidance.7/seed42/pitch-smoothing/singing-reference. Baseline is the previous uncleaned20s local rerender with the same context, not the entire-song conversion, to isolate input cleanup. Finite samples and duration verified. App defaults, original cover, pool and legacy models untouched; listening approval pending. Runners scripts/audition-vocal-dereverb.py and scripts/audition-dereverb-conversion.py; cleanup.json/conversion.json preserve provenance and levels.

### Harmony-suppression alternative at1:12 — 2026-10-13
User rejected mono de-reverb: echo persisted. Tested author's original anvuew Mel-Band Roformer SDR19.1729 weights, which the author reports can partially suppress noncentral harmonies and separation leftovers; this is an alternate cleanup model, not a guaranteed dedicated double-track separator. Downloaded from author revisioncef05ad to data/vocal-dereverb/harmony-model.ckpt,913107578bytes, SHA2569262877b87e9ebb0fb808a456b0a411fa677f5df31c8383c1254af531c078970 verified; GPL3.0 author label recorded. No audio uploaded. Reused existing MSST dependencies and strict weights-only checkpoint loading.
Cleaned same62–82s lead, GPU8s/6s windows. Original RMS0.1436, cleaned0.1378, removed0.0220; separately normalized removed-material gain4.554 is for audition, not original balance. Seed-VC conversion uses same20s context/reference/50steps/guidance.7/seed42/pitch smoothing. All processed audio finite with valid duration; listening approval pending, no quality claim based on energy alone. Files at exports/singing/whereabout-72s-harmony-audition: before-lead/clean-lead/removed-material/before-mana/clean-mana plus manifests. Source/full cover/app defaults unchanged. Existing audition runners now accept explicit mono/harmony variant; previous outputs preserved. If the echo remains, this model has not isolated the problematic overlapping voice and should not be adopted globally.

### FCPE local fallback audition at1:12 — 2026-10-13
After lead/combined swaps and both cleanup weights failed listening checks, user authorized FCPE fallback on the same problematic lead. Ran existing legacy Mana runtime/model/index with FCPE, original key, index0.70, protection0.33, ContentVec, no cleanup/autotune/postprocessing, on the identical saved62–82s lead. Output19.98s, CPU conversion9.86s (model preparation+conversion10.40s). Independent candidate uses resampled FCPE only at70–77s,400ms crossfades, level matching with peak cap. Full vocal outside patch exactly unchanged in floating validation; original user's cover and mix files preserved.
At exports/singing/whereabout-72s-fcpe-repair: current-seed-vc.wav, fcpe-only.wav, hybrid-repair.wav, mix-repair-preview.wav, full-vocal-candidate.wav. Audition RMS0.10/peak0.95, finite/duration checked. Mix preview reuses saved backing balance via least-squares fitted coefficients (vocal0.45243/backing0.80000; fit residualRMS1.17e-5), adding only local vocal delta. No full mixed cover replaced, no app defaults/integration changed. Listening approval=false; do not claim this resolves the distorted note before review. Runner scripts/audition-fcpe-local-repair.py; comparison.json preserves settings, timing and patch scope.

## 2026-10-14 — Cover Builder and clearer navigation

Music Studio now separates Create (Cover a song, Cover Builder, Original song), Edit tracks and Chat clips. Advanced extraction settings are folded away; player and track icons include tooltips and accessible labels. Cover Builder uses the wider workspace alongside the library.

Add one clean sung vocal, convert it to Mana with the current zero-shot Seed-VC singing reference, and add instrument recordings individually. Up to 16 tracks support names, volume, mute and signed timing offsets (positive delays, negative trims). Import copies WAV/MP3/FLAC/OGG/M4A into a 44.1 kHz stereo WAV under exports/singing; source recordings are unchanged. Tracks can be up to one hour, subject to the existing 256 MB mix limit. Alignment is manual; this does not automatically match tempos.

Keep original instrument audio or choose a melodic replacement/drum kit. Make a replacement preview, listen, then apply it; Restore original remains available. Longer replacements render in sections of at most 60 seconds and are assembled into a complete track. Transcription still estimates notes and expression, so listening is required.

Preview the mix, then save it to the library. Saved builder projects retain track paths, gains, mute, timing, original paths and applied replacements. Open in Cover Builder restores editable tracks. Unsaved drafts survive tool/chat switches within the current app session; save before restarting. JSON backups contain metadata and paths, not audio files. The existing player receives aligned vocal/instrument stems for playback and mix controls.

Verification: production build passed; 175 frontend tests passed (2 optional checks skipped), 63 native tests passed. Native import verified resampling and unchanged source bytes. Browser inspection verified navigation, wide builder layout and draft-title retention across tool switches. Desktop conversion, replacement listening and save/reopen acceptance remain for the user.

Manual acceptance:
1. Open Songs → Create → Cover Builder. Check navigation, folded settings and icon tooltips; switch tools and confirm your draft remains.
2. Add a clean vocal and convert to Mana. Add two instrument tracks; adjust timing, volume and mute, then preview the mix.
3. Choose an instrument replacement, listen, apply it and restore the original. Save the mix to the library.
4. Open that saved cover in Cover Builder and confirm its tracks/settings return. Check older covers and Chat clips still play normally.

## 2026-10-14 — Backing vocals, karaoke lyrics and direct-track replacement fix

Fixed Cover Builder replacement jobs receiving a null companion-stem list: the native request now sends an empty list and the Python job accepts null/empty lists defensively. Verified a real three-second electric-piano replacement from the user's saved upload request, plus a deterministic regression covering both null and empty companion stems. Existing generated files and user sources are unchanged.

Cover Builder now offers Add backing vocal. Multiple backing voices count within the existing 16-track limit, each with its own gain, mute and timing. Keep the uploaded voice or convert it to Mana independently. Saved projects retain backing roles; the player vocal stem combines lead and backing voices, while the instrument stem excludes all voices. One lead vocal is still required.

The main Music Studio player has Generate lyrics and Edit / paste controls. Local Whisper transcribes the saved vocal (full mix fallback) into timed lines, saved in library metadata and JSON backups. Current English Whisper model supports English; multilingual models use automatic language detection. Lyrics highlight a whole line during playback and follow seeking, pause and restart. This is line-level karaoke, not word-level animation or new lyric composition. Wording and timing are estimates, especially for singing; paste/edit [mm:ss.xx] lines to correct them. Empty timed text clears the lyrics.

Lyrics jobs support cancellation, clean temporary WAV/JSON/log files on completion or stop, run locally without uploads, and reject audio beyond one hour before starting. Generation is explicit and only in the main Songs player; no chat lyrics feature was added.

Verification: production build passed; 177 frontend tests passed with 2 optional skips; 65 native tests passed. Installed Whisper produced timestamped JSON from the actual Mana singing reference; words were imperfect, confirming the need for editing. Browser layout confirms the backing-vocal control. Desktop listening and karaoke playback acceptance remain for the user.

Manual acceptance:
1. Retry Electric piano replacement in Cover Builder: preview should complete without the NoneType error.
2. Add backing vocals, adjust gain/mute/timing, optionally convert one to Mana, then preview/save/reopen the mix.
3. Select a finished song in the main player and Generate lyrics. Play, pause, restart and seek; line highlights should follow the song.
4. Correct words/times using Edit / paste, save, then reopen the song. Check saved lyrics persist and Stop cancels generation.

## 2026-10-14 — Whereabout piano melody audition

User requested piano-first melody preservation for Whereabout. Found that the shared replacement renderer reduces Basic Pitch's polyphonic detections to a single Viterbi melody for all instruments, discarding piano chords/independent overlaps. Added an audition-only piano path using independent detector events and the installed Accurate Salamander SFZ piano. Same-key re-strikes trim the earlier key's note-off; separate pitches keep their overlaps. Production render/defaults remain unchanged pending listening.

Audition uses the previously approved Banquet piano extraction at song 80–95 seconds (exports/singing/whereabout-sax-piano-audition/piano-raw.wav). Exports at exports/singing/whereabout-piano-polyphonic-audition: original-piano.wav, previous-monophonic.wav, candidate-polyphonic.wav, candidate/previous MIDI, notes.json and report.json. Matched listening RMS target .07 with peak cap .9; no original audio is mixed into either recreated candidate.

Verification: synthetic three-note chord/overlap and repeated-key ownership checks passed; real 15-second inference/render completed with finite samples. Old line31 notes, polyphonic245 notes, maximum11 simultaneous keys. These counts show retained polyphony, not accurate transcription; noise/harmonics from the extracted source may remain as extra notes. User melody/phrasing acceptance pending. No external model downloads or app setting changes.

2026-10-14 follow-up: auditioned the user-supplied UVR Piano MP3, first0–15 seconds, with the same polyphonic path and Accurate Salamander samples. Files: exports/singing/whereabout-uvr-piano-0-15-audition/original-piano.wav and candidate-polyphonic.wav (also prior mono recreation, guide WAV, MIDI, notes and report). Input MP3 read only. All listening files finite and15s, separately level-matched to .07RMS/.9peak cap, no original layered into the candidate.25 previous mono notes versus188 polyphonic notes, maximum8 simultaneous keys; note counts are not accuracy evidence. Listening approval pending; app defaults unchanged. Audition runner now accepts explicit source/start/duration/output folder.

2026-10-14: UVR piano0–15s note-filter audition at exports/singing/whereabout-uvr-piano-filtered-audition/filtered-piano.wav. Filters confidence below.40, weak notes shorter than.105s (strong short attacks retained), and weaker coincident octave/fifth harmonics. Retained notes keep pitches/onsets/ends unchanged, with full chord overlaps. Uses same Salamander samples and listening target as the preceding188-note candidate, no original mixed in. Synthetic chord, independent octave attack, short strong attack and weak coincident harmonic tests passed; finite15s audio/MIDI/report produced. This is an audition heuristic and can remove real soft notes; listening acceptance pending and production defaults unchanged.

2026-10-14: User preferred the188-note UVR polyphonic take to the97-note broad filter; retain that earlier take as baseline. New audition in exports/singing/whereabout-uvr-piano-attack-repair/attack-repaired-piano.wav merges36 weaker same-key repeat attacks into their prior sustains (152 events remain), instead of deleting quiet pitches/chords. Requires gap<=.16s, confidence<.55 and<=90% of prior attack, and no>=1.4x median key-energy rise in original CQT around that onset. Merged notes extend the prior end, preserving their entire sounding interval; other note pitches/onsets/ends unchanged. Same Salamander samples and listening-level target; no original layered into render. Synthetic chord preservation, source-supported re-strike protection, input immutability and merged sustain checks passed; rendered audio finite and15s. MIDI, notes and heuristic decisions saved in report. Listening acceptance pending, app defaults unchanged. This heuristic may still mistake soft real re-strikes for decay fragments.

2026-10-14: User requested removing weak detections only from the preferred188-note UVR piano take. Audition at exports/singing/whereabout-uvr-piano-weak-only-audition/weak-removed-piano.wav removes74 events with confidence<.40 and retains114. No duration/harmonic filters, merging, pitch changes or retiming. Same Salamander patch, velocity mapping and exact playback gain as preferred take; no post-filter loudness boost. Assertions verify retained notes unchanged, exact counts,15s finite audio and no clipping. MIDI/notes/report saved. Lower confidence is not proof a note is false; listening acceptance pending. Prior candidates and app defaults unchanged.

2026-10-14: User accepted weak-only114-note candidate but flagged extra strong notes around4s. Source CQT check showed near-contiguous repeat D#3 at3.949s and B3 at4.438s without a fresh key-energy rise (.92x/.83x respectively); nearby E4 at3.914s had3.23x rise and was retained. Targeted audition merges only these two repeat attacks into prior sustains (112 events), preserving other notes, playback gain and samples. Output exports/singing/whereabout-uvr-piano-4s-repair/targeted-piano.wav plus MIDI/notes/report. Assertions verify exact two merges, other pitches/onsets/confidence unchanged, no shortened ends, finite15s/no clipping. Decay/no-rise is evidence for a suspect attack, not proof of note truth; listening acceptance pending. App defaults and prior candidates untouched.

2026-10-14: User accepted targeted4s correction as closer and approved extending approach across the remaining0–15s passage. New audition exports/singing/whereabout-uvr-piano-full-passage-repair/passage-repaired-piano.wav applies identical near-contiguous same-key source-energy rule across15s, starting from accepted weak-only114-note candidate.43 suspected repeat attacks merged into earlier sustains,71 events retained. All original sounding intervals/pitches retained via same-key merges; no retiming or fresh pitch additions. Assertions ensure accepted3.95s/4.44s repairs retained, unmerged notes unchanged except extended ends, finite15s audio/no clipping, exact prior playback gain. MIDI/notes/report saved. Fresh rise protection usesCQT median1.1x threshold; source evidence is heuristic and may suppress real soft re-strikes, so listening approval remains required. Best targeted4s candidate and app defaults preserved.

2026-10-14: User accepted full-passage melody but reported soft original notes rendered too strongly. Dynamics audition exports/singing/whereabout-uvr-piano-dynamics-audition/dynamic-piano.wav uses identical71 approved notes/pitches/onsets/ends. Estimates key strength via source CQT75th percentile15–140ms after attack and maps relative to90th percentile into MIDI15–95; actual range21–95 versus old70–94. Same Salamander patch, global listening RMS matched to preceding candidate(.0541468) with.9peak cap; no per-note count/timing changes. Per-note velocities now an optional validated renderer argument; normal app calls/default dynamics unchanged. Monotonic loudness/invalid velocity checks, exact note persistence, finite15s/no clipping and existing direct-track replacement regression passed. MIDI/strengths/velocities/report saved. Spectral strength is an estimate, not measured original MIDI velocity; listening approval pending.

2026-10-14: User requested weak original notes also sound weak. Soft-dynamics audition exports/singing/whereabout-uvr-piano-soft-dynamics/soft-dynamic-piano.wav uses the same71 approved notes and cached source attack strengths. Replaces15–95 curved mapping with linear MIDI1–95 (MIDI1 minimum nonzero note-on), removing the artificial velocity15 floor and weak-note-lifting power curve. Reuses previous playback gain with peak-reduction-only cap; no upward RMS normalization. Tests assert all new velocities <=previous, monotonic strength mapping, exact note preservation, finite15s and gain not increased. MIDI/notes/report saved. Weak detections removed in prior accepted pass are not reintroduced; source dynamics remain estimated from CQT. Listening acceptance pending; app defaults unchanged.

2026-10-14: User still heard weak notes too strongly after soft MIDI mapping. SFZ inspection confirms amp_veltrack98.5 and velocity layers; do not claim the patch ignores velocity. New direct-attenuation audition exports/singing/whereabout-uvr-piano-direct-dynamics/direct-soft-piano.wav preserves71 notes/times and prior MIDI velocities, uses minimum of normalized source-derived velocity and detection confidence above.40 to choose direct layer gains1/.5/.25/.125 (0/-6/-12/-18dB). Independent sampled layers are summed, no note dropped, no source mixed in, no upward RMS boost. Groups are heuristic estimates of weakness, not known original MIDI dynamics. Assertions verify each note rendered once, exact note persistence, finite15s/no clipping and gain not increased. Report saves per-note gains/counts; listening approval pending and app defaults unchanged.

2026-10-14: User requested a small overall boost while further softening weak piano notes. Balanced audition exports/singing/whereabout-uvr-piano-balanced-dynamics/balanced-piano.wav preserves71 notes/timing and prior MIDI velocities, uses layer gains1/.4/.18/.08 versus preceding1/.5/.25/.125, then applies requested+1.5dB global gain with.9peak cap. Main group unchanged before global boost; softer groups remain lower even after boost. Finite15s, exact note persistence and cap assertions passed. Report records requested/applied boost and peak. Prior auditions and app defaults retained; listening approval pending.

## 2026-10-14 — Approved piano recreation integrated

User approved balanced piano candidate (softer weak notes plus1.5dB boost). Prepared source piano/piano-banquet → Piano with Separate libraries now uses render_piano_preserving: polyphonic piano detection, confidence>=.40 filtering, source-key no-rise repeat merging with preserved sustain, linear source MIDI dynamics and direct1/.4/.18/.08 audio layers plus1.5dB. Existing piano SFZ variants retain their selected patch. Guitar/other source parts and other instrument destinations/banks retain prior routes.

Automated check on the same UVR0–15s guide reproduces all71 approved note events exactly; rendered waveform at comparison gain differs by at most.0000305176 from the approved PCM16 audition (one quantization step). Existing mix-stage loudness matching and volume controls remain; app absolute playback loudness may differ from the level-matched audition. Routing regression verifies piano/piano-banquet select the new method and guitar does not. Existing null/empty companion-stem regression passed. Native tests/build refresh verified separately. The approved audition remains at exports/singing/whereabout-uvr-piano-balanced-dynamics/balanced-piano.wav.

Manual checks after restarting Mana:
1. Cover Builder: import isolated piano, Original instrument=Piano, Try a replacement=Piano, then Make replacement preview. Use the same0–15s source for direct comparison.
2. Confirm melody, sustained overlaps and soft-note balance, especially around4s.
3. Apply/save/reopen the mix; adjust piano volume independently of Mana vocal.
4. Existing guitar/sax/drum replacements and original-track restore still work.

This is an estimated transcription/dynamics method approved on one passage, not a guarantee of exact notes on every recording. Remaining sources/instruments still need quality work.

## 2026-10-14 — Guitar performance first audition

User moved on from approved piano and authorized guitar work, starting clean then distorted. Reused existing isolated Reach Out to the Truth guitar at exports/singing/arrangement-1791744247383209600/guitar.wav. New clean-guitar audition in exports/singing/guitar-performance-9-19-audition covers9–19s, rendered with full19s context. Files: original-guitar.wav (distorted source), current-clean-guitar.wav, candidate-clean-guitar.wav; full-context MIDI/notes/report retained.

First pass holds current48 melody pitches and attack timing unchanged. Extends26 note ends by source CQT/RMS evidence, up to450ms beyond existing ends, stopping before same-key re-strikes or weak/silent source energy. Picking velocities derive from source-key attack strength, range17–100, using installed BlackAndGreenGuitars clean patch. No new notes added and no source mixed into recreation. Baseline/candidate share playback gain; original separately matched for listening. Synthetic tests preserve input, pitches/onsets, same-key boundaries and silence; real render finite with exact10s exported clips. MIDI events retain full19s reference timing.

This audition targets ringing/picking first; it retains existing note-estimation errors. Source has distortion, while both recreated comparison tracks are clean to judge note performance independently of distortion. User listening acceptance pending; guitar production settings unchanged and approved piano retained. Distorted candidate follows after clean performance review.

2026-10-14: User requested guitar holds/ringing closer to original; melody present but clean-vs-distorted tone makes judging difficult. Audition exports/singing/guitar-longer-sustain-9-19-audition/longer-clean-guitar.wav and longer-distorted-guitar.wav uses same48 pitches/onsets/picking velocities as previous guitar candidate. Further source-supported extension on14 notes, up to.64s observed; permits up to1.2s additional with quieter pitch-evidence threshold and source RMS stop. Same-key re-strikes remain boundaries. Main sample release changes.65→1.1s only for this audition through optional validated renderer parameter; production default.65 unchanged. Clean listening gain identical to preceding candidate; distorted clip uses identical notes/holds with RMS matched to clean. No source mixed in. Assertions cover unchanged pitches/attacks/velocities, no shorter ends or new same-key crossing, finite19s render/exact10s clips and no clipping. Existing replacement/piano routing regression passed. MIDI/notes/report saved. Listening acceptance pending; piano and app guitar defaults preserved.

## 2026-10-15 — Controlled guitar patch comparison

User approved comparing available guitar patches because extensions/melody still differ from distorted source. Rendered installed Green twang, Black twang and Combo twang using the identical48 note pitches/onsets/held ends/picking velocities from the longer-sustain candidate. Both clean and distorted versions at exports/singing/guitar-patch-comparison-2026-10-15 (green-clean/distorted, black-clean/distorted, combo-clean/distorted). Each clip covers9–19s with full19s rendering context, RMS.065 subject to.9peak cap. Original isolated guitar copied alongside for reference; no source layered into recreations.

Main sampled release1.1s and the same distortion algorithm are used in all patches. Combo has two main guitar globals, so explicit-release rendering now updates both; default app release behavior is unchanged. Tests assert exact input-note persistence, finite/exact10s audio and loudness/peak bounds. Existing replacement/piano routing regression passed. This comparison changes sampled tone while holding the estimated performance constant; bends/vibrato/slides/feedback and possible transcription mistakes remain unresolved. Listening selection pending; no guitar production default changed and approved piano preserved.

## 2026-10-15 — Moderate-gain amp-style tone auditions

User supplied bright mid-gain J-Rock tone description and approved a new tone pass. Specific Ibanez/FGN/Marshall/Mesa recording claims were not verified; primary2022 Meguro AMA names a Stratocaster and Empress Heavy in a general equipment answer, not the historical recording chain (https://www.reddit.com/r/IAmA/comments/xxkws6/i_am_shoji_meguro_lead_composer_on_the_persona/). Treat gear specifics as unknown.

No local recorded cabinet IR or dedicated amp model was found. Transparent DSP approximation audition created at exports/singing/guitar-amp-tone-2026-10-15: bright-midgain.wav and source-shaped-midgain.wav, plus original-guitar.wav and previous-distortion.wav. Same Green clean48-note performance/holds/dynamics from9–19s patch comparison. Processing uses4x oversampled gentler asymmetric saturation, synthetic speaker-like midrange/rolloff FIR, and optional broad original-informed EQ bounded±6dB after removing global level offset. No source audio blended in; not a named amplifier emulation or measured cabinet response.

Tests verify silence remains silent, FIR delay compensation preserves impulse position, exact10s finite outputs, identical source note metadata, and matched.065RMS with peaks<.9. Output peaks.240/.368. Prior auditions and production defaults preserved; listening acceptance pending. Original-derived spectrum is only a broad timbre target and cannot correct missing bends/notes/playing techniques.

2026-10-15: User preferred source-shaped tone and approved subtle effects comparison. Auditions at exports/singing/guitar-effects-2026-10-15: source-shaped-dry.wav, subtle-chorus-doubling.wav and subtle-short-delay.wav, stereo10s(9–19s). Source performance/note metadata unchanged. Chorus adds12/17ms delays modulated±2ms at.6Hz, wet.12 per side. Short delay adds75ms wet.10/.075 and150ms wet.025, no feedback. Separate effects tests, not stacked; dry center retained. All RMS matched to dry and peaks capped.9, no original audio blended in. Silence/impulse timing/finite-shape checks passed, metadata copied. Ending tails trimmed to10s for comparison. These are candidate effects, not identification of the original chain; stereo headphone listening useful. No production default changes; listening acceptance pending.

## 2026-10-15 — Real NAM Marshall amp+cab audition

User authorized preparing a real NAM audition. Downloaded official NeuralAmpModelerCore and submodules into data/nam/core, built local Release/render.exe with installed MSVC/CMake. Upstream tools/CMakeLists.txt applies GCC-only -Wno-error source flags unconditionally; local compatibility patch guards all three source properties when NOT MSVC. This is a local audition runtime, not an app/global plugin installation.

Downloaded creator honkkis's JCM800 full-rig capture through the normal TONE3000 Download model → Just download tone controls: https://www.tone3000.com/tones/jcm800-with-cab-upsampled-48khz-96khz-600-epochs-5340. Copied the downloaded .nam into ignored data/nam/models/jcm800-cab.nam. Page title refers to older96k capture; actual downloaded A2 SlimmableContainer metadata declares48000Hz, gear_type full-rig, Marshall JCM800, so renderer input is resampled to48k. Both amplifier and cabinet are included; no additional cabinet approximation/IR/EQ/distortion/chorus/delay is applied. This capture is not claimed to be the original song's recording rig or moderate knob settings. Input-level sweep provides two responses from the fixed capture.

Auditions at exports/singing/guitar-nam-jcm800-2026-10-15: nam-lighter-input.wav(-6dB input), nam-normal-input.wav(0dB input), original-guitar.wav and previous-source-shaped.wav. Same Green48-note longer-sustain clean performance9–19s is fed to real NAM. Added.5s silence before/after for processing context, excluded from exports. Outputs resampled to24k and matched.065RMS with.9peak cap. Original source is not layered into NAM outputs.

Verification: official renderer build succeeded after compatibility fix; both real A2 runs returned success, valid exact-length mono output at model sample rate and finite samples. Exported clips exact10s, peaks.216/.226, no clipping. Report stores capture SHA256/metadata, input levels, output gains and method; renderer logs retained. No original files or app settings changed. Creator/platform attribution and local-only capture distribution note saved in data/nam/models/ATTRIBUTION.txt. T3K page permits outputs but restricts redistributing the model; capture remains ignored and excluded from distributable app resources. User listening acceptance pending; missing chord/bend/playing information remains separate from amp tone.

2026-10-15: User preferred real NAM tone as closer and requested missing-effects comparisons. Auditions at exports/singing/guitar-nam-effects-2026-10-15: dry.wav, small-room.wav, stereo-width.wav, short-delay.wav and original-guitar.wav. Fixed NAM normal-input baseline (user had not selected one input level; choice recorded). Independent subtle effects, not stacked: small room10%wet11–37ms early reflections/280ms decaying tail; quiet11/18ms doubles with±.7ms slow modulation; darkened85ms delay9%/7%wet and170ms quiet right echo. Dry center retained, no original blended in, same performance/note metadata. Assertions verify silence, finite/exact10s stereo and RMS matched to dry/no clipping. Tails cut at audition end for comparison. Effects are listening candidates, not verified original processing. Production defaults unchanged; user selection pending.

2026-10-15: User prefers NAM small-room effect and hears a higher-pitched original riff with low backing/sustained sound. Retain NAM+small room as leading effects candidate. Inspection of prior source detector candidates in9–19s shows40 of44 retained polyphonic candidates belowMIDI57(A3), only4 at/above57; current reconstruction still follows one estimated melody. This supports investigating register/layer coverage but does not prove the missing layer's instrument or correct pitches. Do not blindly transpose every note or assert a separate bass/guitar recording. Next proposed audit: original guitar and available bass/support stems, then independently transcribe upper lead and lower support before combining. No new audio/pitch changes or production integration made on this feedback turn.

2026-10-15: Guitar layer audit at exports/singing/guitar-layer-audit-2026-10-15, source 9–19s. Source has bass.wav separately; bass/guitar RMS ratio1.025 (separator estimates, not proof of recording identity). Exported original guitar/bass, guitar upper/lower330Hz listening bands, original guitar+bass, current NAM+small room and current+original bass. Support comparison retains source stem RMS ratio before matching complete clips to.065RMS; all exact10s, finite, peak below.9. The upper band includes harmonics and is not an independently extracted lead. Added bass is explicitly original audio, not recreated. No pitch changes or production integration; listening audit precedes upper-line transcription changes.

2026-10-15: User hears closer upper-range source and useful bass support. Controlled next audition exports/singing/guitar-upper-balance-2026-10-15 compares existing NAM+small room with brighter (45%dry+55%330Hz highpass) and upper-focused highpass, solo and with original separated bass. Same notes; no octave shifts or new transcription. Guitar levels matched before mixing; source guitar:bass RMS ratio retained, final.065RMS/peak<.9. All six exact10s stereo finite. This tests spectral balance only and does not recover missing upper notes. Original bass explicitly labelled. Production unchanged; user listening pending.

2026-10-15: User requested brighter/higher pitch without bass, recognizing bass will help later. Auditions exports/singing/guitar-brighter-higher-2026-10-15: brighter-plus-2/5/12.wav. Same48-note source-derived timing, velocities and extended holds; transpose MIDI before Green SFZ synthesis, then real NAM normal-level capture, preferred small room and45%dry/55%330Hz upper-range blend. No bass or original layered in. All exact10s stereo finite, level matched. Pitch variants are listening experiments, not verified correction to original melody. App defaults unchanged; results/report/logs retained.

2026-10-15: Integrated approved brighter +2 / small-room NAM guitar as separate replacement guitar-bright-room, labelled Bright room guitar · NAM · +2 in Cover Builder and Edit tracks. Existing clean/distorted and library sounds retain their routes. New route forces Karoryfer Green SFZ, source-supported two-stage holds (.45s then1.2s), source dynamics15–100,1.1s release,+2 semitones, actual local NAM JCM800 full-rig capture,10%small room and45%dry/55%330Hz upper balance. No bass added automatically; existing mix controls govern bass. App instrument pipeline is mono: room channels averaged before brighter balance, unlike stereo auditions. Input/output levels normalized over selected excerpt, so loudness can differ from normalized9–19s listening examples. MIDI exports shifted notes; detection remains estimated and no cleaner transcription promised.

Local NAM renderer/capture are required; actionable missing-setup error before transcription. Capture remains local and not redistributed; NAM attribution copied into generated replacement output alongside instrument attribution. Native style/stem allowlists, frontend persistence, builder dropdown and review/save validation include the new option. Resource mapping already bundles arrangement_replacement.py; no new runtime script required.

Verification: frontend179 tests,177passed2optional skipped; native65passed; production build and local native build successful. Updated replacement backup persistence test passed; null/empty companion-stem regression and missing-NAM preflight passed. Actual source19s render produced48 finite notes with +2 MIDI, exact456000 samples and peak<.901. Integration-check output at exports/singing/bright-room-integration-check (audition only). Manual checks pending: new option in both menus; solo preview without bass; checked preview/save follows choice; reopen saved mix retains metadata, existing clean/distorted remain selectable.

2026-10-15: Added three additional NAM guitar replacement categories in Cover Builder and Edit tracks: Warm crunch (guitar-nam-warm), Rock rhythm (guitar-nam-rhythm), Sustained lead (guitar-nam-lead). Available local capture remains honkkis JCM800 full-rig48k; these are voicing/performance/effect presets of that one capture, not new amp captures or sax/piano/bass instrument models. Warm:0 pitch shift,-6dB input,.85s release,no upper boost,8%room. Rhythm:0shift,normal input,.65s release,20%upper balance,4%room. Lead:0shift,normal input,1.25s release,35%upper balance,10%room,8%dark85msdelay. Existing approved Bright room +2 parameters unchanged. No new downloads, no automatic bass. Local capture excluded from redistribution; output attribution included for every NAM variant. All preserve the estimated underlying melody; no improved transcription claimed.

Native/Python style routing, replacement dropdowns, readable saved-stem labels, save filtering and backup validation support all variants. Missing local NAM assets reject before transcription for all four. Test results: frontend178passed/2optional skipped(180total), native65passed, builds successful. Direct/null-stem regression passed. Real renderer verified all four on19s source: exact finite mono output, no clipping,10s9–19s auditions in exports/singing/nam-guitar-categories-2026-10-15. Waveforms distinct with pairwise RMS difference>.001; Bright room matches previous integration result within one PCM16 step. Manual listening/preview/save checks pending user availability.

2026-10-15: Cover Builder now offers Preview detected notes (drums: Preview detected hits) under Original instrument, plus Preview original recording. Per-track start/duration defaults0–15s and validates1–60s within source length before launch. Uses originalPath and selected source role through existing arrangement pipeline, rendering melodic interpretations with the same separate-library piano sound for comparison; Piano uses approved71-note preserving path, Other/melody uses estimated single line. Drums use standard kit. Loads only requested instrument stem into shared player, not vocal/mix; no change to track.path, applied replacement, original file or pending replacement candidate. Native poll/stop flow reused. These are rendered interpretations rather than isolated source instruments or a replacement-tone preview.

Verification: production build passed, frontend178passed2optional skipped. Real15s prepared-piano check produced71notes in Piano mode and25notes in Other/melody, exact finite360000samples each. Exports at exports/singing/detected-notes-preview-check. No native implementation change. Manual checks: compare same section under Piano/Other; original recording plays solo; applied replacement stays unchanged; invalid preview bounds reject before generation.

2026-10-15: Added Whole song detected-note preview in Cover Builder. Source is rendered in contiguous evenly sized1–60s sections then combined into one seekable audio preview. Default short preview remains15s; Whole song disables section controls. Validation before work rejects invalid/nonfinite/out-of-source ranges; bounded1s–1h source supported. Sectioned transcription can differ at boundaries; holds stop at section ends. Preview is an audition only, no automatic apply or library entry.

Added Instrument customizer to melodic replacement choices: pitch -12..+12 whole semitones and extra note hold0..1.5s, Reset to preset. Pitch edits rendered notes before synthesis/NAM, not a post-audio speed change. NAM pitch is an absolute override of preset register (Bright room defaults+2, can now set0); other instrument options retain their existing automatic register placement plus chosen semitone offset. Hold extends until next same-pitch attack/section end, retaining overlaps across different pitches; sample decay still limits sustain. Native and Python validate settings before processing. Drums hide melodic controls and reject nonzero tuning. Detected-note previews remain untuned source-method comparisons. Existing presets retained as shortcuts; no category migration/removal.

Settings travel with the generated preview candidate and only persist on Use replacement. Applied track.custom survives builder library saves/backups; reopening restores selected applied replacement and settings. Pitch/hold or replacement changes invalidate pending candidate. Keep original recording safe; Restore original clears applied custom metadata. Old tracks without settings keep prior preset defaults. Piano approved dynamics/timing chain unchanged at default; NAM profile defaults copied before override, never mutated.

Verification: frontend180passed2optional skipped(182total), native66passed, production build successful. Regression checks cover invalid tuning (native/Python), hold boundaries and input immutability, saved settings and defaults, whole-song288s contiguous bounded coverage and invalid excerpts. Real prepared-piano15s render retains71notes with+2MIDI and extended ends; NAM19s render honors pitch0 override of+2, finite exact-length output and defaults unchanged. First new test failed on cross-VM object prototypes, fixed test comparison to use serialized values; no runtime failure. Native build/resource refresh completed. Manual tests pending: whole song scrub late section; Piano/Other same-section comparison; pitch/hold generate then apply; reopen saved builder and reset/restore.

2026-10-15: Began bass-specific melody/performance audition on existing ReachOut19s bass stem. No production bass-routing change. scripts/audition-bass-performance.py uses pYIN30.87–246.95Hz after700Hz lowpass at12k;10ms frames,5frame median,<=30ms same-pitch dropout fill, source onset plus25%envelope rise for repeated attacks, no octave folding. Source RMS picking strength maps to MIDI22–105. Identical44candidate notes rendered as LiveHQ fingered(program33) and picked(program34); previous generic finger-bass produced46notes. Counts are not evidence of transcription correctness. Original audio not mixed into recreated bass.

Auditions exports/singing/bass-performance-2026-10-15 include original, previous, fingered candidate and picked candidate, each full0–19s and9–19s excerpts. Shared per-file gain for full and excerpt, target.065RMS/peak<.9; finite exact19s outputs verified. Optional explicit MIDI velocities added to render_soundfont with validation; default velocity behavior unchanged. Synthetic known E2/A2 with.5s silence returns correct register and preserved rest (boundaries0.03–1.05s,1.53–2.5s). First harness import used underscores instead of actual hyphenated script, rerun with runpy passed. User listening pending before integration or more refinement. Bass bank is existing LiveHQ, not NAM/JCM800.

2026-10-15: User prefers fingered bass tone, hears hard stops and incorrect melody; picked sound retained as alternate candidate. New auditions exports/singing/bass-sustain-melody-2026-10-15. Hold-only preserves44existing pitches/attacks/velocities, extends41ends with source-key CQT and RMS support, max350ms and80ms overlap into next different note; no same-key overlap or blanket reverb. Separate melody pass uses longer4096-frame pYIN window, <=80ms same-pitch dropout fill over source energy, source attack alignment within70ms;36notes instead of44, not evidence of correctness and may smooth fast playing. Same revised performance rendered LiveHQ fingered33/picked34 with source-driven dynamics. Original not blended into candidates. Full19s and9–19s clips at matched.065RMS, finite exactlength and peak<.9. Tests: hold-only pitches/attacks unchanged, source list immutable, synthetic E2/A2/rest preserved, zero input does not extend holds. App routing/defaults unchanged pending listening. scripts/audition-bass-sustain.py and report retain parameters/notes.

2026-10-15: User prefers first bass pass over sustain/melody revision. New release-only audition keeps exact first44-note pitches, starts, note-off times and MIDI velocities, with no detection rerun. render_soundfont optional release_scale default1 (unchanged), validated1–8; FluidSynth volume-envelope release generator38 timecents channel offset1200*log2(scale), confirmed local bundled headers expose generator/API. First candidate no-offset output matches previous fingered WAV bit-for-bit. Fingered2x/4x release and picked2x in exports/singing/bass-release-only-2026-10-15, full19s and9–19s. Nominal envelope multiplier, no extra note hold or reverb; tails may overlap different pitches, cut at19s for comparison. All output exactlength/finite/peak<.9/RMSmatched. Notes snapshot immutable;4x waveform differs from default. App routing/defaults unchanged; awaiting user listening.

2026-10-15: Phrase review with approved finger-bass4xrelease fixed. Initial conservative YIN+harmonic-source audit found no sufficiently supported pitch changes/new notes; three disagreements were uncertain octave estimates (stability.57–.75), left untouched. Do not claim a corrected pitch melody. Actual audition adjusts15of44 attacks25–100ms earlier toward low-band source attacks with same-key spectral support, avoids same-key overlapping reattack and caps preceding noteoff if needed. Original44pitches and velocities unchanged; note durations positive, source metadata immutable. Source evidence is heuristic and can reflect separation bleed, listening needed.

Exports/singing/bass-phrase-review-2026-10-15 includes finger-reviewed/picked-reviewed full19s/9–19s, original9–19s and three paired source/candidate phrases9–12/12–15/15–19. Fixed4xrelease; finite exact output, RMS.065/peak<.9. Report lists all accepted/rejected pitch candidates and attack corrections. Script audition-bass-phrase-check.py. App unchanged. Verification asserts pitch/velocity equality,44notes and bounded timing changes. User listening pending.

2026-10-15: User hears skipped tones in improved bass timing candidate. Gap-only recovery audition exports/singing/bass-missing-tones-2026-10-15 retains all44accepted notes/timing/velocities and4xrelease.5ms-hop pYIN>=.2confidence, source RMS floor4%, YIN agreement>=65%within55cents, uncovered runs>=45ms, suppress immediate same-pitch neighbors. Recovered two candidate tones:12.070–12.135s MIDI33,17.035–17.110s MIDI30.46total notes, new tones assigned softer source-derived velocities. Not a claim all skipped notes fixed or source identities verified; separation bleed may introduce false positives. Fingered/picked full19s and9–19s renders, original reference copied. Exactlength finite/no clipping, original note/velocity pair inclusion asserted. App/defaults unchanged. User listening pending. scripts/audition-bass-missing-tones.py and report preserve details.

2026-10-15: User still misses fast continuous bass riffs. New separate audition exports/singing/bass-fast-riffs-2026-10-15 uses1024-frame pYIN with2.5ms hop,7.5ms median,min25ms runs (previous min80ms/50ms median),>=.08prob/source energy. Retains accepted notes before9.36s, only replaces9.36–19s region; new51candidate notes there vs31previous, counts do not establish correctness. Same-key envelope rises split only45ms+ picks. Two identical-MIDI fingered comparisons: all4xrelease, or quick notes<150ms at1.5xrelease and sustained4x. Earlier timing/velocities retained. No original blended; permissive detector may add false notes or step through slides. App unchanged pending listening.

Rendered full19s/9–19s original and candidates; finite exact456000samples/no clipping, RMSmatched. Report notes/velocities/results stored. Synthetic five120ms E2/G2/A2/G2/E2 sequence returned5notes with all expected pitches and trailing silence retained. Script audition-bass-fast-riffs.py. User listening pending; no claim complete riff recovery.

2026-10-15: User preferred fast-run shorter tails and authorized another pass. exports/singing/bass-fast-articulation-2026-10-15 compares source-guided articulation with preferred previous short-tail candidate.14source-low-band envelope-supported attack adjustments (-55/+15ms limits) and4same-pitch detector-fragment merges reduce64notes to60. Merge only<=40ms gap, no measured new pick within25ms, and continuous source RMS above floor; no bridging silence. Earlier phrase before9.36s unchanged. Pitches retained, no new confident pitch correction claimed. Original velocities preserved except merged retrigger's duplicate removed. Tail policy remains1.5x for<150ms quick notes/4x sustained; merged duration can change classification.

Full19s/9–19s fingered and picked outputs, original9–19s and previous-short-tails reference copied. Exact456000finite samples, matchedRMS and peak<.9. Source separation may obscure real attacks; merge/attack edits remain listening candidates. Synthetic silence test ensures no merge across real silence, prior phrase equality and positive lengths checked.18edits logged with notes/velocities and gains in report; script audition-bass-fast-articulation.py. App defaults unchanged, user listening pending.

2026-10-16: Integrated approved bass tracking/articulation into source Bass -> Finger bass and new Picked bass. scripts/bass_replacement.py extracts reusable algorithms from auditions (no export-fixture imports). Slow pYIN preserves held phrases; fast1024-frame/2.5ms tracking handles clustered quick notes. Fast regions now identified adaptively (>=3confident short notes,>=2pitches in650ms with context/region merging), not hardcoded9.36s. Slow notes outside those regions retained, source-supported attack adjustments and same-key retrigger repair applied generically. Thus arbitrary-song integration is not bit-identical to hand-bounded audition. Quick<150ms notes1.5xrelease, sustained4x; explicit source-driven velocities, no original audio blended. Release classification before user extra-hold edits; custom pitch/hold applied to MIDI/rendered audio. No NAM used for bass.

Added Picked bass LiveHQ program34 to both menus/native allowlist/Pythonprogrammap/stem persistence; fingered33 retained. Source must be Bass for specialized route, other source->bass retains existing generic method. Acoustic bass unchanged. Detected-note preview with source Bass now auditions new untuned finger-bass method rather than old piano-rendered generic melody. Cover Builder applied metadata/save and Edit tracks previews/saving use native existing orchestration. New module bundled as resource, source/bundle hashes verified equal.

Verification: production/native build passed, frontend181passed2optional skipped(183total), native66passed, Python null-stem/default-preservation and bass-route/custom-forwarding regression passed. Adaptive-region regression checks fast notes/slow spans/empty regions/input immutability. Actual19s source rendered as fingered default and picked custom+2/hold.1s; exact finite456000samples, MIDI shift matches control, normalized unclipped exports/report at exports/singing/bass-integration-2026-10-16. Manual app listening pending: Bass->Finger bass; Bass->Picked bass; custom pitch/hold then generate/apply; save/reopen mix. Presets retain original tracks and other instrument routes.

2026-10-16: Started sax phrasing audition from existing approved Elvis Special Theme60–75s sax-specific extraction (not clean ground truth). scripts/audition-sax-phrasing.py compares existing generic transcription (56notes) to sax110–1000Hz pYIN with5ms hop/1024frame,15ms median/min50ms runs (64candidate notes,pitches60–82). Fill<=80ms same-key dropouts only over source RMS;45source-energy-supported neighboring note connections with25ms overlap and no same-key overlap. Source-based MIDI25–105; existing Weresax patch unchanged, no extra octave shift or source blended. More notes/connections do not establish correctness; bleed/vibrato may mislead.

Auditions exports/singing/sax-phrasing-elvis-2026-10-16: original-extracted-sax.wav, previous-sax.wav, phrased-sax.wav. All exact15s finite/peak<.9/RMS.065. Initial length assertion exposed source resampling endpoint rounding; source fixed to360000frames after checking discrepancy<=4samples, original file unchanged. Report records input length and note/dynamics data. Synthetic A4/C5 plus200ms silence preserved pitches and real breath, no false connection. App defaults unchanged; audition listening pending before wiring.

2026-10-16: User rejects new sax detector's tone/pitch changes, prefers previous generic56-note melody. New audition exports/singing/sax-endings-2026-10-16 preserves all56pitches, attacks, default confidence velocities, same Weresax patch. Two separate candidates: softer-release changes only SFZ releaseCC104from20to32 (~.316s→.505s plus.001base); connected-notes retains default patch and fills<=100ms gaps only over source RMS gate, with20ms overlap on different keys and5ms gap before same-key reattack.43connections; no extra note detection or source blended. Report retains old/connected notes and edits. No app route/default change; optional sax_release_cc renderer argument defaultsNone.

Verification: default previous-sax regeneration bit-for-bit equals earlier preferred WAV;56notes/pitches/attacks/velocities unchanged and input note list immutable. All output finite exact15s/RMSmatched/peak<.9. Synthetic zero source does not join notes, continuous source supports connection, same-key attack not overlapped. User listening pending. Original reference copied alongside candidates;60–75s source passage.

2026-10-16: User prefers softer sax release, requests more overlap and a more realistic sax. Auditions exports/singing/sax-tone-options-2026-10-16 preserve accepted56note pitches/attacks/confidence velocities. Combine softerCC10432 with source-energy-gated connections:43joins, different-key overlap20→60ms, same-key gap preserved. weresax-soft-overlap.wav; same connected MIDI through existing LiveHQ alto65 and tenor66 (native patch envelopes differ, not controlled identical release). No source blended, exact15s finite/RMSmatched/peak<.9. Original/previous softer reference preserved.

Additional weresax-soft-overlap-expression.wav tests existing patch controls11018,11135,11232,1135,11660,1228 (small delayed pitch/vibrato/noise expression). Same notes; optional sax_controls added to in-process renderer, controls defaultunset. No continuous breath automation implemented, no new library/model downloaded. Output difference and metadata pitch/attack equality verified. App production routes remain unchanged pending user audition.

Official research: https://audiomodeling.com/products/swam-saxophones supports physical-modeled sax dynamics/legato/vibrato and standalone/VST3, etc; https://kb.audiomodeling.com/support/solutions/articles/206000050973-is-it-possible-to-control-swam-instruments-using-only-note-on-velocity- explains continuous expressionCC11 requirement. SWAM is a possible separate engine/host-integration project, not a drop-in SFZ or NAM capture and no purchase/download initiated. Existing sample patch static note-on playback limits realism; audition current controls/banks before deciding upgrade.

2026-10-16: User prefers LiveHQ tenor audition sound, wants Weresax retained as another sax category, hears source noise affecting transcription and is interested in SWAM. Preference recorded; no sax production/default switch yet. Keep both local banks; do not delete Weresax. A better synthesis engine cannot remove false MIDI notes or infer which source noise is not sax.

Official SWAM check: https://audiomodeling.com/products/swam-saxophones lists soprano/alto/tenor/baritone, standalone/VST3 and physical-model expression, displayedUS$249 estimate(finalcurrency/taxatcheckout),15-daytrial. https://audiomodeling.com/free-trial/ states fully featured15day/no credit card; Software Center account login/install/TRY flow. No purchase/account creation/download/activation initiated. Continuous expressionCC11 needed, not plain note-on playback; host/controlled MIDI rendering must be tested before promising unattended Mana integration.

Prepared exports/singing/swam-sax-trial-2026-10-16/sax-fixed-expression.mid and sax-with-expression.mid with preferred56notes and supported overlaps. FixedCC11=90 vs source-RMS-smoothedCC11range15–110 (20ms sampling/40ms Gaussian smoothing; end0), no new pitches, original audio not bundled. MIDI reread verifies56notes/CC11. README describes MIDI timeline0–15s/source60–75s and no SWAM audio yet. Production code unchanged this turn. Next: user may install desktoptrial, then test same MIDI inSWAMTenor and compare withLiveHQ before integration/purchase.

2026-10-16: User passed on SWAM and authorized integration of preferred LiveHQ tenor plus Weresax alternative, softer endings/overlap and conservative false-note guard. Added explicit sax-tenor (Tenor sax · Live HQ) and sax-weresax (Alto sax · Weresax) to Builder and Edit tracks. Existing generic sax/bank choice retained for old projects. Both reuse the preferred previous generic56-note transcription, not rejected new pYIN sax detector. Source-backed gap repair<=100ms,60ms overlap for different keys,5ms gap before same key. Weresax releaseCC32; LiveHQ tenor program66 with1.6x nominal envelope release, a modest release adjustment from earlier LiveHQ audition. Pitches/attacks/confidence strengths retained; custom pitch/extra-hold still applied after phrasing. No new software/SWAM integration/download or deletion of banks.

scripts/sax_replacement.py includes narrowly gated note rejection: duration<100ms AND confidence<.45 AND source spectral flatness>.50, never quietness alone. This targets short broad noise-like events; it does not clean source audio or guarantee all false pitches removed. Known Elvis fixture retains all56pitches/attacks. Module bundled, native style/stem allowlists and frontend persistence/save filtering include new identifiers; readable labels; actual LiveHQ attribution selected for tenor despite explicit variant forcing its own backend. Old sax route unchanged.

Verification: production frontend build successful; native66passed; frontend182passed2optional skipped(184total). Final local executable build pending: Windows locks running target/debug/mana.exe (confirmed running Mana process); two build attempts cannot replace it. User asked to save drafts/close Mana before retry. Bundled Python resources already match source, but new native style allowlist needs completed executable build. Python regression quiet pitched note retained, white-noise short weak event rejected, silence not connected, source note metadata immutable. Actual15s both variants finite exact360000samples; pitches/attacks match preferred56notes, MIDI+2 matches pitch control and hold.05 applied, exports/report at exports/singing/sax-integration-2026-10-16. Manual tests pending: Tenor/Weresax preview; compare softer connections; pitch/hold regeneration; apply/save/reopen. Original source noise can still influence transcription.

2026-10-16: User closed Mana; final cargo build now succeeded, completing explicit LiveHQ Tenor/Weresax Alto sax update. Bundled sax_replacement.py hash matches source. Earlier frontend184total/182passed2optional skipped and native66passed remain applicable; no code changed after those checks. Previous executable lock resolved. Ready for user app listening/manual preview-customize-save checks.

2026-10-16: First drum refinement audition from ReachOut19s separated drum stem. scripts/audition-drum-detail.py uses five independent transient bands35–140/140–450/450–2200/2200–5000/5000–11000Hz,2.5ms frames, grouped candidate onsets, class-specific spacing and source-relative velocities25–110. Kick90ms spacing reduces ringing doubles; snare55ms/toms70ms/highs30ms. Conservative tonal low-mid tom estimate, high-tail+time-to-next-high estimate for open hats/crash, suppress some snare->hat bleed. Initial heuristic overclassified toms/kicks; stricter thresholds reduced final labels to70kick/35snare/56closedhat/19openhat/4lowtom, versus old88kick/65snare/58closedhat. Counts/labels not ground truth, missed hits can remain. No grid quantization or original blending.

exports/singing/drum-detail-2026-10-16 includes original-drums, previous-rock-kit, detailed-rock-kit and detailed-standard-kit, full19s and9–19s clips. Same new hit list for both kits; original extracted stem may contain bleed. All exact456000finite samples, matchedRMS/peak<.9. Synthetic kick60Hz and snare-noise transients detected near correct times/classes; silence produces no events. Production unchanged pending listening, no new dependencies/instrument bank. Report stores notes/velocities/gains/method.

2026-10-16: User prefers previous drums and requests independent cymbal audition. scripts/audition-cymbal-layer.py keeps previous153kick/snare MIDI events/pitches/strengths unchanged. New cymbal lane estimates snare/closedhat/openhat/crash/ride activity via whitened high-spectrum NNLS on local rock-kit rendered templates, positive activity rises/grouped classification. First run overlabelled43crashes; conservative top15%crash score plus>=.6strength/500ms spacing yields final54closedhat/6openhat/2crash/38ride candidates. Counts are heuristic, not source-confirmed identities. Explicit held times60/350/1200/650ms respectively, capped before next same-key event so old noteoffs cannot cut new hits. Old generic closed-hat lane replaced, not doubled.

exports/singing/cymbal-layer-2026-10-16 includes source-high-range (3500Hz highpass, NOT clean cymbal extraction; snare hiss remains), cymbal-candidates, previous-kick-snare, combined-candidate and original-drums, full19s/9–19s. Combined uses bounded.5–2xcymbal gain estimated from source-high/whole-source RMS ratio; approximation includes snare energy. Individual reference clips level-matched for comparison; no source audio in reconstruction. All exactlengthfinite/unclipped within float tolerance. Report notes/evidence/levels/heldtimes retained. Production unchanged pending user listening.
Verification follow-up: known closed-hat/crash template attacks detected within80ms, positive note durations; initial all-silence test exposed whitening divide-by-zero, fixed with explicit silence/short-source return and absolute denominator floor. Rerun passes. Nonfinite source rejects. Existing nonzero-song audition unaffected by this guard.

2026-10-16: User hears only1–2cymbals in strict audition. New exports/singing/cymbal-fuller-2026-10-16 loosens selection using same template evidence: removes top15%/.6strength crash gate, permits>=.1strength/.22share dominant labels, crash spacing200ms instead500ms, ride65ms/hats35ms. Candidate labels33crash/31ride/51closedhat/6openhat versus prior2crash; this is permissive coverage, not improved accuracy evidence. Increased quiet-hit MIDI55+55sqrt(strength), note holds80/500/1800/1000ms capped before same-key retrigger. Same prior153kick/snare notes/strengths unchanged. No old hats doubled and no source blended.

Full19s/9–19s fuller-cymbals, crash-ride-only (no hats), combined-candidate. Source-high listening reference remains previous folder; no clean cymbal isolation claimed. Exactfinite456000samples, RMS.065/no clipping. Regression verifies moderate crash evidence survives,200ms repeat bound, noteoff capped, empty evidence/input immutability and kick/snare metadata equality. Report/script audition-cymbal-fuller.py retained. App unchanged; false/mislabelled cymbals may increase. User listening pending.

2026-10-16: User prefers fuller cymbals but hears overhits; authorized trimming. New exports/singing/cymbal-cleaner-2026-10-16 retains preferred timing/voices/ringing direction, removes24weak/near-duplicate crash/ride triggers:33→22crash,31→18ride;51closedhat/6openhat unchanged. Crash/ride strength<.20removed; strongest samevoice300mscrash/90msride wins; crossmetal<100ms suppressed only weaker<65%. Surviving starts/pitches/strengths unchanged, noteoffs restored to original heldlength up to nextsamekey. Old153kick/snare exact metadata unchanged, cymbal mix-balance estimate unchanged, no source blended/gridquantization. Quiet real cymbals may be lost; no accuracy claim.

cleaner-cymbals,cleaner-crash-ride,combined-candidate full19s/9–19s, previouscombined9–19s copied. Exactfinite456000samples, RMSmatched/no clipping. Synthetic regression stronger hit wins/weak removed/longring restored/inputimmutable/empty valid; reportmetadata verifies hats/kick/snare preserved. Script audition-cymbal-cleaner.py. App untouched pending listening.

2026-10-16: User approves cleaner cymbal pattern, requests drums stronger than cymbals. Balance-only auditions exports/singing/drum-balance-2026-10-16 lower full cymbal lane(including hats) -3/-6dB relative previous. Previous153kick/snare samples/events/velocities and shared master gain.709264 fixed; no per-version RMS normalization/compression or note changes. Surviving cymbal ringing unchanged. previous-balance reproduction within onePCM16step verifies baseline; all exact456000finite samples/no clipping. Full19s/9–19s previous-balance,cymbals-minus-3db,cymbals-minus-6db. Report stores accepted note lists/levels/gains. Source not blended. App unchanged pending balance choice/integration; previous cleaner pattern now preferred.

2026-10-16: User selects cymbal -6dB relative balance and moves to kick/snare. Preserve cleaner cymbal pattern and selected balance for future integration; app still old method. First kick/snare audition keeps prior153events/timing/lengths fixed, maps source pervoice first55ms band RMS to MIDI50–115kick/35–115snare with.8exponent (actual61–115). Compares existing LiveHQ Rock16 versus Standard0 with same new dynamics; drum-average RMS matched to preferred old rock, master/cymbal gain fixed, no per-file normalization or compression. Originalsource not blended.

exports/singing/kick-snare-dynamics-2026-10-16 includes previous/rock-source-dynamics/standard-source-dynamics as solo kick-snare and combined tracks, full19s/9–19s. All finiteexact456000samples/unclipped, no extra shared safety reduction needed. Previous combined reproduces accepted -6dB baseline within onePCM16step. Synthetic louder/quieter kick test produces ordered source-driven velocities; note lists immutable. Report stores velocities/program/matchgains. Script audition-kick-snare-dynamics.py. App untouched, user listening pending; hit-pattern correction remains separate.

Kick/snare test follow-up: single-class synthetic fixture exposed empty percentile input for an absent snare class; helper now skips missing classes. Louder/quieter, empty list and accepted-baseline tests rerun passed. Both-class song audition unaffected.

2026-10-16: Integrated approved Rock source-following kick/snare plus cleaner cymbals at -6dB into existing drums-rock replacement. New reusable scripts/drum_replacement.py contains template NNLS evidence, fuller/trimmed cymbal selection, source-dynamic kick/snare velocity mapping, accepted reference balance capped.5–2x then -6dB. No audition file/notes imported at runtime. Previous generic kick/snare detection remains its timing basis, source55ms band-RMS drives pervoice velocity; average kick/snare RMS calibrated to old rock so cymbal relationship follows audition. Hi-hat/crash/ride notes have ringing holds capped before same-key retrigger. No source audio blended and no new dependencies/banks. Existing Standard/Jazz/Brush/Electronic rendering paths untouched. Builder/Edit tracks still use Rock drums choice with descriptive hint. Other kits retained.

Rock route emits detected MIDI hits/velocities; calibrated audio lane gains are baked into rendered WAV, not encoded as separate MIDI lane automation. Raw result peak safety.95 scales all equally when needed; existing arrangement/mix pipeline handles final level. New script resource bundled. Silence/nonfinite guard and old note detector errors avoid invented beat output.

Verification: frontend182passed2optional skipped(184total), native66passed, production/native builds successful. Python regressions rock-specific dispatch, other-kit legacy routing, helper silence and selection invariants passed. Actual19sfixture uses250hits (153kick/snare+97cymbals), exact accepted events; rendered result at auditionmaster gain matches approved rock-source-dynamics combined within onePCM16step. Export/report exports/singing/rock-drums-integration-2026-10-16. Final UI help text rebuilt after tests; manual checks pending: Drums→Rock preview; cymbals remain behind kick/snare; apply/save/reopen; other kits retained.

2026-10-16: User authorized ensemble/arrangement check before strings/winds. scripts/audition-full-arrangement.py renders current production routes on prepared ReachOut19s guitar/piano/bass/drum stems, retains original Other/mixed and existing saved Mana vocal. Replacements each matched to own source stem RMS, no time offset, source piano quiet(possible separator bleed). Compare preferred Bright-room+2 vs explicitpitch0 guitar against identical improved piano/bass/Rockdrums(-6dBcymbal). No sax inserted into ReachOut; Elvis60–75s recreated tenor paired with its matching original BackingMono. Original source parts in comparison mixes explicitly retained; not fully regenerated backing. No new voice generation.

exports/singing/full-arrangement-2026-10-16 contains reach-source-backing/reach-rebuilt-plus2/reach-rebuilt-pitch0 and corresponding existing-Mana mixes full19s/9–19s; elvis-source-ensemble/elvis-tenor-ensemble15s; individual rebuilt ReachOut stems/MIDI. Master gain shared within each comparison group, no individual mix normalization/compression; -6dB cymbal relation preserved inside drumstem. Full-context rendering then excerpt crop avoids independent section reanalysis. Report gains/RMS/peak/note counts retained. All8fullclips finite/exactlength/no clipping, six10s excerpts bit-identical to fullclip slice verified. App/library/approved presets unchanged. User listening pending for ensemble balance/pitch compatibility before further instrument work.
# 2026-10-16 — Short strings comparison

Reused cached replacement notes and existing baseline audio for a 7.7-second string-ensemble connection audition. Checked finite audio, matching duration, and unchanged note pitches/attacks. No full arrangements regenerated; no app preset changes. Audition: `exports/singing/strings-connections-2026-10-16`.

# 2026-10-16 — Strings melody comparison

Reused `full-arrangement-2026-10-16/reach-guitar.mid` to render a short string candidate at source pitch, alongside the actual separated guitar and previous connected-string audition. Verified finite, equal-length audio and common peak protection. No expensive extraction/transcription rerun or app changes. Outputs: `exports/singing/strings-guitar-notes-2026-10-16`.

# 2026-10-16 — Cleaner strings audition

Prepared one cached-note string cleanup candidate: one brief weakly supported detour removed, low-support sustained notes softened, remaining pitches/attacks retained. Compared against existing updated strings with matched RMS. Output `exports/singing/strings-cleanup-2026-10-16`; no app defaults changed, no separation/transcription rerun.

# 2026-10-16 — Approved strings integrated

Added strings-only source-supported holds, conservative weak-detour filtering, reduced low-support note velocities, nearby-note overlap and LiveHQ 1.5× release. Shared hold preparation extracted from NAM renderer without changing guitar math. New helper bundled; MIDI preserves explicit string velocities; tuning applies after cleanup. Regression suite and native build passed. No full arrangement/voice regeneration; saved clips unchanged. Four manual app checks documented in MUSIC_STUDIO.md.

# 2026-10-16 — Focused flute audition

Reused existing flute notes and baseline for one short phrasing comparison. Candidate softens entrances and lightly connects nearby notes without changing pitches/attacks or filling phrase rests. Outputs `exports/singing/flute-phrasing-2026-10-16`. No app changes/build or model reruns; listening pending.

# 2026-10-16 — Flute octave audition

Prepared one conservative register-continuity candidate from cached notes: D3→D4 at 2.11s, source supports both octave candidates. Audition labelled as a trial, not verified transcription. Existing softer phrasing retained, no app changes. Output `exports/singing/flute-pitch-check-2026-10-16`.

# 2026-10-16 — Approved flute integrated

Bundled flute_replacement.py and wired only the Flute route to approved register continuity, softer entries and connected release. MIDI mirrors rendered corrected pitches/dynamics; custom tuning remains available. Tests cover octave correction, silence protection, unchanged input and entrance fades; approved fixture retains all attacks with just D3→D4 at 2.11s. Python regression checks and app build passed. No full mix or transcription regeneration.

# 2026-10-16 — Solo violin audition

Reused old violin notes/audio for one short bowing comparison; softer phrase entrances and connected release, fixed melody/register. Output `exports/singing/violin-bowing-2026-10-16`. No separation, transcription, full mix or app change. Listening pending.

# 2026-10-16 — Violin note correction audition

Reused cached notes, tested source-supported local octave correction while retaining softer bowing and overall register. One change at source 2.11s; weak-detour screening removed none. Output `exports/singing/violin-notes-2026-10-16`. App unchanged pending listening.

# 2026-10-16 — Softer weak violin notes

Prepared one short cached-note dynamics trial after user heard extra notes. Three low-source-support notes softened; no new removals/pitch changes. Outputs `exports/singing/violin-weak-notes-2026-10-16`; app unchanged pending listening.

# 2026-10-16 — Violin overlap trial

Prepared cached-note independent-sustain comparison after weak-note softening hid audible notes. Keeps original corrected pitches/attacks and previous volume balance, follows source-supported tails. No new polyphonic transcription or app changes. Audition output `exports/singing/violin-overlap-2026-10-16`.

# 2026-10-16 — Source-audio melody focus

Prepared short original-audio filtering comparison at user's request to hear less overlap. Cached-pitch harmonic mask, source phase retained, no synthesis. Explicit caveat: detector-guided listening aid, not clean separation or independent note truth. Output `exports/singing/source-melody-focus-2026-10-16`; app and original source unchanged.

# 2026-10-16 — Upper violin melody candidate

Short cached-note register trial keeps upper melody instead of following bass-like octave drops near end. Two E3→E4 changes added to prior single D3→D4 correction; original-source harmonic support checked but ambiguous. Previous volume balance preserved, no note deletion or model rerun. Output `exports/singing/violin-upper-melody-2026-10-16`. App unchanged.

# 2026-10-16 — Focused-guide violin

Corrected direction after user clarified extra notes are extractor bleed. Transcribed only approved melody-focused 7.7s source (eight events) and rendered solo violin, without cached mixed-source overlaps or register-lifting experiments. Saved source comparison/MIDI/notes under `exports/singing/violin-focused-guide-2026-10-16`; app unchanged.

# 2026-10-16 — Approved focused-guide violin integrated

Bundled solo violin filtering/retranscription pipeline; source-guided harmonic focus precedes final violin note detection, avoiding prior overlap and register-lifting trials. Original audio retained, no extra accompaniment. Final pitch/extension customization passed through once. Tests for filter safety, silent source, recursion guard/tuning passthrough and existing routes passed; native build passed. Saved audio unchanged; no new full cover generated.

# 2026-10-16 — Trumpet audition

Verified trumpet is currently extraction-only, then prepared short LiveHQ replacement tone/phrasing comparison using saved focused-guide notes. No model/transcription rerun. Outputs `exports/singing/trumpet-phrasing-2026-10-16`; app unchanged pending user listening.

# 2026-10-16 — Phrased trumpet replacement

Integrated approved LiveHQ trumpet phrasing into renderer, Builder/Edit tracks choices, Rust style allowlist and saved-stem validators. Program56, accents/short connections/release as audition, tuning preserved, MIDI reflects explicit velocities. Python checks, frontend suite, native66 tests and builds passed; targeted library roundtrip added. No existing audio rewritten or full arrangement regenerated.

# 2026-10-16 — Vocal melody harmonica audition

Prepared user-selected Whereabouts lead-only vocal170–182s as harmonica using existing extraction, short monophonic pitch track and source dynamics. No accompaniment/voice/separation rerender.31notes saved alongside reference audio at `exports/singing/whereabout-vocal-harmonica-2026-10-16`; app unchanged.

# 2026-10-16 — Held-vowel harmonica cleanup

Prepared one short cached-note audition reducing false retriggers on extended vocals.31→26events through source-energy-guarded repeated-key merging and brief semitone-tail absorption. Outputs `exports/singing/whereabout-harmonica-held-vowels-2026-10-16`; app unchanged, no model rerun.

# 2026-10-16 — Vocal-to-instrument feature

Added Cover Builder vocal melody controls for lead/backing vocal, seven LiveHQ choices starting harmonica, preview and separate-track addition with timing/tuning retained. Original vocal preserved. Instrument-only preview/save allowed by muting unconverted lead when instrument melody exists. Added native/Python vocal-source validation, bundled pYIN/held-vowel helper and backup regression.184 frontend passed/2optional skipped;66native passed; Python regression and exact approved26-note fixture passed;2s production smoke passed; frontend/native builds passed. No full-song rendering.

# 2026-10-16 — Ocarina audition

User passed vocal-to-instrument feature. Reused cleaned cached vocal melody for one8s LiveHQ ocarina phrasing comparison, fixed notes/register, gentler entries and sustain. Outputs `exports/singing/ocarina-phrasing-2026-10-16`; no model reruns, app unchanged.

# 2026-10-16 — Ocarina phrasing and expanded vocal melody choices

Integrated approved ocarina phrasing for regular/vocal replacements. Expanded vocal melody to all melodic Builder options and added missing Builder keyboard/synth/sample variants; source vocal preserved, no automatic harmony generation. Vocal dispatch uses actual LiveHQ/sfizz/NAM backends. Native/Python validation excludes drums/unsupported targets. Python all-backend mocked dispatch/tuning and phrase tests passed;184frontend passed/2optional skipped,66native passed; both builds passed. No full audio regenerated. New helper bundled.

# 2026-10-16 — Electric piano audition

Prepared one8s LiveHQ electric-piano dynamics/decay comparison from saved vocal notes; no new transcription or full arrangement. Candidate follows vocal attack energy, keeps exact notes/timing and allows longer instrument release. Outputs `exports/singing/electric-piano-phrasing-2026-10-16`; app unchanged.

# 2026-10-16 — Electric piano touch follow-up

Prepared short gentler-touch/duration-aware decay candidate from cached notes and source velocities, compared with prior dynamic-decay audition. Output `exports/singing/electric-piano-touch-2026-10-16`. App unchanged, no transcription or full-song rendering.

# 2026-10-17 — Electric piano integration completed

Resumed verification after automatic approval review hit usage limit on previous turn. Approved gentle source-driven electric-piano dynamics and quick/held decay now shared by regular replacement and vocal melody. Helper bundled; pitch/hold and MIDI retained. Python regressions and native build passed. Production velocities/release grouping verified against approved cached audition, no audio rerender. Existing saved covers untouched. Docs updated and four manual checks recorded in MUSIC_STUDIO.md.

# 2026-10-17 — Repeated held vocal notes investigation

User clarified same-key retriggers in Vocal→Electric piano. Added source-energy-guarded same-pitch merge only to that route, tests passed. Cached current production note lists checked without retranscription/full render:119→118 notes in last chunk,73→73 in previous chunk. Requested timestamp/phrase to confirm exact issue and avoid flattening real repeated syllables. User-specific fix verification pending.

# 2026-10-17 — Located vocal piano retriggers at36s

Confirmed rounding-boundary vibrato fragments in saved current vocal→electric-piano result around37s. Cached9s pitch diagnostic, added electric-piano-only voiced-run hysteresis/median/stable-change confirmation; kept breaths and clear pitch changes. Focused previous/fixed comparison rendered from cached trace, not fullsong. Python regressions and native build passed; previous exe lock resolved. User listening pending.

# 2026-10-17 — Warm pad audition

Prepared short cached-note warm synth pad comparison with softer phrase envelopes, no new notes/model runs/full mix. Output `exports/singing/warm-pad-phrasing-2026-10-17`; app unchanged awaiting listening.

# 2026-10-17 — Synth lead comparison

Kept plain warm pad per user preference. Prepared one short bright saw-lead phrasing comparison from same cached notes, outputs `exports/singing/synth-lead-phrasing-2026-10-17`. App unchanged, no model/full-song rerun.

# 2026-10-17 — Clearer saw lead integrated

Wired user-approved lead articulation into regular and vocal paths; retained plain warm pad. Added bundled synth_lead_replacement.py, explicit MIDI velocities, customization preserved. Python instrument regressions and native build passed. No model/full-song rerun; saved songs unchanged.

# 2026-10-17 — First vocal harmony audition

Prepared8s scale-aware third-above backing part from saved Seed-VC Mana vocal/cached notes. Estimated C#major, quiet−12dB mix; isolated listening part also available. No voice generation/extraction rerun, app unchanged. Outputs `exports/singing/vocal-harmony-third-2026-10-17`; key/timbre limitations documented, user listening pending.

# 2026-10-17 — Harmony voice regeneration trial

Resynthesized only authorized8s backing harmony via existing Seed-VC/Mana singing reference after user heard robotic pitch shifting. Lead preserved, quiet−12dB mix, isolated old/new backing voices for comparison. Output `exports/singing/vocal-harmony-regenerated-2026-10-17`. Finite/duration/peak checks passed, app unchanged; listening pending.

# 2026-10-17 — Backing harmony feature

Integrated approved regenerated-third harmony into Cover Builder as1–30s preview/add backing-vocal track, Auto/manual key,25% default volume and correct section/lead offset. Source lead retained; same shared singing job lifecycle, generated harmony excluded from auto library discovery. Shared vocal pitch tracker refactor passed existing regressions.185frontend passed/2optional skipped,67native passed; Python harmony orchestration and instrument checks passed; production/native builds passed. No additional model/full-song generation. Builder text encoding repaired. Manual checks documented.

# 2026-10-17 — Harmony valid-range bug

Diagnosed user screenshot/job1792197824804: valid15–30s selection rejected because resampler returned one extra frame. Added metadata-based range validation and≤2frame output alignment; tests passed and exact source selection reproduced successfully without model generation. Build status reported separately.

# 2026-10-17 — Third below audition

Prepared authorized8s regenerated lower backing harmony using saved Mana lead and existing note/key data. Same CPU Seed-VC settings as approved upper audition; lead retained, quiet−12dB mix and solo listening clip. Outputs `exports/singing/vocal-harmony-below-2026-10-17`; checks passed, no app changes awaiting listening.

# 2026-10-17 — Harmony direction choice

Integrated approved third-below beside existing third-above; UI selector, native request validation/serialization, Python scale intervals and job metadata updated. Preserve direction on range/key changes; invalidate stale candidate and name generated track by direction.185frontend passed/2optional skipped,67native passed, Python above/below tests passed, both builds passed. No model/full-song rerender; docs updated.

# 2026-10-17 — Harmony blend audition controls

Added lead+candidate section mix preview and backing-level slider before adding a harmony track, chosen level retained on add. Pure crop/mix helper validates alignment and preserves inputs. Session cache reuses above/below candidates by source/section/key/direction to avoid duplicate generation.186frontend passed/2optional skipped, production and native builds passed. No new model/audio generation. Docs updated.

# 2026-10-17 — Whole-song harmony integration

Resumed after automatic approval review usage limit. Added separate whole-song action preserving short preview, full-duration blend/cache handling, native full-source validation, bounded-window pitch analysis/guide creation and final sung-region gate. Existing full-song Seed-VC converter used, lead retained. Python harmony tests passed,186frontend passed/2optional skipped,67native passed, production build passed; no real fullsong generation. Native executable build passed and bundled helpers refreshed.

# 2026-10-17 — Backing section selection

Added non-destructive backing-vocal ranges and gentle edge fades without voice regeneration. Track preview and timeline/voice/full mix respect ranges; source audio retained, saved Builder metadata/backup validated. Overlaps merge, empty ranges silent, invalid restored ranges fail silent.188frontend passed/2optional skipped; production build passed. Native build status reported separately. Manual checks in MUSIC_STUDIO.md.

# 2026-10-17 — Selected backing preview crop fix

Fixed “Preview selected sections” retaining full-song duration. New helper concatenates chosen ranges only for audition; full mixes retain timeline.189frontend passed/2optional skipped, production build passed; native build status reported separately. Regression covers reported15–30s range on288s source, overlaps/gaps/fades/empty selection/source immutability. No voice rerender.

# 2026-10-17 — Standardized music range controls

Replaced mixed Start+Duration/Length range UIs with consistent Start+End across Music Studio/Builder/extraction/clip menus. Reusable time input accepts seconds or m:ss; shared end-minus-start conversion preserves existing backend duration APIs/limits. Independent end state prevents Start edits moving End; invalid partial input propagates invalid range.190frontend passed/2optional skipped; frontend build passed, native executable build status reported separately. No audio generation or saved schema migration.


## 2026-10-17 — Source-driven melody corrections, first pass

Bass sources now share the approved adaptive slow/fast fundamental detector across melodic replacement sounds, rather than falling back to generic guitar transcription when choosing harmonica, sax, keys or synths. Finger/picked bass retain their approved articulation, and acoustic bass now shares it. Selected sample-bank variants and user pitch/hold settings are retained.

Generic transcription frequency limits now depend on the original source: keyboard/piano retain their low/high register; estimated strings/winds and extracted brass/sax have appropriate wider candidate ranges. Extracted sax, trumpet and estimated strings/winds no longer go through guitar pick-based re-striking of held notes. Piano and guitar source articulation remains unchanged. These are routing/register corrections, not a claim that mixed-source separation or every detected note is accurate. Wider ranges can expose residual extraction noise; focused listening acceptance is still required, starting with sax/winds. No full songs or voice conversions regenerated.

Regression checks cover bass-to-multiple-destinations with identical supplied notes/levels, retained library variants, source ranges and sustained-source attack policy. Existing instrument regression checks remain required before delivery.

## 2026-10-17 — Handoff and verified correction status

Historical build blocker resolved: native build completed successfully on 2026-10-17. Instrument inventory listening subsequently completed; see INSTRUMENT_REVIEW_STATUS.md.

Current handoff: [NEXT_CHAT_HANDOFF.md](NEXT_CHAT_HANDOFF.md). The build and short instrument review are complete; the user has moved to the accepted track-editor workbench. Do not repeat those auditions.


## 2026-10-17 — Cover Builder track editor, first stage

User moved on from completed instrument listening to an Audacity-style arrangement editor. Added shared ruler, cached local waveforms, zoom/snap, pointer/keyboard clip move/trim, exact source trim fields/reset, mute/solo/volume, row reorder and selected-track sound controls. Mix/save/backup retain source-local trims and solo state; backing gates retain their song positions. Pitch/hold still uses existing replacement previews. One clip per track; split/copy/undo and direct audio pitch effects remain future work. Frontend192 passed/2optional skipped, production/native builds passed; browser controls checked. Four user app checks in MUSIC_STUDIO.md remain. No model generation/separation for this work.


## 2026-10-17 — Workbench layout accepted

User accepted the full-width Cover Builder workbench on 2026-10-17 as the layout to keep. Library hidden in Builder; project/title/import controls collapse above the workspace. Fixed toolbar and bottom actions, track viewport with one vertical scrollbar, horizontal scrolling only when zoomed, and a right-hand selected-track inspector with trim and existing sound controls. Inspector scrolls independently when needed. No outer Builder/page scroll. Pitch/hold still uses replacement preview/apply; one clip per track. Frontend production and native debug builds passed; earlier functional suite192 passed/2optional skipped. User confirmed the editor works and approved the final layout; individual four manual checks were not separately reported.

Proposed next work (not yet authorized): undo/redo first, then split/duplicate/move multiple clips per track, followed by short fades at clip edges. Keep current layout and approved instrument behavior. No audio regeneration for layout work.


## 2026-10-17 — Builder Undo/Redo implemented

Added Undo/Redo to the fixed Builder bottom bar, with Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z and Ctrl+Y while focus is outside text-entry controls (text inputs retain native undo). Session history keeps up to50 metadata edits: title/name, movement, trimming, levels/mute/solo/order, track add/remove, new draft, source role, conversion/replacement paths and pending instrument/pitch/hold settings. Continuous same-field changes coalesce until focus or gesture boundaries. New edits discard redo. Opening an externally loaded project resets history; history is not saved in library/backups. Existing saved audio paths are reused; no model work or file deletion on undo. Candidates/previews clear after restoration. Candidate audition controls, preview range/key choices and generated output files themselves are not undone.

Verification:194 frontend tests passed/2 optional skipped. Core tests cover grouped edits, branching, audio-path restoration, pending tuning, track removal/new draft and history bounds. Browser checked trim buttons/shortcuts, removing/restoring a track and pending pitch undo/redo. User app acceptance pending. Four quick checks:1) Move/trim then Undo/Redo.2) Volume/mute and remove/restore a track.3) Pending pitch/hold Undo/Redo without rendering.4) Open another saved project and confirm history starts empty.

Next proposed work: split/duplicate/multiple clips per track, followed by clip-edge fades. Not implemented in this pass.


## 2026-10-17 — Split, duplicate and multiple clips

Builder tracks now support up to32 source-referencing clips on the same lane. Select a clip, place the song cursor inside it, and use Split at cursor (at least50ms from edges). Splitting preserves sample timing; duplicate appends the selected source window after the last clip on that track, then selects the copy. Individual clips move/trim independently; Track offset moves the entire lane. Delete clip removes only its draft metadata. Deleting the last leaves a silent lane; Undo or Restore full track recovers it. Clip overlaps are summed, with existing shared peak protection. Per-clip fades and dragging between tracks are not implemented.

Song position = track offset + clip offset + source position. Legacy single-track trims remain compatible until materialized into clips. Backing-section gates stay source-local and apply to each clip. Mix/save and edited-track previews honor clip placement, and clip arrays survive library save/reopen and backups. Empty/invalid clip collections stay silent rather than restoring full audio. Waveforms/decoded audio reuse the same source path; no new transcription, separation or instrument rendering. Split/duplicate/delete and per-clip edits use existing Undo/Redo.

Verification:196 frontend tests passed/2 optional skipped. Tests verify split output is byte-identical to unsplit mix, duplicated source samples, gaps/moves/trim isolation, backing gates, malformed clips, empty-lane silence and studio library roundtrip. Browser verified split at5s, duplication, independent move/trim, delete/undo and expected21s mix duration. Production/native builds run for this pass; user app checks pending. Four checks:1) Split inside a clip and listen for unchanged timing.2) Duplicate/move/trim the copy.3) Delete it and Undo/Redo.4) Save/reopen and verify all clip positions and original audio remain.

Next proposed work: short clip-edge fades. Not yet implemented.


## 2026-10-17 — Draggable cursor and full-mix transport

The song cursor can now be dragged on the ruler or its vertical line, before or during mix playback. Play from cursor automatically prepares the current full arrangement if needed, seeks to the song cursor and starts playback; a current prepared mix is reused. The same control becomes Pause mix. Time updates retain exact paused/ended position, and a lightweight animation-frame loop follows the actual audio clock for smooth cursor/clock motion and horizontal following when zoomed. The loop updates playhead elements without re-rendering the whole editor every frame. Individual track/concatenated previews remain separate from the full-mix cursor. Dragging/seeking adds no Undo entries and never regenerates instruments. Cursor at/beyond mix end asks for an earlier position rather than restarting at zero.

Browser fixture verified pointer dragging, automatic full-mix preparation/play from about5s, progression of audio/clock/playhead, seeking during playback, pause and cached resume. Frontend/native builds completed for this pass. No new core tests; prior functional suite196 passed/2 optional skipped. Four user checks:1) Drag the ruler/vertical cursor.2) Play from cursor and check the whole mix starts there.3) Drag while playing, then pause/resume.4) Zoom and watch the cursor remain in view. Clip-edge fades remain the next proposed feature.


## 2026-10-17 — Unified mixer playback and optional conversion

Fixed the legacy requirement that disabled Builder mix preview/save until a lead was converted to Mana. Original clean guides, converted vocals and instrumental-only drafts may now preview/save their current arrangement. Conversion is optional and explicit. canMixBuilder respects mute/solo/levels, empty clips, source section gates and audio before song zero; silent drafts show No audible tracks. Instrument-only saves no longer dereference a missing lead, and leave vocal output empty.

The mixer now has the single full-arrangement transport: Play from cursor / Pause mix and Stop (reset to song zero). Preparing the mix is automatic. Removed Prepare mix preview, bottom Preview mix and the separate native player above the timeline. The same underlying audio element is hidden during mix playback; source/instrument/harmony comparisons show a labeled Solo audition player in the right inspector only. Mixer Play can take over from an actively playing solo audition, stopping it and preparing the full arrangement. Playback volume in the footer affects listening, not saved levels. Cursor follows only the full mix.

Verification:197 frontend tests passed/2 optional skipped, including regression for unconverted and instrument-only playback eligibility plus silent/solo/section cases. Browser fixture used converted:false, verified enabled mixer Play/save, actual full-mix playback without conversion, no top player, and takeover from a playing side-panel solo audition. Frontend/native builds passed for this fix. No separation, conversion or instrument regeneration. User checks:1) Play imported original tracks before conversion.2) Seek/pause/Stop from the mixer.3) Compare a source in Solo audition, then return via mixer Play.4) Save/reopen an original or instrumental-only arrangement.


## 2026-10-18 — Direct multitrack editor playback

Replaced Play's offline full-song WAV creation with direct Web Audio scheduling of saved track buffers. Waveforms and live playback share a path-keyed decoded-audio cache. Play resumes the audio context inside the click gesture, then schedules all clips from the song cursor with track/clip offsets and source-local backing gates/fades. Cached replay/seek does not decode again or encode/copy a full mix. WAV rendering is now only for Save cover and explicit comparisons, not Play.

Transport labels are Play / Pause / Stop. Cursor and audio clock remain linked, Stop resets to zero, and seeking reschedules the existing buffers. Mute, Solo and track volume work live (both timeline and inspector where present); master playback volume also works live. M silences a track. S means only tracks with S enabled are heard; multiple solo tracks may play together, mute takes precedence, and disabling all S returns to the normal mix. Toolbar text reports the solo state and tooltips explain it. Loading uses an explicit Loading tracks status, not Stop processing; Stop cancels a pending start and prevents late audio from starting. Structural clip edits remain paused-only. No new model calls or regeneration.

Verification:200 frontend tests passed/2 optional skipped. Added playback-plan tests for offsets/clips/section gates, mock audio-context checks for gesture resume, cached seek and live mute, and pending-start cancellation. Browser fixture used the existing full4:48 recording on five illustrative lanes sharing that saved path; verified Play and clock progression, no HTML mix player or processing job, live M/S, seek, pause/resume and Stop at zero. This full-length fixture validates long-audio transport, not five distinct instrumental stems or subjective sound quality. Frontend/native builds completed for this pass. User acceptance still pending on their project. Four checks:1) Play the imported arrangement directly.2) Toggle M and S while playing.3) Change volume and drag cursor.4) Pause/resume and Stop, then confirm Save remains separate.

Local picture generation final validation (2026-10-19): 257 frontend tests passed, 2 optional skipped; 2 native image-generation tests passed; frontend production build and native debug build passed. Native executable replacement succeeded after the user closed Mana. Normal-resolution picture quality, library Save and Stop remain live user checks.


## NetaYume speed correction — 2026-10-19

User confirmed Photon generation/library Save, NetaYume generation and Stop work. NetaYume took roughly10–20min versus <=3min in their ComfyUI workflow. Found standalone launcher forced --lowvram, which can force Gemma text encoding to CPU. Removed forced lowvram on GPU jobs; retain explicit CPU option and normal automatic offloading. Added inference mode around conditioning, encoding status, INFO device/load logs and cumulative stage elapsed_seconds in generation.json. No server connection, custom nodes, downloads, sampler/quality changes, other-app edits or new image generation. Installed-library preflight confirms NORMAL_VRAM and text encoder cuda:0. Frontend build and257 tests passed(2 optional skipped). Actual speedup and comparable-quality timed run remain pending; do not promise <=3min. Prior checkpoint-size explanation was insufficient: combined checkpoint size alone does not establish required GPU memory.

## Image generation accepted — 2026-10-19

User passed local image generation: Photon generation and library Save, NetaYume generation, Stop, and corrected standalone NetaYume speed around3 minutes (previously10–20min), comparable to their ComfyUI experience. Keep current GPU normal-memory setup; no server connection. Manual Create picture workflow accepted; do not repeat costly generation tests. General visual quality still depends on prompt/model/settings; no blanket quality guarantee. Future request: Mana may design her own outfits. Record only for later: generated pictures are concepts, not automatically usable layered avatar assets; fitting/rigging/import and user approval would need a separate workflow. Do not implement outfit generation or automatic outfit installation now. Next image-generation scope to confirm: conversational picture requests through Mana versus additional manual editor features.

## Chat picture requests — 2026-10-19

Explicit leading requests (e.g. "draw me a moonlit garden" or "create an image of a cat using NetaYume") now open Create a picture and automatically start the existing local job once. Optional Mana address/polite phrasing supported. Backend suffix selects NetaYume or SD; default is Photon then supported SD fallback. Questions, negative instructions and ordinary image discussion stay chat. No model inference for routing, no server connection or extra image generation during verification. Drawer remains result/settings/Stop/explicit library Save UI; only successful result retrieval/preparation emits chat completion note. Attached-image inspection stays its existing path. Chat input/hands-free pauses while picture drawer open. Missing NetaYume is explained in panel; no silent backend substitution. New tests cover parser exclusions and one-shot auto-launch/selection/completion; existing pending-start cancellation check retained. Validation259 passed,2 optional skipped; frontend and native builds passed. Live chat-request acceptance pending; manual workflows and standalone speed already user accepted. Detailed standalone architecture/install paths/performance/limits in docs/NETAYUME_STANDALONE.md. Future Mana-designed outfits recorded only, not implemented.

## Inline chat pictures and reusable setup guide — 2026-10-19

User passed chat picture routing but expected the actual generation/result in chat. Chat jobs now use an inline progress/Stop card with no drawer or scrim; successful completion creates an assistant message containing a prepared JPEG and explicit Save to image library button. More → Create picture retains manual controls. Chat images persist through reload, archives and backups; archives display them. Validated assistant-only JPEG payloads, filename<=200, per-image<=3M and combined8M character budget per validated chat. Chat completion refuses exceeding budget and leaves the generated result available to Save in the inline card. Text exports include filename without pixels; search includes filename; model payloads remain text-only. No automatic library Save, avatar identity labels or outfit install. Cancel/error has no success note. Existing lifecycle cancellation remains scoped to owned job. Validation261 passed,2 optional skipped; frontend/native builds passed. New guide docs/NETAYUME_SETUP_FOR_OTHER_APPS.md includes dependency choices, installed paths, worker reuse, GPU preflight, JSON request, background child-process host example, cancellation/output/timing troubleshooting and official install references. Python examples compiled and JSON parsed only; no new image generation or fresh dependency installation. Inline live acceptance pending. Saved Images gallery redesign explicitly deferred by user, alongside future Mana-designed outfits.

## Animagine default and enlarged chat images — 2026-10-20

User passed inline chat generation and requested Animagine default, visible model identification, explicit Animagine chat selection and enlarge. Default selection now prefers installed Animagine SDXL, then Photon/SD fallback; explicit Animagine/Photon/NetaYume choices never silently substitute. Chat suffixes "using Animagine", "using Photon", "using NetaYume" supported. Inline progress shows model/checkpoint and seed. Completed chat/manual results show model and seed parsed from existing generated filenames, so previous generated pictures also identify their original model when encoded there. Unrecognized imported filenames do not claim a model. Shared GeneratedPictureView enables click-image or Enlarge image in chat and archives; native dialog escapes clipping, supports Close/Escape and restores focus. Uses existing prepared JPEG, no additional inference or original-file fetch. Fixed seed42 retained: same prompt/model/settings can reproduce earlier output; user may change seed in manual settings. User screenshot also shows separate conversation context-limit error, not addressed by these image UI changes. Validation262 tests passed,2 optional skipped; frontend build passed. Live Animagine/default/enlarge checks pending. Gallery redesign and generated avatar outfit assets stay deferred.

## Context budget, gallery and avatar-referenced outfit concepts — 2026-10-20

User passed Animagine/default/model labels/enlargement. Requested context-limit repair before deferred image gallery and Mana-designed outfits, then other V1.x. Found initiativePayload duplicated full application context plus grounding in both messages; removed duplicate. Automatic opener evidence now has a conservative char budget derived from settings.ctxSize, keeps complete evidence lines (no partial JSON), notes omission, and leaves saved source untouched. Opener output reserve160 tokens. Ordinary buildPayload now includes grounding once in system, not repeated in latest user. Latest user/evidence/history retry semantics otherwise unchanged. Extremely oversized custom system prompts or small configured contexts can still exceed runtime limits; no unconditional tokenizer guarantee. Tests cover duplication, budget, preserved source and existing older-history overflow recovery.

Saved Images is now Image gallery: full-width thumbnail grid, search, date sorting, selected-picture detail, existing label/delete controls and enlarged view. Uses existing saved-image store/backups. Clarified library deletion versus separate generated chat/disk copies. No gallery migration/new storage.

Added actual avatar starting-image conditioning, not automatic identity recognition: manual Create picture checkbox and explicit chat self-portrait requests prepare current neutral avatar layers (no background) through existing avatarReference helper. Host validates optional bounded JPEG data URI; worker pads reference to target size, SD uses --init-img/--strength0.65; Neta uses VAE encode of reference as latent and denoise0.65. A job-local reference.jpg and reference_used/denoise metadata preserve provenance. Uses same no-server backends, owned-job cancellation and no downloads. Avatar features can drift; this is image-to-image, not a trained identity adapter. Chat example: "Draw yourself in a summer outfit using Animagine". No reference is sent for ordinary cat/landscape requests. Preparing reference is abortable, stale prep cannot launch a job.

Wardrobe → Design an outfit opens manual generator with avatar reference checked and editable concept prompt. User explicitly presses Generate; no immediate model load or automatic outfit installation. Produces concept art only: turning art into layered/rigged wearable avatar assets remains separate required work and must not be claimed complete. No avatar config/assets modified by generation.

Validation:265 frontend tests passed,2 optional skipped;2 native image request/header tests passed; frontend/native builds passed. Mock Neta test validated reference decode/pad/VAE encode/latent/denoise flow with no weights loaded. No real new image generation; current reference resemblance/quality, gallery UI and context fix need live user checks. Initial mock temp/atomic-status writes hit sandbox permissions; rerun under workspace with mocked status/model passed (not evidence of production status failure). Setup/architecture docs updated for optional reference flow.

## Gallery workspace and user acceptance — 2026-10-21

User has not encountered context overflow again since fix; continue monitoring, not an exhaustive guarantee. Self-reference and outfit concepts passed but visual fidelity needs improvement. User clarified final outfit goal: generate clothing only, transparent PNG, fit/alignment so Mana can wear it; current full-character concept workflow does not fulfill this final asset pipeline. Do not claim automatic wearable asset generation. No further image regeneration/tuning done this turn.

User requested gallery as its own full app menu like Music Studio. Replaced scrim/modal drawer with music-studio-style full workspace header, MANA • PICTURES, gallery body and Back to chat. App hides stage/chat while gallery is open; existing chat stays mounted and retains draft/scroll. Music Studio is hidden if gallery active; hands-free/chat readiness pauses in gallery. Existing thumbnails/search/sort/detail/enlarge/label/delete/storage preserved. Validation265 passed,2 optional skipped; frontend/native builds passed. Live gallery-workspace acceptance pending. Screenshot's repeated-follow-up opener notice is a different rejection from context overflow; not addressed in this gallery change.

## Disk-backed gallery — 2026-10-21

User accepted full gallery workspace and requested removal of8MB/100-picture limits through disk storage. Added native gallery.rs scoped JPEG commands under app_data_dir()/gallery: validated opaque IDs, bounded JPEG bytes, serialized temp-file write/sync/verification then rename, immutable same-ID dedup, raw full-image read, deletion, folder path and preserved legacy JSON. No arbitrary filesystem paths or remote URLs. New diskGallery.ts makes280px JPEG thumbnails, SHA256 fingerprints, retains IDs/dates/Mana labels and migrates legacy images only after preserving original JSON and verifying each disk file. Metadata persists under existing mana.images.v1 only after all migration writes succeed; legacy recovery JSON remains. Failed migration leaves old database image records untouched with visible Retry. Existing files are reused after interrupted metadata commit; temporary .part files are not indexed. Migration is automatic on startup, not run against user data during development.

Disk records store thumbnail, diskId, byteSize, fingerprint and metadata, not full pixels. Legacy validator caps remain for old backups but verified disk metadata has no100-picture/8MB cap. Full saved-gallery JPEGs retain the previous prepared-picture resolution/quality; generation originals remain separately in exports/images. New saves/dedup/labels/deletes are serialized; async saves report Saved only after persistence flush. Image gallery loads full pixels only for selected details; chat vision attachments load full images only when expanded or reused. Missing files show an actionable load error. Generated chat pictures still have their separate existing8M character budget; this change is gallery-only.

Gallery UI shows count, actual gallery JPEG bytes and folder path without quota. Ordinary backups now contain gallery index+thumbnails+disk references, not external full JPEGs: copy the displayed gallery folder together with the backup to preserve/transfer full pictures. Updated BackupPanel/gallery copy. Deleting an entry commits metadata then deletes its gallery JPEG; generated originals/chat copies and legacy migration recovery JSON remain separate. Index-only backups cannot restore deleted full files. Existing historical backups with embedded JPEGs can restore/migrate. Other-app files/models unmodified; no image generation.

Validation267 frontend tests passed,2 optional skipped; native gallery scoped immutable/verified write test passed. Tests cover125 disk records/12.5MB metadata-referenced pixels, round-trip backups, path rejection, migration source preservation and failure, IDs/labels, dedup and full read. Frontend build passed; final native build status follows. User live migration/save/reload/detail/delete acceptance pending.

Disk gallery final verification: frontend267 passed/2 optional skipped; final native gallery test passed outside sandbox after Windows blocked its isolated temporary-file rename inside the sandbox (same test, no user gallery touched). Frontend and native debug builds passed. Automatic real-data migration awaits user restart/live check.

## Self-reference tuning — 2026-10-21

User passed disk-gallery migration and requested improved self-reference. Existing image-to-image variation0.65 allowed substantial feature drift and raw "yourself" text had no identity meaning to checkpoint. Added avatarPicturePrompt to anchor same single supplied-reference character, face/eye/hair colors/hairstyle/proportions/accessories while allowing explicitly requested changes; resolves "yourself"/"your outfit" to supplied character. Applied only with actual avatar reference enabled; ordinary prompts unchanged. No static silver/blue tags override different avatar choices.

Generation reference now requests1024px max edge/JPEG0.9 through existing compositor; vision comparisons retain640px/JPEG0.85 default. Neutral layers and no-background behavior unchanged. Self-reference initial output defaults to portrait768×1024 (SD1:512×768) rather than square, preserving more character detail. Manual dimensions remain adjustable. New Reference variation slider0.2–0.8, default0.45, lower for resemblance and higher for bigger clothing/pose changes. Optional referenceStrength field validated frontend/native; worker uses it for SD --strength and Neta denoise and records effective denoise. Old request files without field retain0.65 behavior. Native bounds tests and mocked Neta flow verify0.45 is used; no weights/image generations run. Mock face-quality checks do not prove actual resemblance; one live same-request comparison needed. Not an identity adapter/LoRA and outfit concepts still not wearable assets.

Validation268 frontend tests passed,2 optional skipped;2 native image tests passed; mock reference pipeline passed; final build status follows. User should restart and try previous "Draw yourself in a summer dress using Animagine" request once for comparison. Manual slider available in Create picture when avatar reference checked.

## Masked clothing changes — 2026-10-21

User reports self-reference0.45 improved quality but preserved hoodie instead of summer dress. Added clothing-specific masked image-to-image rather than raising full-frame variation. prepareAvatarClothingMask composites current outfit alpha, finds its bounds, adds20% horizontal space for new skirt shape and small lower margin, never expands upper edge into head, subtracts current hair/accessory silhouettes and exports a same-size JPEG mask. Region is approximate clothing bounds (may include limbs), not semantic garment segmentation. Actual default asset outfit begins below eyes; source alpha bounds inspected without generating/editing output assets. Fail explicitly if no separate outfit layer or reference; no silent full-frame fallback.

Clothing terms in explicit self-reference requests enable clothing-only mode by default; new manual checkbox can disable it. Initial clothing variation0.75 allows stronger redraw inside mask; general self-reference remains0.45. Prompt explicitly replaces original clothing while preserving reference identity. UI explains original pose retained. prepareReference/prepareClothingMask share the snapshot and cancellation token; no stale preparation can launch. Native validates bounded JPEG referenceMask and requires reference. Worker validates dimensions match, pads both identically, thresholds and softly feathers mask, saves clothing-mask.png. SD uses verified installed --mask flag; Neta uses existing comfy.sample noise_mask. Both composite generated pixels over supplied reference only inside mask, preserving outside areas. Metadata clothing_mask_used/effective denoise retained. No external models/downloads/server, no outfit layer installation.

Validation269 frontend tests passed,2 optional skipped;2 native request/header tests passed; frontend/native builds passed. Mock Neta integration checked mask reaches sampling and protected white/top pixels remain reference while editable region changes. No real generation run; dress adherence, seams and live face/hair preservation need one comparison. User should restart and repeat summer-dress request once. Existing portrait/appearance improvements not reverted.

## Animagine garment-target prompt correction — 2026-10-21

User confirms masked result preserves Mana very well but still copies hoodie. Inspected exact saved job image-1792526618643034700: mask active, denoise0.75, Animagine768x1024/20steps/CFG7/seed42. Garment request was buried after long instruction prose. Official Animagine4 model card says tag-based captions/order; natural-language instructions may be ineffective: https://huggingface.co/cagliostrolab/animagine-xl-4.0 . Added Animagine-only clothing prompt compiler: requested garment first, concise character/composition/quality tags; no long instruction preamble. For requested dresses, adds hoodie/sweatshirt/shorts as negative tags only if user has not explicitly requested those items. Other models/general self-reference prompts and mask/strength unchanged. UI compiles with selected model; test preserves red summer dress at prompt start and protects explicit hoodie combinations. No model downloads.

Validation270 frontend tests passed,2 optional skipped; frontend/native builds passed. Live saved-reference comparison attempted with exact reference/mask/seed/settings, prompt-only changes; first GPU attempts failed from memory pressure, user explicitly stopped chat model. One final unsandboxed comparison is running; do not claim it succeeded until output reviewed. Logs work/clothing-target-check.log and active path work/clothing-candidate-path.txt. Failed attempts not saved to library or chat; no unrelated process killed. Candidate output is for comparison, not automatically accepted.

Animagine candidate outcome: no completed image accepted. After user stopped model, a final host comparison still spilled to RAM (~39s/step). Stopped only exact-request-path-matched owned Python process tree to avoid a long run; no unrelated models/apps stopped. Two earlier GPU attempts failed memory checks. Prompt compiler is deployed and automated tests/builds passed, but visual dress adherence is pending one user run with sufficient free GPU memory. Do not repeat generation automatically or claim candidate quality verified.


## 2026-10-21 — GPU image/chat handoff (built; live validation pending)

GPU picture jobs now temporarily unload only the chat server started by Mana, then restore it after completion, Stop, startup failure, or closing the image panel. An explicit Stop model prevents automatic restoration. CPU images keep chat loaded. Externally started chat servers are left untouched and produce an actionable message before a GPU image starts. Job ownership and GPU leases also cover cancellation during startup.

Worker GPU-memory errors now have a short message; complete diagnostics remain in the image job’s `job.log`. Native polling preserves the worker’s structured error instead of replacing it with a traceback. The Animagine garment-tag prompt remains included; clothing quality is still awaiting live validation.

Validation: frontend build passed; 4 focused handoff/lifecycle tests passed; 2 native image tests passed; Python syntax passed. Full foundation result recorded in work/image-memory-final-tests.txt. No model generation was repeated. `npm run tauri build -- --debug --no-bundle` reached native linking but Windows denied replacement of the open target/debug/mana.exe. After the user closed Mana, the same Tauri build succeeded and replaced target/debug/mana.exe. The bundled scripts/image_job.py SHA256 matches source. Foundation suite: 274 passed, 2 optional skipped. User live image test remains pending.


## 2026-10-21 — SD GPU budget follow-up
The user's rebuilt app reached the new friendly error, but image-1792587000062818200 still exhausted VRAM with 4900 MB of resident UNet weights and no workspace. Read-only process inspection found another Qwen server on port 8090 alongside Mana's own 8080 server (plus CPU Gemma servers on 8766). None were terminated. Current GPU usage after chat restoration is not evidence of usage during image sampling.

SD worker now uses explicit --max-vram -1 (reserve 1 GiB of live free memory), sequential CFG, tiled VAE, and CPU text encoding. Confirmed flag semantics in the installed sd-cli help and local engine source; this enables graph segmentation under an explicit budget rather than an unlimited budget. CPU and NetaYume settings remain unchanged. Two Python memory-policy tests passed. Updated worker copied to target/debug/scripts/image_job.py; SHA256 matches source. No executable/frontend change needed, so no close/rebuild needed for this worker-only fix. No fresh generation run; user live validation pending. Unrelated servers are left alone.


## 2026-10-21 — SD memory budget verified with a real diagnostic
The next user attempt image-1792588110450445500 confirmed --max-vram -1 still allowed ~5989 MB managed residency and failed with 4900 MB UNet weights / zero free device memory. Replaced the automatic reserve with an explicit 3 GiB cap; sequential CFG, CPU text encoder, and tiled VAE remain enabled.

After user pressed Stop model, ran ONE two-step diagnostic at the original 768x1024 with saved original prompt/reference/mask/strength using the updated source worker. exports/images/memory-diagnostic-1792588214704768000 reached ready and wrote output.png/image.jpg, ~19.74 seconds. This verifies allocation, sampling, decode, and masked output; two steps do not establish final image quality. No chat/library entries changed and no unrelated processes were stopped. Copied updated worker into target/debug/scripts/image_job.py; matching SHA256 190EF315A3BD5B2CEF1EBD6BEEFA298A3998F51B8CA8E43761F782A63556C3BE. No app restart required. Two Python policy tests pass. User full 20-step image test pending; chat was intentionally left stopped per the diagnostic request and can now be started normally.


## 2026-10-21 — Visible hair protection in clothing masks
User's full generation image-1792588340742550200 finished (GPU budget fix works) but retained hoodie torso above an edited skirt/lower body. Inspected saved clothing-mask.png and raw output.png: back-hair silhouette incorrectly protected the entire upper torso, even though body/outfit render above it.

prepareAvatarClothingMask now composites protection in actual avatar layer order: hair/accessories add protection; body, outfit, and other overlying layers remove occluded protection. Visible front hair is then protected again. Face remains outside the outfit bounds. This changes the edit mask rather than prompts or denoise. Source and frontend build pass. Added layer-order regression for opaque hidden back hair vs visible front hair. No new generation requested/performed. Native executable rebuild and live mask/image validation pending if Windows still holds mana.exe open.


## 2026-10-21 — Outfit quality review remains open
User requested finishing outfit editing before other features. User stopped chat for ONE real candidate: exports/images/outfit-quality-check-1792589119566383100/image.jpg. Saved same reference/mask at 768x1024, 28 steps, cfg 5.5, strength .8, seed42; simple sundress, wide shoulder straps, closed-toe shoes. Completed successfully. Visual review: feet and strap construction improved, but collar/neck edge and anatomy still need work. Do not mark outfit quality or wearable asset pipeline passed.

Frontend adds 28-step/cfg5.5/.8 defaults for initial Animagine clothing references, defaults closed-toe footwear unless user specifies footwear/bare feet, and wide summer-dress straps unless a construction is specified. Explicit strapless/sandals requests preserved. No changes to worker memory policy. Candidate also requested simple/knee-length clothing; those specifics were NOT made universal defaults. Full foundation 276 passed, 2 optional skipped; frontend build passed. Native packaging being attempted; if locked, close Mana and rerun npm run tauri build -- --debug --no-bundle. The next work is collar/neck edge and body consistency, not switching to artwork or claiming finished quality.

2026-10-21 build completion: user closed Mana; Tauri debug build succeeded and replaced src-tauri/target/debug/mana.exe with outfit-quality defaults. Bundled image worker hash matches source (3 GiB memory cap retained). Collar/neck edge and final user acceptance still pending; no further generation run.


## 2026-10-21 — Preserve neck anatomy for outfit edits
User found pasted-head appearance on image-1792589410588803000. Raw output.png already contains over-dark red neck shadow: final composite alone is not the cause. First experiment removed outfit layer from conditioning; neck remained too red. Second experiment also protected original underlying body neck/shoulder transition with a soft ~1.3%-height lower fade. exports/images/neck-skin-check-1792589802696287400/image.jpg completed in 48.71s; visible neck connection improved and red band removed. Two total test images in this turn, no automatic batch/retry. Diagnostic manually composed default body/hair/eyes/mouth; last candidate omitted optional headset/hairclip, so it is a neck test rather than a complete selected-accessory fidelity test.

Implementation: prepareAvatarReference receives clothingEdit flag, uses generationReferenceLayers to exclude old outfit only in clothing edits. Vision/general artwork references stay dressed as before. prepareAvatarClothingMask retains original visible-layer hair protection and adds a body-derived neck protection gradient. neckTransitionRow detects narrow neck widening into shoulders in the standing base layer; unsuitable silhouettes skip added neck protection. App passes clothing-edit mode to reference preparation. Selected actual app accessories remain in the real reference via buildLayers. This is concept editing, not wearable PNG export.

Frontend build and focused reference/neck tests passed. Full foundation result: work/neck-preservation-tests.txt. Tauri debug rebuild succeeded after user closed Mana; updated target/debug/mana.exe. Full foundation: 278 passed, 2 optional skipped. User live review remains pending; do not call all anatomy or outfit quality solved.


## 2026-10-21 — Outfit framing, accessories, and transparent PNG prototype
User explicitly authorized work while Mana is closed and a transparent outfit PNG prototype. Added OutfitPrototype workspace from Wardrobe and Make outfit PNG in chat/manual generation. Manual multi-polygon keep/remove masks, source picture import, body preview in avatar layer order, alignment/frame controls, transparent body-sized RGBA PNG export, matching source+selection JSON reload. Native fixed-root exporter writes only new folders under exports/outfits and validates header/dimensions/metadata. No auto-install/equip or avatar asset replacement. Daily outfit/initiative work pauses while prototype workspace is open.

Generation: clothing edit bounds now reach source bottom; worker applies matching 92% framing to reference/mask and records layout. Central neck-column protection avoids preserving original shoulder/strap silhouettes. Current accessories omitted by default for clothing reference/mask (manual checkbox retains them); real avatar config unchanged. Dress-only references draw a neutral gray dress guide after base body and before foreground hair; Animagine dress variation .72, 28 steps, cfg5.5; explicit feet-visible/arms-at-sides tags. Other garments keep their prior reference behavior.

Three real candidates: outfit-framing-check-1792590725720991400 (feet visible, rejected arm crossing), outfit-pose-check-1792590825351979300 (.6 variation, rejected for retaining base garment), outfit-guide-check-1792590965963960800 (plain new dress, feet inside frame, no old accessories; garment/pose still stochastic). No infinite batch, downloads, ComfyUI server, unrelated process kills, or gallery/chat writes. Diagnostic references manually composed default layers; not evidence of all wardrobe combinations.

Produced a manually traced transparent sample exports/outfits/prototype-summer-dress-v2/{outfit.png,preview.png,source.jpg,selection.json}; checked 843x1264 RGBA alpha and visually inspected on default base. v1 sample retained skin triangles and is rejected; v2 is primary. Outlines can be refined. Documentation docs/OUTFIT_PNG_PROTOTYPE.md explains usage and limitations. Automatic segmentation/warping and perfect garment anatomy are NOT finished. Full foundation log work/outfit-prototype-final-tests.txt; native exporter unit test and two Python memory tests passed; mocked reference encode/mask route passed. Native packaging in progress; final status below.


## 2026-10-22 — Prototype build completion
Tauri debug build succeeded at src-tauri/target/debug/mana.exe with all new UI/native export routing. Bundled scripts/image_job.py SHA256 matches source (00A969CECD4B906E75F1A5666621C12C44FBDE17B7D0FA749F1673D424C47972). Foundation: 282 passed, 2 optional skipped. Python worker memory-policy tests: 2 passed. Mock tensor reference/mask framing route passed. Native prototype validation/export tests recorded in final run. Actual example PNG and original-body preview inspected; user interactive editor review remains pending. Mana left closed; no outfit installed or equipped. Main guide docs/OUTFIT_PNG_PROTOTYPE.md; main sample exports/outfits/prototype-summer-dress-v2. No new work should be inferred as approved beyond these completed improvements/prototype.


## 2026-10-22 — User rejected flat-guide generation; drag and garment-only route
User reported the gray dress-guide result was worse, accepted manual PNG prototype and requested dragging on body preview plus clothing-only generation. Removed the neutral gray dress guide from reference preparation and reverted dress redraw .72 → .8. Keep prior feet framing, neck column protection, accessory omission and GPU memory policy. Removed unused guide drawing helper. Do not call old guide candidate a quality pass.

Added pointer-captured dragging on body preview (responsive display → body-pixel conversion, bounded offsets), cancellation/lost-capture cleanup, keyboard arrow nudges with Shift increments. Preview layer images now cache across drag updates instead of asynchronously reloading/flickering each move. Numeric controls/export use the same transform.

Added Generate clothing only (no person) in Create a picture; Wardrobe Design an outfit defaults to this mode. Explicit chat requests containing clothing/outfit/garment only or without person route to it. It compiles garment-only prompt/negatives and skips avatar/mask preparation. Still a regular image on plain background; manual outline is needed for alpha. No new image generation was run this turn, so actual checkpoint adherence/quality remains unverified.

Frontend build passed; foundation 284 passed, 2 optional skipped. Tauri debug build succeeded and replaced src-tauri/target/debug/mana.exe. User can reopen Mana; live drag and garment generation review remain pending. No unrelated systems or existing outfit files changed. Guide updated: docs/OUTFIT_PNG_PROTOTYPE.md.


## 2026-10-22 — Eraser/background cleanup and corner scaling
User reported retained background, difficult hole polygons, .25 minimum too large, and wanted preview resize dragging. Reworked outfit editor: eraser/restore brush strokes with size control, connected-color corner cleanup and background-click tool with tolerance, grouped Undo edit, full-picture selection, and sticky cleanup toolbar. Masks cache independently of placement; preview resize/move no longer reflood background. New actions survive selection.json reload and old polygon history remains compatible. Native export command unchanged.

Pink alpha-content bounds and four resize handles now draw on body preview only. Uniform opposite-corner anchoring, pointer capture/cancel, display-to-body coordinate conversion, .02–4 scale range, hover cursors, keyboard movement, numeric controls, Reset position and size. Export uses raw transformed cutout without control handles. No new image generation this turn; model quality remains unresolved.

Validation: frontend build passes; 287 foundation tests passed, 2 optional skipped. Tests cover pale enclosed fabric vs connected background, clicked holes, brush/history validation and grouped undo, opposite-corner anchoring and smaller scaling. Final Tauri debug rebuild succeeded, including cursor/reset controls, at src-tauri/target/debug/mana.exe. Live UI brush/handle review still pending; user can reopen Mana.


## 2026-10-22 — Selectable clothing pieces and fresh request seeds
User accepted easier editor, requested selection for sets with bottoms/shoes, deferred accessory depth, reported identical generation. Implemented up to 12 named pieces sharing one source image, each with independent cleanup/position/scale. Blank Top/Bottoms/Left shoe/Right shoe buttons; Select piece source tool; click opaque preview pixels to select/move; active-only bounds/resize. Combined transparent PNG exports all pieces in order. Parts/active ID persist in selection.json; legacy single-piece import supported. Source-file replacement resets pieces intentionally.

Make outline a separate piece snapshots active cleanup and clips new piece to outline, subtracting the same area from original. Removed backgrounds stay removed. Split clipping is a cleanup-undo floor; further edits can undo to that floor. Accessories remain deferred and no depth/layer changes or wardrobe installation are included.

Inspected recent saved requests: matching isolated-garment jobs both seed42/same prompt. New requests now get fresh cryptographic seed (Math.random fallback in non-crypto test/browser contexts), collision with prior seed avoided. Keep seed checkbox restores repeatability, direct seed editing enables it, actual seed updates UI/job/filename. No real generation run this turn, no aesthetic quality claim.

Validation: frontend build passed; foundation 290 passed, 2 optional skipped. Tests cover independent piece snapshots, multi-piece reload/legacy compatibility, split cleanup/clipping retention, and deterministic fresh-seed collision behavior. Full log work/outfit-pieces-tests.txt. Tauri debug build succeeded and replaced src-tauri/target/debug/mana.exe; user can reopen Mana. Interactive multi-piece selection/composition needs user validation.

## 2026-10-22 — Standalone Qwen artwork prototype
Reproduced the active settings from the user's reference-art workflow using installed core tensor operations directly. Added scripts/qwen_reference_candidate.py and docs/QWEN_REFERENCE_ART.md. Dynamic allocator initialization was necessary to match installed desktop loading behavior; corrected Qwen single-frame VAE output handling. Final reference-art sample saved successfully in60.79s at exports/images/qwen-reference-check-1792631848914/image.png and visually inspected. New dress/pose/scene and recognizable silver hair/blue eyes retained; exact identity/detail quality awaits user acceptance. No production backend/default changes, downloads, gallery saves or wardrobe/editor changes.

## 2026-10-22 — Qwen wired into Mana
Added a dedicated Qwen model family in Create picture and explicit using/with Qwen chat routing. The accepted Rapid SFW/modern-anime reference workflow is now scripts/qwen_image.py, dispatched by the existing owned image worker. Native owns fixed local model and turnaround-sheet paths, checks dependencies, isolates Qwen GPU/reference/dimension policy and packages the new module. Self requests use Mana's fixed turnaround sheet; unrelated requests do not. Four steps/CFG1/1280x720 defaults; existing chat GPU lease/Stop/result/gallery paths reused. Animagine default and paused outfit editor retained.
Validation:292 foundation passed/2 optional skipped;3 native image tests passed; Python compile and Tauri debug build passed. Production dispatcher generated a separate library artwork in63.67s; PNG/JPEG visually checked. Packaged worker hashes match source. Live app interaction checks remain user validation. Docs: docs/QWEN_REFERENCE_ART.md and docs/IMAGE_GENERATION.md.

## 2026-10-22 — Qwen current-avatar reference
Added manual sheet/current-avatar choice and explicit current-avatar chat phrasing. Current snapshot uses selected dressed avatar layers plus accessories, not a clothing edit mask; fresh per job, no background. Removed hardcoded identity colors from Qwen prompt. Native/TS enforce mutually exclusive sheet/JPEG sources and worker validates JPEG before model imports; metadata records source. Turnaround default retained.294 foundation pass/2skip,3 native image tests,2 Python input tests. No GPU generation repeated; user will test later.

## 2026-10-22 — Cleaner clothing-only Qwen outfit generation
User resumed improving outfit generation; kept PNG editor paused. Wardrobe Design an outfit now uses explicit Qwen/clothing-only and a concrete coordinated cardigan/skirt/shoes example. Added Qwen isolated-clothing prompt with separated requested objects, gaps/front views/clean practical styling, gray background and no human/reference attachment. Clothing-only negatives discourage labels/text. General Animagine default remains.
Same-seed production worker comparisons: first design-sheet wording generated labels; revised isolated-object wording removed labels and retained clean separated pieces. Final inspected PNG exports/images/qwen-outfit-set-1792634662005423700/image.png, about51s. Background and fitting are still needed; no transparency/wearability guarantee, no editor changes.296 foundation pass/2skip; production worker completed; frontend and Tauri debug builds passed.

## 2026-10-22 — Atelier workspace
User requested one Design → Make → Edit → Save menu named Atelier; deferred Wardrobe full-page inventory grid recorded in docs/ROADMAP.md. Added full-page Atelier from More/Wardrobe and Open in Atelier from generated pictures. Embedded existing Qwen designer/editor with stage views; both remain mounted across navigation, explicit new-picture handoff remounts only the editor. Save uses existing PNG/selection export with no silent wardrobe install. Existing editor cleanup/piece/fit tools retained. Character-reference source selector is in manual Create picture rather than an in-progress inline card. Atelier blocks background initiative/hands-free and journal opening while active; closes owned generation via existing cleanup. No GPU generation repeated.
Validation297 foundation pass/2skip;2native PNG export tests pass; Tauri debug build succeeded. docs/ATELIER.md documents workflow and disk-save boundary. Live UI checks pending.

## 2026-10-22 — Full-page Wardrobe inventory
User brought the deferred inventory redesign forward. Replaced drawer/list Wardrobe with full-page workspace, actual layer thumbnails, current-look preview, category item grids, name search and available/equipped/locked filters. Saved looks moved to a dedicated category; daily/seasonal controls and Atelier shortcut retained. Existing equip/unlock/default/optional accessory and saved-look persistence rules preserved. Added WardrobeThumbnail display-only canvas crops and wardrobePreviewLayers helper; skin previews stay dressed and neutral. App passes actual assets and suppresses hands-free/background journal opening while Wardrobe is active. No native/data-format change or image generation.
Validation299 foundation pass/2skip (301total), including preview layer isolation/config immutability and stateful inventory selection/search/accessory/lock/look/category tests. Tauri debug build succeeded. Live visual and full interaction review remains user check. Updated docs/ROADMAP.md from deferred to implemented and added docs/WARDROBE_INVENTORY.md. Atelier exports still require separate wearable-item import, unchanged.

## 2026-10-22 — Upload own outfit and save it as wearable inventory
Made Atelier upload prominent with a direct file-picker action linked to Make; existing PNG/JPEG/WebP validation and editing retained, isolated-upload framing defaults1. Added Save to Wardrobe alongside existing PNG/project export. Native writes unique validated RGBA outfit/selection files into app-data wardrobe/outfits, preserves bundled files and existing items, merges imported outfit image paths into avatar scan/read through existing containment checks. Assets refresh after save; user chooses the item in Wardrobe to equip. Friendly names, source-destination save dedupe and invalid-before-write validation included.
Validation300 foundationpass/2skip;4native export/import/rejection tests;8avatar asset path tests (Windows junction fixtures needed outside-sandbox rerun, passed). Tauri debug build succeeded. No real user library/settings modified during testing, no imagegeneration. Docs ATELIER/WARDROBE_INVENTORY updated including separate library backup requirement. Live upload/save/equip check pending.









## October 31 — fit-only outfits and body depth
New clothing-only generations retain fabric: automatic matte, underarm, collar and opening cleanup is disabled. Fitting, sizing, body-free source validation and fit warnings remain. Exterior background removal still prepares transparency. Legacy recovery preserves its older behavior.

In Atelier, outline a region without applying/erasing it, then choose **Send behind body**. The editor separates that selection into an editable back layer; **Bring in front of body** reverses its placement. Without an outline, the action moves the whole active layer. The original source is retained; front hair still draws over front clothing. Layer names show body placement.

Review projects and approved wardrobe outfits preserve front/back PNGs and editable source. Direct wardrobe exports also retain a project for reopening. Existing saved outfits are not modified.

Validation: 12 garment tests, 20 native outfit tests (including save/approval persistence), frontend regression suite and application build. Manual app visual acceptance remains for the user.


October 31 follow-up: removed obsolete native full-avatar-reference requirement from outfit launch. Body PNG validation and Qwen validation remain; the worker creates its clothing-only reference. Added 16 optional editable starting presets in For review (seasonal, casual, sailor, cardigan, pinafore, tea party, rain, winter, starlight, sports, sleepwear, kimono-inspired and festive). Free design descriptions and Mana-invented designs remain available.

October 31 correction: expanded the automatic combination pool from 120 to 480 (8 palettes × 10 garment styles × 6 details). Chat-invented designs receive a varied, non-repeating pool direction they may reinterpret; direct descriptions still take priority. The 16 manual shortcuts are separate and now live in a collapsed, height-limited button picker rather than a native dropdown. Targeted generation tests: 14 passed.

October 31: Atelier import, draft library/banner and category/upload controls now live in a collapsed Setup & drafts section. Its summary indicates available saved drafts; stage navigation stays visible. Expanded setup scrolls within 35% of the viewport and does not remount the editor.

October 31 editor follow-up: Edit uses the remaining workspace height. Save edits to review is rendered in the shared footer beside Continue to save. Zoom view is an explicit toolbar tool; wheel scrolling remains native for other tools. With Zoom view active, wheel zoom preserves the point under the pointer. Existing zoom slider/buttons and Space/middle-button pan remain.

October 31: added Polygonal Lasso toolbar tool. Click successive anchors; the next segment follows the cursor. Click within 10 screen pixels of the first anchor or press Enter / Close selection to close. Backspace undoes a point; Escape cancels. Closing does not apply an erasure: selection remains available for Send behind body / separation / Apply selection. Existing outline and magnetic/freehand tools remain.

October 31 precision controls: selection strokes now remain one screen pixel wide regardless of canvas zoom; anchor markers are smaller. Ctrl+wheel (also Meta+wheel) zooms under the pointer from any editor tool, while unmodified wheel scrolling remains native unless Zoom view is active.


## October 31 — occasional hair/accessories and review tools
- Separate persisted Off / weekly / twice-weekly schedules in each creation section under For review. Defaults are Off. Background runners live in App and work while the wardrobe is closed, Mana is idle for two minutes, chat model is ready, and the app is visible. All three occasional creation timers share a synchronous queue lease. Claims advance durably before generating: no missed-week backlog, failures wait for the next slot. Status/Stop appears during background work; last result is saved.
- Automatic hairstyles vary the style direction while using the original silver-hair reference and existing fitting pipeline. Accessories use Mana's chat idea generator. Both always enter review and never auto-equip or auto-approve.
- Hair/accessory review now offers search (including notes), category/status filters, sorting, rename, duplicate, needs-edits notes, batch approve/dismiss with confirmation, and Restore initial fit with confirmation. Restoring creates a new revision without regenerating; old revisions remain.
- Inspect / compare uses the roomy outfit comparison UI, with source / initial fit / current edits, linked scrolling, View alone, zoom, and hair/face close-ups. Source-generation metadata survives later editor saves. Older accessory items without raw source show their stored source image.
- Original saved wardrobe items are not changed. Existing review records default cleanly to empty notes and Needs edits off.

Testing to do in Mana: enable hair/accessory schedules independently; create one of each manually to test the same generation path; inspect initial/current, toggle On Mana and View alone; rename/add notes, filter, duplicate and edit the duplicate; restore initial fit; approve/dismiss selected reviews. The scheduler itself was tested with simulated due times, not a live multi-day wait. No fresh GPU generations were run for this UI/scheduling update.

October 31: For review creation, recovery and pending-review sections are now independent collapsed panels. Headers retain pending counts, schedule frequency and running status. Collapsing keeps mounted controls, drafts and jobs alive; it does not cancel work or reset form values.

October 31: aligned all collapsible review panels by removing the outfit-only centered/max-width wrapper styling. Refreshed the deferred-work document to distinguish the accepted manual cleanup flow from obsolete historical plans.


## November 1 — stable singing reference and Country Roads comparison
User reopened singing quality/voice consistency work, naming Country Roads. Audit found the October 26 preferred #2 comparison used default-r2.wav, but future Create Cover and Cover Builder still defaulted to the older, previously converted singing.wav sample.

Created singing-stable-v1.wav as a byte-identical, separate copy of the preferred default-r2.wav, with SHA-256 provenance in singing-stable-v1.json. SINGING_REFERENCE now points at that versioned file. Chat references, old singing.wav and saved songs are unchanged. Create Cover labels the stable choice; song details identify stable/earlier/custom references. Disabling the stable option still explicitly uses the current chat reference.

Cover result metadata now records reference content hash, conversion seed, steps, guidance, smoothing and pitch shift. Requests without a seed use 42; native production already supplied 42. Configured Numba cache under workspace data/music-cache/numba to avoid the observed environment-cache temporary-file stall.

One controlled 12-second Country Roads audition (36–48s) compares the accepted chat-reference 50-step sample with 70 steps. Same guide/reference content/seed/guidance/key. No extraction/full-song regeneration and no automatic pitch shift. Candidate is an audition, not listening-approved, and production quality remains 50 steps. See exports/singing/country-roads-consistency-20261101. Voice identity cannot be validated from pitch/RMS numbers; user listening remains necessary.
## December 14 — shared creative page presentation

Shared project pages now render each saved co-author line in its own credited panel across the phone, keepsake album, home display and SVG export. The page uses the existing validated credits and escaped line text; single-resident creation layouts and completion rules are unchanged. The production build passed. No tests or live acceptance were run; richer generated artwork and live group-page acceptance remain open.

## December 14 — resident reading groups use the finished pavilion

New resident-led park-reading group proposals now receive the Reading Pavilion as their saved venue only after its project is complete. Group travel targets a small floor-safe gathering layout in front of the pavilion, the phone identifies the venue, and residents use their reading pose during the gathering. Existing saved plans keep their original park destination; circles and traditions can suggest the pavilion when it is available. Production build passed. No tests or live acceptance were run; confirm travel, arrival positions and reading poses in the live app.
### 2026-12-14 Manaverse project-page art pass

Expanded the trusted SVG illustrations for pond, tree, flower, book, bookmark, bottle, star and moon designs with layered cel-shaded shapes and a framed art panel. Existing project records, design identifiers, contributor credits, escaped model text, sharing rules and export format stay unchanged. No build or tests were run; bespoke generated art and additional project formats remain open.


## December 14 — Lyra hosts small library reading circles

Lyra's resident-led reading slots now route a group of at most three residents into the existing library scene and use the established library floor positions. Any underage guest must have their trusted adult in the same group; the journey keeps children alongside an accompanying adult. The existing pavilion and park venues remain unchanged for other hosts, and saved outdoor park plans retain their destination. This indoor visit is excluded from offline completion pending live travel/arrival acceptance. No build, tests or live app check were run.
## December 14 — Library creative afternoons join the resident group loop

Lyra's existing library reading-circle venue now also supports her small creative afternoons. At most three residents attend, including Lyra and up to two invitees. Under-18 residents travel with an adult, and children under thirteen follow their existing guardian rules; if a required accompanying adult declines, the child is removed from the group. Creative meetings hold for 90 seconds before completion. If the group actually completes a shared digital sketch page, its creation is recorded separately from the attendance memory. This venue is excluded from offline auto-completion pending live route and arrival acceptance. No build, tests or live app check were run.
## December 14 — Keep map interaction dialogs inside the scene

Beach, market and house-board dialogs now portal into the active scene viewport instead of the full Companion Room pane. This leaves chat outside the overlay, and dialog clicks or scrolling do not pan the scene beneath it. No build, tests or live layout review were run.

## December 14 — Soren Outfit 2 walk comparison staged

A review page now compares the eight candidate walk frames against Soren's installed, accepted eight-frame walk. It includes stepping controls and the complete pose sheet; all new art remains outside the wardrobe manifest and uninstalled. This is a review artifact only; no build, tests or live acceptance were run.

## December 14 — Keep all in-world menus inside the active scene

The resident invitation menu and Town Hall notice board now use `SceneInteractionDialog`, alongside phone, beach, market and house-board interactions. This removes their app-window anchoring/scene-flow exceptions. The decoration editor remains nested above the Town Hall board and scene-contained. Static review and `git diff --check` passed; no tests or build were run. Live acceptance still covers only Aishi’s phone and Map panel on Manaverse Street in the three-panel layout. Other dialogs, maps, scrolling and resizing remain open.
# 2026-12-14 — Keep focus stable in scene-contained menus

The shared map-dialog helper now focuses a usable control when its visible scene pane is ready and restores focus to the opener after close. Pane resizes no longer rerun the focus effect; this prevents focus jumps during the existing clipping/resize behavior. Production build passed. Local Vite preview checked the Town Hall board at 1280×720, 900×700 and 820×700; focus stayed on the selected tab after resize and returned to the board opener after close, with the chat undimmed. Full live keyboard acceptance remains open.

# 2026-12-14 — Restore Town Square editor focus

Added modal semantics to the Town Square decoration editor and unsaved-changes confirmation. The confirmation returns focus to its originating editor action when dismissed without discarding. `npm run build` passed; no tests or live keyboard sweep were run.
## December 14 — Add schedule-grounded adult quiet routines at public places

Offline routine continuity now records one authored quiet pose for an adult resident already scheduled at the Community Garden, beach, market, café, Lyra’s Library, Town Square, Coast Lane lobby or Workshop. The entire 30-minute interval must remain at the same place, uncommitted, available, need-appropriate and weather-safe outdoors. Existing children remain on home/park routine records. No purchase, dialogue, shared activity, skill gain or finished creation is inferred. `npm run build` passed; no automated tests or live save/reopen acceptance were run.

## December 14 — Move Coffee Shop specials into the scene

Replaced the Garden café specials disclosure above the Coffee Shop map with a hotspot on the counter and the shared scene-contained dialog. `npm run build` passed. A local 1280×720 preview confirmed the menu stays in the Manaverse pane and chat remains outside; no order was placed. Other maps/menu combinations, native Tauri and the full keyboard/focus sweep remain open.
# 2026-12-14 — Add Aishi’s shared-page notebook craft

Added a ribbon-bound notebook recipe from one purchased pocket notebook and reusable ribbon. The craft is saved separately from the digital page, preserves its contributors’ credits, and participates in the existing consent-based keepsake gift path. Production build passed; no tests or live craft/gift/reopen acceptance were run.
# 2026-12-14 — Add Coast Lane lounge reading circles

Expanded Coast Lane hosted groups from sketch-only to include quiet reading in the public shared lounge. Saved plans use the lounge title and read pose; offline summaries name the lounge instead of calling it a park gathering. Existing guest cap, schedules, adult accompaniment and guardian checks remain in force. `npm run build` passed; no tests or live invitation/route/recovery checks were run.
# 2026-12-14 — Add shared reading-reflection pages

Extended the resident-led shared-page path to quiet reading groups. The host and guests contribute separately, attendance and consent determine credit, and the artifact is a digital reading-notes page rather than a claim about any book. `npm run build` passed; tests and live creation/recovery acceptance were not run.
# 2026-12-14 — Continue saved group pages while away

Allowed the offline resolver to finish supported Reading Pavilion gatherings and pre-agreed shared reading/sketch pages. It still requires a full eligible slot, checks schedules and overlapping commitments, and applies weather at the outdoor Pavilion. The saved lines already exist before the app closes; no new dialogue or contributions are produced. Production build passed; no tests or live away/return verification were run.
## 2026-12-14 — Record completed public group plans

The Town Hall Chronicle now adds completed resident-led public group plans after checking saved start/end timestamps and actual attendance. Entries use supported activity and venue labels, filter attendees against the accepted participant set, exclude the home library, and never copy invitation text, reasons or coauthor lines. `npm run build` passed. No tests were run; no completed group record was available for live Chronicle or persistence acceptance.

## 2026-12-14 — Record resident-built park projects

Extended the Town Hall Chronicle to include the completed Little Reading Pavilion and Park Wayfinding Sign. It validates saved completion and requires at least two actual contributors derived from live/offline work sessions; proposal reasons and member comments remain private. `npm run build` passed. No tests were run; live rendering and save/reopen acceptance remain open.


## 2026-12-14 — Preview beach, market and apartment menus

In the local All three layout, opened the Shellglass Beach activity dialog, Thread & Tide Outfitters shop, and Coast Lane apartment board. All three stayed within their active map viewport with chat outside. No activity or purchase was confirmed. Town Square was restored. This is partial browser-preview acceptance only; native Tauri, other map/menu families, keyboard/focus and restart/recovery remain open.

## 2026-12-14 — Align offline personal routines with familiar-place rules

Under-thirteen residents retain their existing familiar daytime park routine records and can now also take a supported break in Town Square only when their saved schedule already places them there for the full interval. Residents aged 13 and up retain supported routines at eligible public areas. Weather, needs, events, commitments and schedule checks remain in force. This does not create supervision, conversation, shared activity, skill gain, purchases or finished creations. Code-only; no build, tests, or live away/return acceptance were run.
## 2026-12-14 — Guard scene dialogs against whole-room fallback

The shared Manaverse dialog target no longer falls back to the full Companion Room body when a visible map viewport is unavailable. In split layouts, that body can span the map, avatar and chat panes. A user screenshot exposed a full-app dim overlay, so source selection now waits for a real map/interior viewport. Production build and 13 focused town-map layout checks passed; no visual recheck was made. Room + Chat, All three and Tauri acceptance remain open.

## 2026-12-14 — First resident-authored playable project

- Added an optional one-session workshop puzzle goal for Tessa and Orion, using the existing tinkering evidence, supply charge and project save flow.
- Their project-completion generation now asks the resident to author a small, self-contained three-choice pattern/logic puzzle. The saved record validates question, unique choices, answer index and explanation; project serialization and existing evidence/credit checks still apply.
- Added a replayable answer UI to the saved project view and a trusted workshop illustration. Existing saved page formats and the user-approved character assets/animations are unchanged.
- Prompts and memories describe a puzzle only after it is saved and do not claim a physical mechanism or that anyone played/tested it.
- `npm run build` passed. No tests or live generation, play, accessibility, or save/reopen acceptance were run. Broader playable formats, bespoke artwork, and broader crafting remain open.

## 2026-12-15 — Shared garden observation pages

Residents may now propose an optional shared digital flowers page after a Community Garden observation visit. Garden sketches use the flowers design only, invitee credit remains separate from attendance, and saved pages require a completed session plus actual attending contributors. The feature makes no claims about planting, work, harvest or changed garden beds. Production build passed on 2026-12-15; live acceptance remains open.

Saved-time recovery also completes an already accepted garden observation visit when its full saved slot falls within the away interval and passes participant schedule, supervision, commitment, overlap, and clear-weather checks. Optional shared-page records remain limited to previously contributed lines and actual attendees. No beds or garden work are changed. Production build passed on 2026-12-15; tests and live away/return/save/reopen acceptance remain open.

## 2026-12-15 — Recover accepted beach-care gatherings

Offline gathering eligibility had a beach-care exclusion despite already carrying schedule, weather, duplicate-plan and personal-journal checks. Beach-care plans now pass the allowed-activity gate and save completion on the gathering, which the existing scene uses to hide only the three visible scraps. The record remains a resident-group outcome and does not credit Aishi’s personal shore journal. It does not claim swimming or broader cleanup. Production build passed. No tests or live away/return, interruption, timezone or save/reopen acceptance were run.

## 2026-12-15 — Sample Second Street menu containment

In the 1280×720 local All three preview, Second Street’s Activities and invitations panel remained inside the map pane with chat outside. Escape closed it and returned focus to the map control; no invitation or activity was started. This adds one sample only. Full map/layout and native Tauri acceptance remain open.
## 2026-12-15 — Add the Workshop to adult free-afternoon choices

Adult residents may now choose a brief, zero-cost free-afternoon visit to the public Workshop, joining the existing beach, market, Town Square, Community Garden and Town Hall destinations. Choices use authored interior positions and existing resident movement. They share the existing arrival, interruption, schedule and commitment checks; the saved-time recovery already supports validated indoor destinations. The new prompt makes clear that observation or sketch practice does not imply tool use, repair, purchase or a finished creation. No tests were added or run; `npm run build` passed.

## 2026-12-15 — Add a shared park-walk note

Resident-led park-path walks can now optionally include a small digital note page. Each willing attendee supplies their own line before the plan; the saved page is created only if at least two contributors attend the completed walk. Lines are described as planned reflections, not observations. The feature does not change the path or map, and no physical item is implied. `npm run build` passed; live proposal, attendance, interruption and save/reopen acceptance remain open.

## 2026-12-15 — Keep destination outing rules aligned

The valid adult outing areas now come from one shared list used both to present options and to mark arrival. This fixes the Workshop omission that otherwise prevented an arrived visit from entering continuity and saved-time completion. The outdoor subset remains explicit so indoor Workshop and Town Hall visits do not inherit outdoor weather checks. `npm run build` passed; live arrival and away/return acceptance remain open.

## 2026-12-16 — Keep walk-note return memories factual

When a previously agreed park walk with a shared note completes during eligible saved-time recovery, the return memory now names the saved page and says its lines were planned reflections rather than observations. The usual route/map and no-items boundaries remain explicit. `npm run build` passed; live away/return and save/reopen acceptance remain open.
## 2026-12-16 — Add another shared-page game

Added an optional game that asks players to restore a co-authored page’s distinct contribution lines to the order saved in the original creation. The round reads existing credits and text, uses Move up/Move down controls, and cannot change the creation record. `npm run build` passed; no tests or live acceptance were run.

## 2026-12-16 — Coast Lane outfit review prep

Made the Soren Outfit 2 and Mallow Outfit 2 interactive walk comparisons load approved frames from either a direct workspace-file preview or the app server. Confirmed the candidate sheets and referenced first approved frames exist. The animated browser preview could not be run because the computer-use session failed to initialize; both candidates remain uninstalled and the user still needs to review them. No tests/build were run because production source was unchanged.

## 2026-12-16 — Keep Town Chronicle history after source rotation

- Added a bounded, validated 512-entry public archive to room saves; merge it with the last persisted copy on each save so stale in-memory snapshots cannot discard prior entries. Backfill still-retained facts on load and use the archive in Town Hall paging. The archive contains no dialogue, private invitation reasons, or unverified audience claims. `npm run build` passed; no tests or live save/reopen check were run.
## 2026-12-17 — Add Town Hall to offline continuity

Added Town Hall as an indoor public area for saved-time co-presence records and quiet personal routines. Residents must already be scheduled there for the complete saved interval; the same age, needs, commitments, weather, schedule and overlap rules remain authoritative. This records presence without claiming a conversation, relationship change, civic work or project progress. No tests or build were run; live away/return and save/reopen acceptance remain open.

## 2026-12-17 — Soren Outfit 2 remains review-blocked

Regenerated a full sheet using the approved Soren sprite plus Luna/Lyra style references, leaving the flawed prior candidate out. The output still has obvious colored edge fringe, so it was rejected and not installed or copied into the project. The 48-set Coast Lane wardrobe gap remains open.

## 2026-12-17 — Deterministic save migration and menu regression guard

Room-save validation now uses persisted simulation timestamps or a stable fallback for legacy move-in dates. A normal app load captures one real timestamp and saves the normalized resident roster, preventing repeated backup validation from silently changing the migration result. Added a source-level guard for shared map menu bounds and keyboard focus behavior. Focused backup roundtrip, map-layout (14/14), and café gathering (11/11) checks passed, along with selected asset, portrait, phone, and keepsake checks run individually. No production build or live all-map/restart recovery pass was performed.

## 2026-12-17 — Reject Soren Outfit 2 regeneration previews

Two complete-sheet attempts used only Soren’s approved standing sprite and Luna/Lyra style references. The first rendered tile backgrounds and dividers; the second held the outfit and proportions closer but retained colored edge fringing. Neither was saved into the project or installed. Do not use the rejected outputs as references; the 48-set Coast Lane wardrobe gap remains open.
## 2026-12-17 —

2026-12-18 migration follow-up: a previously persisted Unix-epoch clock is recognized as the old missing-clock sentinel and resets to detection time. Modern saved clocks are preserved. Focused recovery tests pass 7/7, including sentinel migration (`work/recovery-sentinel-verified.log`).

## 2026-12-30 — Make manual music search feedback visible beside the controls

- Follow-up report: the user still saw no visible response after pulling the previous search/download fixes.
- Inspected the live Songbook component and found the manual search form only relied on the shared Songbook activity status, which is rendered elsewhere in the workspace. The search controls themselves gave no immediate acknowledgement that the submit handler had fired.
- Updated the Explore music form to validate an empty request locally, show an immediate live status beside the controls, and then invoke the existing discovery callback. The Request this song control now does the same while preserving the requested-song flag.
- The inline status prefers the native discovery status once it arrives, so blocker, search, and download messages appear in the same location as the controls.
- No search, downloader, rights-review, singing, or unrelated functionality was changed. Runtime validation still requires rebuilding and testing the desktop app.

## 2026-12-30 — Persist manual weekly web-cover blockers and failures

- User reported that the weekly Find and sing free public music now action still showed the previous Local SearXNG is stopped result after manually starting Docker and verifying 127.0.0.1:8879 returned valid JSON.
- Traced this specific button to runCover('web','',true), which is separate from the manual cover-inspiration search. Its early guard collapsed every condition into a generic busy message and returned without updating the persisted latest cover outcome; its manual catch also updated only transient status. This allowed the old persisted SearXNG failure to remain displayed and made the click appear to do nothing.
- Changed only the weekly web-cover manual path: it now reports the exact blocking prerequisite, immediately sets a starting status, persists precondition failures, and persists search/download/conversion failures as the latest cover outcome. Existing SearXNG and public audio importer behavior are unchanged.
- Added a regression test for exact blocker and failure persistence. Desktop runtime/build verification is still pending; do not claim that the music download now succeeds until the rebuilt desktop app confirms it.

## 2026-12-30 — Unblock the weekly public-music button itself

- Further inspection after the user still saw no change found the exact UI-level blocker: the weekly Find and sing free public music now button was disabled whenever `voiceUnavailableReason` was non-empty. This prevented the click handler from running at all, even though public search/download should not require a configured singing voice.
- Removed only the singing-voice availability condition from that button's disabled state; it remains disabled while Songbook is busy. The web search/download path can now run independently of voice readiness, and any later singing-stage error will be reported by the existing handler.
- Also persist the immediate Starting public music search status as the latest cover outcome, so the UI's visible Latest cover activity changes as soon as the action starts rather than continuing to show stale history.
- Added regression coverage for button availability and immediate persisted status. Runtime verification of the rebuilt desktop app remains pending.

## 2026-12-30 — Broaden weekly music content-rating evidence search

- User confirmed the weekly discovery button now executes, but five attempts ended with `Mana could not identify a suitable rating evidence page.` This isolates the next blocker to the evidence-discovery stage, before public audio import.
- Replaced the single generic rating query with three targeted SearXNG searches covering parental advisory, explicit/clean labels, album content advisories, age ratings, and official music metadata. Their results are combined before source selection.
- Broadened the evidence-page selection purpose and added a conservative keyword-based fallback when the local model declines every candidate. The fallback only chooses a public page for subsequent fetch; it does not mark the song safe or bypass fetched-page content review. The review still fails closed if the page does not actually provide adequate rating and lyrics evidence.
- Added regression coverage for fallback selection and multiple rating query variants. Runtime build/test verification is pending.
- Follow-up correction: rating evidence selection now retains up to 15 deduplicated results from the three search variants (rather than the default five), so results from the second and third queries are actually available to Mana's selector and keyword fallback.

## 2026-12-30 — Fix the next public music evidence blockers

- User supplied two successive failure states from the weekly web-cover flow: one candidate page was unavailable or exceeded the 1 MB fetch limit; another run could not identify a suitable lyrics evidence page after five results. No audio had reached the importer yet.
- Increased the bounded public evidence HTML fetch limit from 1 MB to 5 MB. Visible extracted text remains capped at 12,000 characters; HTTPS/public-host restrictions and no-credentials behavior remain unchanged.
- Added three targeted lyrics searches (official lyrics, full-text lyrics, and song/artist lyrics) and combined their results. Evidence candidate selection now retains up to 15 results for both rating and lyrics.
- Added conservative metadata-keyword fallback for lyrics candidates, alongside the rating fallback. This only selects a candidate for subsequent fetch; the actual page content must still pass Mana's existing fetched-page review. No safety gate is bypassed.
- Added regression tests for lyrics fallback and expanded search variants. Runtime/build verification is pending; successful audio download is not yet established.

## 2026-12-30 — Broaden the first-stage weekly music source search

- User reported repeated weekly discovery failures ending with `No new public music source pages were found. Nothing was downloaded.` This occurs before content-rating/lyrics evidence selection and before the public audio importer.
- Replaced the single generic source query with four parallel targeted searches: preference-aware free public audio, Free Music Archive, Pixabay music, and Musopen public-domain recordings. Results are merged and URL-deduplicated.
- Fixed an overly strict exclusion rule: previously every URL already present in the cover-idea shelf was discarded, even if that saved discovery had never been used or downloaded. The candidate pool now excludes only URLs already used in a completed weekly web-cover record, and re-adds saved discoveries that have no approved audio so a prior failed evidence attempt can be retried.
- Added regression coverage for multi-source discovery, saved-unused retry candidates, and used-record exclusion. Runtime/build verification remains pending; no successful audio download is claimed.

## 2026-12-30 — Dedicated SearXNG parser for public music discovery

- User reported the new four-query discovery still returned zero usable public music pages. Tracing the native search path found that the shared `search_web` parser discarded every general result with an empty snippet and capped each query at five results. Music discovery then independently required HTTPS URLs, so valid title-only public music catalog results could all disappear before the candidate stage.
- Added a dedicated `search_public_music` Tauri command, reusing the existing SearXNG service and Docker startup behavior but applying a music-specific parser: accepts title-only HTTPS results, deduplicates URLs, and returns up to 20 results per query. Existing general `search_web` parsing and all unrelated search features remain unchanged.
- Registered the new command and routed only the four weekly music-discovery queries through it. Added native parser tests for title-only results, the 20-result limit, HTTPS filtering, and deduplication, plus an app-level integration regression test.
- This addresses the zero-candidate failure before evidence review. Build/test and end-to-end audio download verification remain pending; do not claim a download succeeded until the desktop app is rebuilt and the downloaded file is observed.

## 2026-12-30 — Remove general-category restriction from music search

- User reports that the dedicated music parser still returns the zero-candidate error, though attempts take variable amounts of time. This indicates the command is running but the post-search candidate pool is still empty.
- Traced the dedicated search command's curl arguments and found it still explicitly sent `categories=general` to SearXNG. This could exclude music/catalog results indexed under other categories, despite using a music-specific parser and multiple music queries.
- Changed only `search_public_music` to omit the category restriction and let SearXNG search its configured categories/engines. The shared general `search_web` command remains restricted to its original general category. Added a regression test for this separation.
- Build/runtime verification remains pending. If the result pool remains empty after this change, the next patch should expose raw-result and filter counts per query rather than making another blind candidate-selection change.

## 2026-12-30 — Anime OP/ED reasoning and ZIP archive discovery

- User asked whether Mana should inspect ZIP downloads containing multiple OST tracks and use anime titles when choosing opening/ending songs.
- Confirmed the native public importer already supports anonymous public ZIP downloads. It safely extracts supported MP3/OGG/FLAC/WAV/M4A entries, ignores non-audio entries and unsafe archive paths, enforces 40-entry/64 MB archive/128 MB expanded-audio limits, and imports every audio entry into `public/downloaded-songs/`. The weekly flow previously did not explicitly search for ZIP/OST archives or report archive counts.
- Added `suggestAnimeSongSearch`, a local-model helper that proposes a real anime title plus an OP/ED song and artist as a search lead. It is enabled when anime openings are preferred or anime preference is selected; generic music discovery continues if the suggestion fails. The weekly search now includes anime OST ZIP queries and targeted queries combining the suggested anime, song, and artist.
- Weekly evidence searches use the suggested song/anime/artist subject when available, and the public importer is given ZIP/audio evidence context. The weekly flow now requires confirmation of `downloadedPath` before proceeding and surfaces multi-track archive counts when present. Existing anonymous-download, content screening, and explicit rights safeguards remain intact.
- Added regression checks for anime OP/ED search integration and ZIP extraction. Build/runtime validation is still pending; no successful download is claimed until the desktop build runs and files are observed in `public/downloaded-songs/`.

## 2026-12-30 — ZIP compiler fix and prioritized public download sources

- User's desktop build exposed Rust E0502 in `import_audio_zip`: `entry.name()` held an immutable borrow across `entry.by_ref()`'s mutable read. The archive entry filename is now copied into an owned `String` before reading the entry, preserving the same path-safety checks and extraction behavior.
- Weekly discovery now queries known public-download catalogs in a deliberate sequence before broader fallback searches: Free Music Archive, Pixabay Music, Musopen, Internet Archive audio, then Jamendo and anime-specific/broad searches. Results remain ordered so early catalog results appear first to Mana's selector.
- Checked SoundCloud's current official help: downloads are only available when the uploader enables them, require the listener to sign in, and are not available for every track. Since Mana's importer intentionally refuses credentials/cookies and login-gated sources, SoundCloud is excluded as a direct downloader source rather than creating a dead-end candidate. Official reference: https://help.soundcloud.com/hc/en-us/articles/115003448787-Downloading-tracks.
- Updated tests and music-source documentation. No local Windows build or runtime download test was run in this environment; user should rebuild and report the next compiler/runtime status.
- Follow-up compile review: updated the filename stem lookup to borrow the owned `String` (`Path::new(&entry_name)`) rather than move it, so the filename remains available for title generation after the mutable archive read.

## 2026-12-30 — Five preferred music catalogs and zero-result diagnostics

- User screenshot shows the previous Rust E0502 in the scrollback, but the subsequent Tauri dev rebuild completed successfully and launched `target\\debug\\mana.exe`. The active runtime blocker is now SearXNG returning zero usable music results.
- Found the preferred catalog queries relied on restrictive `site:` operators. Changed weekly discovery to query five named catalogs using natural-language catalog/song searches, in strict order: Free Music Archive, Pixabay Music, Internet Archive Audio, Bandcamp, and SoundClick. All five are checked before Musopen/Jamendo, anime OST/ZIP searches, or broad web fallback.
- Removed the previous aggregate-result early exit so a large result count from one catalog cannot prevent the remaining preferred catalogs from being checked.
- Added per-query result and usable-URL counts to the no-results status so the next failure identifies which catalogs SearXNG can actually see. Updated regression tests and this source-priority documentation.
- No claim of a successful download: build and live SearXNG behavior still need confirmation in the user's desktop app.

## 2026-12-30 — Preserve public downloads when evidence lookup fails

- The latest Songbook screenshot's exact error text maps to `pickMusicEvidencePage` in the Friday scheduled-cover flow, not the initial catalog search or native importer. The scheduled path selected a music page, then searched for rating and lyrics evidence before calling `public_music_import`; when either evidence search returned zero safe pages, the flow exited with no download. This was the wrong ordering for the user's goal of building a local download library.
- Reordered the Friday flow: validate/import the public audio or ZIP first, persist the saved discovery, then attempt rating/lyrics evidence. If evidence is missing or screening does not pass, the downloaded files remain in `public/downloaded-songs/` but the song is not cleared for singing. Explicit rights approval and content screening remain required before a cover.
- Updated the regression test to assert download persistence precedes evidence lookup while the singing gate remains intact. Updated `docs/FREE_PUBLIC_MUSIC.md`. Runtime download still requires confirmation from the rebuilt desktop app.

## 2026-12-30 — Fix selected-song subject reference

- The user's latest runtime screenshot showed `ReferenceError: subject is not defined`. The download-before-screening refactor had moved the `subject` uses above the original declaration, which was removed with the old block. Defined the subject immediately after selecting the candidate track, using the anime song/title/artist when available and otherwise the candidate title.
- This is a narrow runtime fix to the Friday download flow. Added a regression assertion that the subject declaration precedes its status/import use. Rebuild and runtime download confirmation remain outstanding.

## 2026-12-30 — Allow bounded inspection of large catalog pages

- Latest Songbook screenshot showed `The music source page is too large to inspect safely.` The native importer fetched up to the audio payload limit, then rejected any non-audio page larger than its small HTML inspection cap. Catalog pages with large scripts/embedded metadata therefore failed before their public download anchors could be examined.
- Increased the bounded HTML inspection prefix to 8 MB and parse only that prefix for download anchors rather than rejecting the whole page. Audio and ZIP signature handling remains ahead of this branch and the 64 MB audio/archive cap is unchanged. No scripts are executed and no login/payment flows are used.
- Added a regression assertion for bounded-prefix parsing. Runtime download still requires confirmation in the rebuilt desktop app.

## 2026-12-30 — Follow HTTPS redirects for public download links

- The latest Songbook status is the native fetcher's generic inaccessible-download error. Inspection found `curl.exe` did not follow redirects at all. Many public catalog download buttons redirect to CDN/object-storage URLs, so the importer was rejecting those before seeing the audio/ZIP payload.
- Updated the fetcher to follow at most five redirects, with both the initial protocol and redirect protocol restricted to HTTPS. This preserves anonymous access and existing size/time limits. Added a regression assertion for the redirect flags. Runtime confirmation remains outstanding.

## 2026-12-30 — Stop duplicate discovery errors masking download failures

- Latest screenshot shows `That cover source is already saved.` Inspection found the manual discovery flow compared normalized candidate URLs against unnormalized saved URLs, then attempted to save the chosen source even when every import attempt had failed. This allowed a previously saved URL to bypass duplicate filtering and throw at the final save step, hiding the actual importer failure.
- Normalize saved and candidate URLs consistently for duplicate filtering, search up to ten fresh candidates, and only create a new cover idea after a validated native download succeeds. If downloads fail, report the last importer error and do not attempt to save a duplicate idea. Added a regression test and updated this diary.

## 2026-12-30 — Visible public music search and download trace

- Added live Songbook status updates for SearXNG result counts, local-model source selection, fresh candidate count, each candidate download attempt and its failure reason, validated audio, and save completion.
- SongbookWorkspace now captures these status transitions into a timestamped, expandable progress history (up to 30 entries) and displays the current step with an accessible live region. This makes slow searches and individual candidate failures visible instead of showing only the final activity outcome.
- Added regression coverage for all progress milestones and the visible activity log. Runtime confirmation remains pending a desktop rebuild.

## 2026-12-30 — Duplicate discovery masked a completed download

- The visible activity trace showed the weekly web-cover path reaching `public_music_import`, then reporting `That cover source is already saved.` Inspection confirmed the duplicate exception came later, when `addCoverIdea` tried to create a second discovery for a URL already in the Songbook. The native importer runs before that exception, so the downloaded audio may already have been written to `public/downloaded-songs`; the final UI error was misleading and did not prove the download failed.
- Updated the handoff to reuse the existing discovery ID when the source URL is already saved, preserve the successful download, and continue the content-evidence workflow. Added a regression test. Runtime verification requires rebuilding the desktop app.

## 2026-12-30 — Hotfix URL normalization syntax

- The first duplicate-discovery fix introduced an invalid JavaScript regular-expression literal while trimming trailing URL slashes. Vite reported `Invalid regular expression flag` at `src/App.tsx` before the app could load.
- Replaced that expression with straightforward string-based URL normalization (remove fragment, then trim trailing slashes), avoiding regex escaping entirely. The duplicate-record reuse behavior is unchanged. Rebuild/HMR should now parse the file; runtime download verification remains pending.

## 2026-12-30 — Reset search trace per operation

- Screenshot confirms the native importer reported `Downloaded Breathe — Fullmetal Alchemist: Brotherhood (Luna Lotus) to public/downloaded-songs` at 7:46:28 PM. The later `No safe public evidence pages were found` is a content-clearance failure after download, not a failed download. The `0 queued recordings` badge is the singing queue count, not the downloaded-file count.
- Changed Songbook progress history to clear when a new cover operation starts, while retaining the finished operation's trace until the next task. Added a regression test and documented the distinction between downloaded archive files and queued/cleared singing tracks.

## 2026-12-30 — Scheduled download success is independent of screening

- User confirmed multiple FLAC files are present in `public/downloaded-songs`; the visible `0 queued recordings` badge is not a download count.
- Scheduled web-cover runs now retain and report a confirmed archive download as success if subsequent rating/lyrics evidence screening fails or is stopped. They do not schedule a retry that would re-download the same track. The track remains not cleared for singing until its content and rights review passes.
- The local Tuesday toggle is intentionally locked until a folder is selected and the user checks the permission confirmation. Added explicit helper text for both prerequisites.
- Added regression tests. Build/runtime test execution remains pending in the user's Windows environment.


## 2026-12-31 — Remove local-folder agreement and tighten music matching

- Removed the extra local-folder rights checkbox and its state gate. The Tuesday local schedule now requires only choosing a folder; existing folder paths migrate without the removed field.
- User screenshots showed that downloaded filenames advertised Fullmetal Alchemist songs while embedded file metadata identified unrelated Ghost in the Shell tracks by Kenji Kawai. The importer had accepted every audio entry from ZIP archives and prefixed the requested search title to each extracted filename. This could create misleading labels and unrelated instrumentals.
- Scheduled web discovery now asks Mana to avoid recent Songbook/download titles, rejects repeated suggestions, requires search-result text to match the selected song and its anime or artist, and filters instrumental/karaoke/backing-track/off-vocal/score/cover listings.
- Scheduled imports now reject ZIP/multi-track archives and require a single audio file, avoiding bulk extraction of unrelated or instrumental album tracks. The native importer retains opt-in archive support for callers that explicitly pass allowArchive: true; default is false.
- Updated regression tests for the folder flow, relevance filters and archive rejection. Desktop build and runtime verification remain pending.


## 2026-12-31 — Broad fallback for empty public music searches

- The latest desktop screenshot showed every strict catalog/anime query returning zero SearXNG results. The search service was not proven broken; the query strategy was too narrow and had no final broad retry.
- Added a final fallback pass with four ordinary-language public music queries covering free vocal MP3 downloads, anime openings, Creative Commons vocal songs and independent artists. If exact-song queries return no usable candidate, Mana now broadens discovery instead of immediately ending the task.
- The final failure message now distinguishes a genuinely empty set after broad fallback from an importer/download failure. No download is claimed unless the native importer confirms it.
- Added a regression assertion for the broad fallback. Desktop runtime verification remains pending.


## 2026-12-31 — Separate weekly music downloads and singing

- Reworked weekly cover scheduling to use four independent web-download days (Monday, Wednesday, Friday and Sunday) and three independent local singing days (Tuesday, Thursday and Saturday), all at noon in the configured journal timezone.
- Scheduled web sessions now run the discovery, public-download and content-screening workflow, then stop successfully after the download is confirmed. They no longer start the singing pipeline. Local sessions continue to choose an unused supported recording from the selected folder and sing it separately.
- Updated the Songbook schedule labels and descriptions to make the two workflows explicit. Weekly cover records can now hold multiple local singing sessions in one week, and per-day reservations prevent duplicate same-day runs without blocking later days.
- Added regression coverage for the seven independent weekly slots and updated the public music workflow documentation.
- YouTube: arbitrary ripping of copyrighted streams is not part of this change. The current workflow continues to accept publicly offered download links; a future YouTube integration should be limited to creator-authorized downloads or appropriately licensed material.
- Desktop build and test execution have not been run in this environment; validate the updated desktop app before relying on the schedule.


## 2026-12-31 — Fix empty weekly public music search

- Investigated the user's latest run log: all catalog and fallback searches returned zero results, so the downloader was never called. The app's normal SearXNG search explicitly requests the general category, but the dedicated music search omitted the category parameter and therefore depended on the instance's default category set. Updated music search to explicitly use categories=general.
- Replaced highly restrictive generated exact-song/artist queries and layered vocal/negative-term filters with broad public catalog queries (Free Music Archive, Pixabay, Internet Archive, Jamendo, optional anime openings) and two broad fallbacks. Mana now ranks returned candidate pages after search instead of inventing one exact song first and requiring every result to match it.
- Scheduled web download slots now always run the fresh download path, even if a cleared recording is queued; they do not accidentally switch to singing. Existing discovery URLs and previously used weekly sources are excluded to reduce repeats.
- Successful scheduled downloads are reported immediately and remain in public/downloaded-songs for the separate local singing days. Optional content evidence no longer blocks the separate download routine.
- Added regression assertions for general-category search, broad query flow, fresh download-only scheduled slots, and visible success reporting.
- Windows desktop build and test suite have not been run here. Rebuild and run one manual search first; the next diagnostic should now show non-zero results from the general index if its engines are available.

- Follow-up hardening: each scheduled search now tries up to five distinct candidate pages if an earlier result is listening-only or has no accessible audio; it reports the per-candidate reason. Previously downloaded source URLs are excluded without blocking ordinary saved inspirations, and the 20-item idea shelf rotates its oldest entry rather than turning a successful file save into an error.


## 2026-12-31 — Restore default music search and add YouTube audio extraction

- The latest user run still showed zero results after the previous change. Rechecked the exact SearXNG request path: the music query was still being forced into `categories=general`, while the user's known-working direct SearXNG request used the default engine/category selection. Removed that forced category from music searches; normal non-music web search retains its existing general-category behavior.
- Added a dedicated YouTube video-engine query to scheduled music discovery using the existing `search_web` command with `videos=true`. YouTube results now join the same candidate ranking and repeat-avoidance flow as other public music sources.
- Added `youtube_audio_import`: on first use it retrieves the official yt-dlp Windows executable from its official GitHub release URL into the app data tools directory, uses Mana's existing local FFmpeg executable to extract a single MP3 (playlists disabled), saves it under `public/downloaded-songs`, and imports it through the existing singing pipeline. Registered the command in Tauri and routed YouTube candidate URLs to it; other public music pages retain the existing importer.
- Added a regression test for default SearXNG music search, YouTube video-engine discovery, yt-dlp extraction and command registration. Updated the public music guide.
- Build and runtime validation are still pending; this environment does not have the user's Windows app/runtime or local FFmpeg installation. The next local test should show nonzero YouTube candidates if the configured SearXNG YouTube engine is enabled, then report a specific yt-dlp/FFmpeg extraction error if the helper cannot complete.

- Follow-up: the manual Explore music action now queries the same YouTube video engine and routes selected YouTube URLs through the extractor too. If the YouTube engine is unavailable, catalog searches continue instead of failing as a whole. The extractor's printed output path is parsed explicitly before the file is handed to the existing FFmpeg singing import.
