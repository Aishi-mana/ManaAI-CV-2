# Changelog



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

## 2026-12-17 — Add optional art to shared pages

- Completed shared pages can now request an optional generated illustration from the Town Projects phone menu.
- The player reviews the preview and attaches it explicitly; the shared image persists for all credited participants and appears when they show the page in person, while original lines and credits stay unchanged. Artwork can be downloaded or removed, and image bytes are excluded from resident prompts.
- Only completed pages with validated contributors qualify. Image storage remains bounded across personal and shared projects.
- No tests/build or live image generation/save-reopen acceptance was run.

## 2026-12-17 — Let younger residents choose a Town Square afternoon

- Residents aged 7–12 can choose a short, no-cost reading, sketching or thinking session at a familiar Town Square spot.
- Park choices and existing schedule, weather, commitment, route, and interruption rules remain in force; other destinations stay age-gated.
- An already-arrived Town Square session may finish during offline catch-up only after its full activity interval passes the existing schedule, commitment, weather and overlap checks. Travel in progress is not completed offline.
- No tests/build or live route/save-reopen acceptance was run.

## 2026-12-17 — Keep the active town checkpoint aligned on hide

- Hiding the app while Manaverse is active now flushes the pending continuity interval and records the current town timezone and needs checkpoint. Inactive town views keep the previous timestamp-only behavior.
- No tests/build or live timezone-change/reopen check were run.

## 2026-12-17 — Keep decoration schedule dates on the town calendar

- New December decoration schedules now default to the year shown by the active Manaverse calendar.
- Existing schedules and event timing are unchanged. No tests/build or New Year boundary check were run.

## 2026-12-17 — Show profile moments in the town timezone

- Dated recent shared moments in resident profiles now follow the active Manaverse timezone through both in-world phone surfaces.
- Saved timestamps and memory records are unchanged. No tests/build were run; live timezone-change acceptance remains open.

## 2026-12-17 — Match wallet history to the town clock

- Wallet transaction receipts and home-improvement use times now use the active Manaverse timezone passed by the phone views, rather than a hardcoded Singapore timezone.
- Stored timestamps and economy behavior are unchanged. No tests or build were run; live timezone-change acceptance remains open.

## 2026-12-17 — Add reviewed artwork to finished resident projects

- A finished project can now request one optional generated illustration from its project card in the in-world phone. The inline preview must be explicitly attached; the image is compressed and subject to per-image and total project-art storage limits.
- Existing project copy, credits, deterministic SVG and its export path remain available.
- Production build passed (624 modules). Existing offline/social and collaborative-creation tests passed 15/15 but do not exercise the new image flow; live generation and save/reopen acceptance remain open.

## 2026-12-17 — Name Town Hall in saved-away encounter summaries

A production build exposed that offline Town Hall encounters had no display label in the saved-away activity summary. Added the missing mapping; the production build and focused offline/social/recovery tests pass. Live away/return acceptance remains open.

## 2026-12-17 — Town Chronicle records recurring group patterns

- Completed group plans that cite two valid earlier sessions with the same residents and activity now receive a familiar-pattern label in Town Hall history. The original offer must match the source weekday and local time; unanimously accepted alternatives can move it while retaining the same cohort and activity.
- The label requires full attendance for all three sessions and retains the source gathering IDs; it does not claim enjoyment or future plans.
- No tests, build, live Chronicle or save/reopen check was run.

## 2026-12-16 — Show factual shared history in profiles

Resident profiles now summarize the types and counts of completed shared activities with Aishi using retained pair memories, and show up to three dated recent in-person shared moments with any resident friend, deduplicated across group memories. Private messages, invitations and schedule-only public co-presence are excluded. The summary adds no bond score or inferred feelings. Production build passed; live profile and save/reopen acceptance remains open.

## 2026-12-16 — Preserve accepted short hangout routes

An accepted Aishi hangout is now validated in the room save and can resume its travel route after a reload while its ten-minute plan remains valid. A shared-scene interruption still clears the plan without writing a completed memory. Production build passed; live reload/interruption acceptance remains open.

## 2026-12-16 — Keep every Manaverse overlay inside its scene

Map dialogs, phones, activity controls and Town Square decoration now render through a top-level overlay anchored to the visible scene rectangle. Clipping accounts for split-pane parents, scrolling containers and the window edge; chat and app chrome remain outside the overlay bounds. The away summary inherits its phone overlay frame. Production build passed. Full visual, keyboard, resize and native Tauri acceptance remains open.

## 2026-12-16 — Record public art-display changes

Town Hall now retains the dated action when Aishi adds a completed project page to its public display or takes it down. The Town Chronicle names the page and its validated creator credit without exposing private contribution text or implying an audience reaction. `npm run build` passed; live display and save/reopen acceptance remain open.
## 2026-12-16 — Resident-led imagined story strips

Creative-afternoon groups may now propose a digital story strip. Contributors offer their own fictional scenes, and the saved panels follow contribution order. Writing is optional; credit and the saved creation require a completed gathering and actual attendance. `npm run build` passed; live flow and save/reopen checks remain open.
## 2026-12-16 — Browse older Town Chronicle entries

- The Town Hall Chronicle now pages through all history it can assemble from currently retained validated records, eight entries at a time. The chronological order, saved evidence, and privacy filters stay unchanged. `npm run build` passed; live older-page display remains unverified.

## 2026-12-16 — Frame a saved shared page

- Added a market picture frame that Aishi can use at home to preserve one completed shared page as a physical keepsake. The original contributors keep credit for the digital page; the frame purchase is reserved, the finished print is saved and shown in the bag, and gift ownership changes only if a nearby resident accepts. `npm run build` passed; live craft, consent and save/reopen acceptance are pending.

## 2026-12-16 — Reading Pavilion becomes a resident routine

- After the pavilion project is saved as complete, residents with a supported reading pose may choose a quiet solo reading pause at its existing seat during a free afternoon. It uses the park route and existing schedule, weather, rest and interruption gates; no book title, contents, purchase or company is implied. Production build passed; no tests or live arrival/save-reopen acceptance were run.

## 2026-12-16 — Pressed-flower shared-page craft

- Added a saved, at-home card craft using a purchased small bouquet and floral paper from an actually completed shared page. Contributor credit remains attached to the digital page; Aishi is recorded as the physical maker. The recipe reserves both inputs against reuse, and the bag displays the card after hiding consumed supplies. Nearby recipients can accept or decline it as a keepsake gift. Production build passed after gift-flow wiring; live craft, consent and save/reopen acceptance remain open.

## 2026-12-16 — Restore Mira's daytime park break

- Mira may choose the familiar park's existing reading or sketching pose during an available, weather-safe free afternoon. The saved-plan validator now accepts it; the change does not permit solo market/beach trips or remove Luna from supervised family/group outings. Production build passed; live choice and save/reopen acceptance remain open.

## 2026-12-16 — Teen free-afternoon destinations

- Teens ages 13–17 may choose the existing schedule-checked solo destination outings; Tavi's supported quiet-window pose gives her a low-key option at those places. Under-13 solo restrictions and adult supervision for group destination outings stay in place. `npm run build` passed; no tests were run. Live outing and save/reopen acceptance remain open.

## 2026-12-16 — Manaverse scene-contained overlays

- Hardened scene menus, phone panels, the Activities launcher, the away summary and the Town Square editor by rendering them directly in the active map scroll viewport. The viewport now clips overlays at its own bounds, so they cannot dim or cover the chat pane when split layouts, scaling or overflowing map artwork change the geometry. This is a source fix; the desktop bridge could not open the app for a live visual check, so resized-layout and native Tauri acceptance remain open.

## 2026-12-15 — Offline Manaverse gathering recovery

- Accepted Community Garden workdays now recover with three recorded, distinct-bed tasks when full saved-plan checks pass. Plain accepted beach and market outings recover as time together without invented transactions; agreed beach-care gatherings recover as completed town records that drive the existing three-scrap cleanup state without crediting Aishi’s personal journal. Broader offline coverage and live acceptance remain open.

## 2026-12-15 — Manaverse gap close-out verification

- Fresh local Vite route check reached Community Garden from Park and returned to Mana’s Companion Room. The Lantern Market stalls menu stayed within the 510×544 px Manaverse scene pane at 1280×720 (dialog 471×520 px); chat remained outside and undimmed. No purchase or garden action was started.
- Re-ran the static full-roster route/art audit: 25 residents, 177 routine plans and 50 areas; zero unreachable routine positions, missing character action sprites or blocked map connections. `npm run build` passed.
- Reloaded the local preview after prior React update-depth console reports. Those entries were dated 2026-12-14 and did not recur; no code fix is claimed.
- A fresh Vite preview confirmed Park → Community Garden arrival and return to Mana’s Companion Room; this closes one browser route sample only.
- Browser-reviewed Mallow Outfit 2 against the installed walk; fixed the review page’s approved-frame strip redraw. Candidate remains unapproved and uninstalled.
- Corrected the installed-walk URLs in the Soren and Mallow review pages to use the public root; reloaded both previews and confirmed their image comparisons rendered without Vite path warnings.
- Native Tauri, full live map/menu and keyboard acceptance, offline recovery/save/reopen, unapproved wardrobe art and broader town-life scope remain open.

## 2026-12-14 — Manaverse gap close-out follow-up

- Preserve arrived solo destination afternoons during saved-time recovery, with schedule, accepted-commitment, weather and offline-timeline checks. Plans without saved physical-arrival evidence stay unfinished. `npm run build` passed; live recovery and save/reopen acceptance remain open.
- Expanded adult residents’ optional free-afternoon trips to Town Square, the Community Garden and Town Hall, retaining existing beach/market trips, supported poses, public routes, schedule checks and child safeguards. These are zero-cost breaks or familiar practice only. Production build passed; live route, interruption and save/reopen acceptance remain open.
- Added an optional shuffled matching game for completed shared pages with distinct, saved contributor lines; the saved page and its credits remain unchanged. Production build passed.
- Expanded the All three layout menu sample to include Street Activities, the Town Hall notice board and Coffee Shop specials; each remained inside the scene pane with chat outside.
- Recorded the Town Hall Art display empty state and unavailable café serving without inventing add/remove or order acceptance.
- Kept Park → Community Garden arrival unconfirmed after the preview failed to show arrival within 30 seconds, despite a valid static route.
- Kept unapproved wardrobe art and native/live save-recovery checks open.

## 2026-12-14 — Coast Lane wardrobe review candidate

- Added a review-only Mallow Outfit 2 full-sheet candidate with a true transparent background, 12 standard poses and eight walking frames.
- Added a local review page that presents the full sheet and provides the eight-frame walk animation.
- Kept the candidate out of the shop and asset manifest; the 48-set gap is unchanged pending user review and further complete sets.

## 2026-12-14 — Full map destination and menu preview sweep

Selected all 43 phone-map destinations and checked 13 view-only scene dialogs in an isolated production preview. Phone Map and dialogs stayed inside the active scene viewport; chat remained separate; Tab/Shift+Tab confinement and Escape close passed. No purchases, plans, messages or garden actions were started. Native Tauri, physical door routes and save/reopen checks remain open. Evidence is stored under `work/town-events/menu-containment-closeout-20261214/`.

## 2026-12-14 — Verify Park Dive-in activity launcher

In an isolated 1280×900 Room + Chat preview, Dive-in travel reached Park through Street. The Activities and invitations dialog stayed inside the Park scene pane with chat outside; Tab/Shift+Tab stayed on its only available control and Escape restored focus to the launcher. No invitation or activity was started. Native Tauri and restart/save/reopen acceptance remain open. Evidence: `work/town-events/menu-containment-closeout-20261214/activity-launcher-followup.json`.

## 2026-12-14 — Sample menus in All three layout

At 1280×720 in an isolated Vite preview, sampled Living Space and Park Activities, Beach activities, Thread & Tide Outfitters, the Coast Lane board and Aishi’s Phone Map. Every tested overlay stayed inside the middle Manaverse pane with chat outside. Escape closed tested dialogs; no purchase, plan join or activity was started. This supplements the Room + Chat sweep but does not replace remaining map/menu or native Tauri acceptance. Evidence: `work/town-events/menu-containment-closeout-20261214/full-map-menu-all-three-followup.json`.

## 2026-12-14 — Resident home routing

Coffee twins’ scheduled bedroom-desk breaks now route to their own bedrooms, and Ellis and Tavi’s homes are recognized as walkable resident interiors. A full-roster static route/asset audit covers 25 residents, 177 routine plans and 50 areas with zero unreachable positions, missing character action sprites or blocked map connections. Production build passed; live travel and save/reopen acceptance remain open.

## 2026-12-14 — Verify full-app Beach and Market menu containment

In an isolated full-app browser session, Shellglass Beach activities and Lantern Market stalls stayed within the Manaverse pane while the chat draft field remained reachable. Open dialogs remained contained when switching to All three and back. The draft was cleared without sending; no purchase or town action was started. Native Tauri, other scene/menu families, full keyboard/focus and restart/recovery acceptance remain open.

## 2026-12-14 — Keep schedule-only co-presence out of relationship scoring

Offline public co-presence remains a cautious location/time fact, but no longer increases friendship familiarity, supplies remembered shared activities, or biases later pair selection. Character prompts now label it separately and explicitly forbid inferring that residents noticed, met or interacted. `npm run build` passed; broader relationship and live-save acceptance remain open.

## 2026-12-14 — Surface offline public co-presence in Town Chronicle

Town Hall’s Chronicle now includes validated offline encounters where residents’ saved schedules independently placed them together in a public space. It lists the actual participants and place and explicitly records that no conversation or specific activity was inferred. It excludes incomplete pair-memory groups and private-home locations. `npm run build` passed; live Chronicle rendering and save/reopen acceptance remain open.

## 2026-12-14 — Preserve agreed beach care during offline recovery

An already accepted, not-yet-started Shellglass Beach clean-up can finish while the town is away when the full saved slot passes its schedule, commitment, conflict, adult-supervision and clear-weather checks. The same-day duplicate gate, recap, actual-attendee memories and Town Chronicle stay grounded in the three visible path scraps. `npm run build` passed; live away/return and save/reopen acceptance remains open.

## 2026-12-14 — Record completed town projects in the Chronicle

The Town Hall Chronicle now includes validated completed Little Reading Pavilion and Park Wayfinding Sign projects. Entries list actual contributors from saved live/offline work sessions and the public completion date; private reasons and unfinished work remain excluded. Production build passed; live project rendering and save/reopen acceptance remain open.

## 2026-12-14 — Record public beach care in the Town Chronicle

Completed Shellglass Beach clean-ups now appear in the Town Hall Chronicle when the saved group record contains at least three actual attendees. Private plans and invitation reasons are excluded.

## 2026-12-14 — Add a resident-led beach cleanup

Eligible resident groups can travel to Shellglass Beach and clear the three visible paper scraps after a supervised, schedule-checked work session. It has no swimming, collecting, purchase, offline credit or recurring-tradition side effects. Build passed; live acceptance remains open.

## 2026-12-14 — Add a public Town Hall chronicle

The in-scene Town Hall notice board now includes a Town Chronicle for recent completed shared celebrations. Entries come only from validated completed event records and list saved preparations, venue and recorded attendees; pending and missed events are excluded.

## 2026-12-14 — Continue saved group pages while away

Offline recovery can now complete an eligible Reading Pavilion gathering and finish an already-agreed shared reading/sketch page using the existing contributions. Full saved-window, schedule, commitment, overlap and outdoor weather checks still apply; no offline dialogue or new page lines are generated. Production build passed; live away/return acceptance remains open.

## 2026-12-14 — Add shared reading-reflection pages

Quiet resident-led reading groups can now optionally make a small digital reflection page with the book or bookmark design. Each credited participant supplies their own original line and attends the completed group session; book titles, contents and quotations are excluded. `npm run build` passed; no tests or live acceptance were run.

## 2026-12-14 — Add Coast Lane lounge reading circles

Coast Lane residents can now propose quiet reading circles in the public apartment lounge, with up to two invited friends. Plans keep the indoor route, reading pose, schedule and consent checks, adult accompaniment and child guardian rules, and venue-accurate offline records. `npm run build` passed; live invitation, route, interruption and save/reopen acceptance remain open.

## 2026-12-14 — Resident-led park-path walk

Added a one-time daytime group walk along the known pond-to-east-path route, using the shared walk animation and a clear-weather schedule window. Saved completion records only the walk; no dialogue, purchases or collected items are inferred. Production build passed; live proposal, movement and recovery still need acceptance.

# Mana changelog

## 2026-12-14 — Keep map overlays from capturing map gestures

The “while away” report and open character chat bubble now ignore map-drag and wheel-pan input. A code-level menu pass confirmed Market and Beach dialogs use the bounded scene overlay, and phone/editor overlays target the visible Manaverse pane. Production build passed; a 1280×720 Room + Chat preview confirmed report scrolling leaves the map still and Mana’s chat composer stays in the map pane. Full map/layout, keyboard/focus, restart and native Tauri acceptance remain open.

## 2026-12-14 — Verify Companion Room phone Map bounds

Local 1280×720 All three preview confirmed Mana’s phone Map screen stays inside the Companion Room scene viewport, with chat outside. Closed it without choosing a destination; the broader map/menu and native Tauri sweeps remain open.

## 2026-12-14 — Check Lyra’s Library phone containment

Local 1280×720 All three preview confirmed the phone shell stays inside Lyra’s Library scene pane with chat outside. No phone app or town action was opened. The full map/menu and native Tauri sweeps remain open.

## 2026-12-14 — Verify Street menu containment

Local 1280×720 Room + Chat preview confirmed Street Activities and Aishi’s phone stay within the active map pane; focus returns to the Activities launcher on close. No town action, purchase or invitation was started. The full map/layout and native Tauri sweep remains open.

## 2026-12-14 — Check Street overlays in All three layout

At 1280×720, Street Activities and Aishi’s phone stayed within the narrow Manaverse pane between the avatar and chat panes. Closing each restored focus to its in-map launcher. No town action, purchase or invitation was started; remaining scene families and native Tauri remain open.

## 2026-12-14 — Add shared-page notebook crafting

Aishi can bind a purchased pocket notebook with a purchased reusable ribbon at home, using a completed saved shared page as inspiration. Materials are reserved, digital contributors retain their page credits, and the saved physical craft can be gifted only after the recipient accepts. Production build passed; live craft, gift and save/reopen acceptance remain open.

## 2026-12-14 — Add Edda-hosted Town Square sketch groups

Edda may propose a small creative sketch gathering in the public paved square, with up to two friends. The existing schedule, travel, attendance, adult/guardian and outdoor-weather rules apply. Live and offline records name Town Square and do not imply finished art. Production build passed; live invitation, route/arrival, weather and save/reopen acceptance remain open.

## 2026-12-14 — Unify home-detail dialogs with scene menus

Activity keepsakes and paid home improvements now use the shared scene-bounded dialog, keeping their overlays and keyboard focus behavior consistent with other in-world menus. Compact sizing retains a small detail view. Production build passed; saved detail visuals still need direct preview.

## 2026-12-14 — Add pavilion sketch afternoons for resident groups

Once the Reading Pavilion is finished, eligible residents may use it for creative sketch afternoons as well as group reading. The saved activity reflects the actual reading or sketching plan. Production build passed; live invitation, travel and save/reopen acceptance remain open.

## 2026-12-14 — Allow optional shared sketch pages on beach and market outings

Resident-led beach and market group plans now offer sketch practice alongside reading/browsing. Hosts can propose a shared digital page with the venue-matched shore or market motif. Attendance and credit are separate choices; a saved page requires a completed outing and at least two actual attending contributors. Production build passed. Live acceptance remains open.

## 2026-12-14 — Keep the Coffee Shop specials menu inside its map

The old Garden café specials panel above the map is now opened by a counter hotspot as a scene-contained dialog. A local 1280×720 preview confirmed the scene remains visible and chat stays outside the menu; no order was placed. Production build passed. The remaining scene/menu and native Tauri acceptance sweep stays open.

## 2026-12-14 — Record supported adult quiet routines at scheduled public places

Offline routine continuity now includes adult residents who were already scheduled at the Community Garden, beach, market, café, Lyra’s Library, Town Square, Coast Lane lobby or Workshop. It uses each character’s authored pose support and requires the same destination and a free, need-appropriate, weather-safe full interval. Children remain on existing home/park routine records. No social exchange, purchase, skill gain, group activity or finished creation is claimed. Production build passed; no tests or live acceptance were run.

## 2026-12-14 — Extend offline resident encounters to public places

Schedule-grounded co-presence now includes the park, Community Garden, beach, market, café, Lyra’s Library, Town Square, Coast Lane lobby and Workshop. Residents must remain free, nearby and co-located for the complete window; outdoor weather, pair boundaries, commitments and child-supervision rules remain in force. The away report and memories identify the actual place and record presence only. Park encounters keep priority; no dialogue, activity or intentional meetup is inferred. Production build passed; no automated tests or live save/reopen acceptance were run.

## 2026-12-14 — Keep phone menus available in every visited map

The phone overlay now refreshes its scene bounds when the viewed area changes and uses the active room/map body when a destination has no dedicated viewport element. The fallback stays within Manaverse and never covers the chat pane. The production build passed. Local 1280×720 previews confirmed the phone on Town Hall, Shellglass Beach, Lantern Market and Manaverse Park; Park also passed in the three-panel layout with chat outside. The Thread & Tide Outfitters menu stayed inside Lantern Market; no purchase or town action was made. Remaining maps, keyboard/focus cases, native Tauri and restart behavior stay open.

## 2026-12-14 — Keep the away recap inside the map

Moved the expandable “While you were away” recap into the active scene viewport as a compact overlay card. It no longer shifts or reduces the map; expanded details scroll inside the card, and changing scenes collapses it to reveal landmarks. The existing report and acknowledgement behavior remain unchanged. A 1280×720 Room + Chat preview confirmed the card on Living Space, Street, Shellglass Beach and Lantern Market, plus the in-map beach activities, market stalls and outfit shop dialogs. No beach action or purchase was started. Keyboard/focus, remaining map cases and native Tauri acceptance remain open.

## 2026-12-14 — Include younger residents in keepsake gifting

Extended resident-to-resident keepsake offers to minors. A giver and recipient decide separately, and the saved purchase transfers only after acceptance. Residents under 13 need their trusted adult nearby in the same area; the guardian check is repeated before the transfer. Teens 13–17 participate independently. Only an unused purchase still owned by the giver qualifies. Production build passed; live offer, decline, supervision and save/reopen acceptance remain open.

## 2026-12-14 — Keep Dive-in actions inside the map

Replaced the permanent activity/invitation tray below the Manaverse scene with a small in-map Activities launcher and a dialog clipped to the visible scene pane. Hangout, favor, group-join and current-activity controls remain available; the map no longer reserves space for the old tray. Production build passed. Local 1280×720 and 900×700 previews confirmed containment, chat outside the overlay, Tab/Shift+Tab containment, and Escape close with focus returning to the launcher. Native Tauri, other maps, broader keyboard/restart and action acceptance remain open.

## 2026-12-14 — Check coast travel, swimming and shop containment

In the local Vite preview, followed Street → Park → Shellglass Beach → Swimming Cove → Beach → Lantern Market. The beach activity panel, market stalls and Thread & Tide Outfitters stayed within the visible map pane, with chat outside; all shop panels remained internally scrollable. Aishi entered the water, returned to dry sand, and restored his everyday look after leaving the coast. No purchase or beach activity was started. This is browser-preview evidence only; native Tauri, other map/menu combinations, and restart acceptance remain open.

## 2026-12-14 — Keep resident conversation controls inside home maps

Moved the resident-room Talk control from above the scene viewport to a small in-map speech button beside the resident. It keeps the existing availability and chat behavior without shifting the map. Production build passed; a local Luna’s Home preview confirmed its placement within the map. Activation and native Tauri acceptance remain open.

## 2026-12-14 — Put Community Garden care controls in the scene

Removed the persistent bed/status/action panel outside the garden map. Selecting an in-world bed opens its status and available care actions in the shared scene dialog; choosing an action closes the menu, and leaving the garden clears any open dialog. The production build passed; a local 1280×720 preview confirmed the dialog stayed inside the visible garden pane and initially focused Close. Care activation, close-focus, resize and native Tauri acceptance remain open.

## 2026-12-14 — Extend Manaverse scene-menu live review

In a local Vite three-panel preview, followed the in-world route from Mana’s Living Space through Street and Park to Shellglass Beach and Lantern Market. The Living Space phone, Beach activities, market stall menu and Thread & Tide Outfitters remained inside the visible scene pane with chat outside the overlay; closing the stall menu returned focus to its opener. The Neri cottage exterior retained its in-world entry control and showed no menu below the map. No purchase was made. This closes only these representative browser checks; native Tauri and the remaining map, keyboard/focus and restart sweep remain open.

## 2026-12-14 — Restore focus for scene-contained menus

Shared scene dialogs focus a usable control when their map pane is ready, restore focus to the opening control on close, and keep focus stable when resizing the pane. Production build passed. Local Vite preview confirmed the Town Hall board remains inside the scene with the chat undimmed and focus returns correctly across open, resize and close. Full map/menu and native Tauri acceptance remain pending.

## 2026-12-14 — Restore focus after the Town Square editor discard prompt

The decoration editor and its unsaved-changes prompt now expose modal semantics. Keeping the layout restores focus to the action that opened the prompt; Escape does the same. Production build passed; whole-map keyboard/focus acceptance remains open.

## 2026-12-14 — Align offline social grounding with the saved-plan rules

Updated activity and town-wallet prompt contexts to describe the existing allow-list for saved gatherings that pass venue, time, schedule, supervision, commitment and overlap checks. It still forbids invented plans, attendance, dialogue, purchases, private visits and finished creations. Production build passed.

## 2026-12-14 — Broaden resident personal project choices

Every resident now has at least two character-themed project directions. New options reuse existing reading or sketching evidence, preserve saved schedules, and count only completed matching activities. Production build passed; broader planning, relationships and live acceptance remain open.

## 2026-12-14 — Preserve indoor venue facts in offline memories

Offline completions of eligible group gatherings now create venue-accurate shared memories for the Workshop, Lyra’s Library, Coast Lane lounge and Reading Pavilion. The outcome stays limited to the recorded reading/sketch-planning session. It does not claim a book, artwork, craft, lesson, private-apartment visit or conversation. Production build passed; live save/reopen acceptance remains open.

## 2026-12-14 — Resident-led sketch planning at the Workshop

Tessa or Orion can host a small creative afternoon at the public Second Street Workshop, using schedule-checked invitations, adult accompaniment and existing guardian rules. The indoor gathering has its own route and layout, does not use outdoor weather cancellation, and records shared sketch-planning time without claiming a physical craft, lesson or finished object. Production build passed; live invitation, arrival and save/reopen acceptance remain open.

## 2026-12-14 — Share a saved creation with a small group

A resident can now choose one to three nearby friends who already have a real connection with them and show the group one actual saved digital page. Each selected viewer gets a separate in-character response opportunity; if anyone leaves, becomes busy or the scene is interrupted before the exchange completes, no sharing memory is recorded. Completed records stay pair-specific, and only a viewer who responds gets later recollection context. The page is neither transferred nor made public. Production build passed; live scene and save/reopen acceptance remain open.

## 2026-12-14 — Craft and share a bookmark from a saved shared page

At home while standing still, Aishi can use one purchased pressed-leaf bookmark and one purchased sheet of floral paper to craft one physical bookmark inspired by a completed shared digital page. The page’s saved contributor credits remain intact; the physical craft is recorded as Aishi’s work. Materials are reserved once, the craft persists, a nearby resident chooses whether to accept it, and a decline keeps it with Aishi with a 24-hour cooldown for that recipient. The owner’s bag, recipient’s keepsakes, and market history reflect the craft/transfer. Production build passed; live crafting, consent, and save/reopen acceptance remain open. Bespoke generated art and playable outcomes remain open.

## 2026-12-14 — Transfer accepted market keepsakes

Aishi can offer a nearby resident a keepsake already purchased from the market: seeds, a bouquet, notebook, bookmark, ribbon, wrapping paper, postcard or ceramic shell. The recipient chooses freely; acceptance transfers that exact purchase once into their saved bag, while a decline leaves it with Aishi and pauses another offer of that item to that resident for 24 hours. Gift history and pair-specific shared memory record the outcome. Food, drinks and pantry groceries remain on their existing needs/supervision flow. `npm run build` passed; live in-app offer/reopen acceptance remains open. A later slice adds craft-from-shared-page for one handmade bookmark per page.

## 2026-12-14 — Add Coast Lane lounge sketch gatherings

Apartment residents can host a schedule-checked creative afternoon in the shared Coast Lane lobby lounge. Plans are limited to the public lounge and three participants, never enter private apartments, and require an accompanying adult for minors. Offline completion follows the saved full time slot, commitment and overlap rules and records only the gathering. The production build passed; live travel and arrival acceptance remain open. Mana’s phone was also checked inside the Living Space in the local Vite preview. A Tauri dev launch failed before opening a window with Windows error 183, so native acceptance remains open.

## 2026-12-14 — Extend scene-contained menu preview

The local Vite browser preview now also covers Aishi’s phone on the Street, the outfit shop and Coast Lane apartment house board. Both the outfit shop and house board scrolled within their map-bounded panels while the map stayed visible and chat remained undimmed. Travel from the market to the Coast Lane apartment exterior, into the lobby, and back through the market and Second Street to Manaverse Street completed in the preview. No purchase was made. This remains browser-preview evidence only; native Tauri, other dialogs/maps, focus/keyboard and save/recovery acceptance remain open.

## 2026-12-14 — Opt-in Town Hall art display

The Town Hall notice board now has an Art display tab for completed, saved digital creations. Aishi can choose up to eight pages to display or take them down; the original page and contributor credits remain intact. Only pages with validated completion evidence can be selected, and the display does not add memories or knowledge to residents. The production build passed. A local Vite preview confirmed the empty state stays within the scene pane; the preview save had no completed pages, so adding/removing a page and its persistence still need live acceptance. The board itself does not generate artwork or craft items; a separate, narrow shared-page bookmark recipe is tracked above.

## 2026-12-14 — Bound every Manaverse overlay to its visible scene

Phone panels, interaction dialogs, keepsake details, home-improvement details and the Town Square editor now use the measured visible scene rectangle, intersected with clipping ancestors. Their body-level fixed overlays no longer inherit a zoomed map's scrollable content size or cover the chat column. TypeScript and production build passed. A local Vite browser preview confirmed the Town Hall notice board, Lantern Market shop, Shellglass Beach activity dialog, Street phone/Map panel, Thread & Tide outfit shop and Coast Lane apartment board stay inside the scene while chat stays undimmed. The beach dialog stayed contained in a 900×700 layout and at 125% map zoom; the outfit shop and apartment board also scrolled within their bounded dialogs while the map remained visible. This was not a native Tauri run or a full sweep: other maps/menus, keyboard/focus, interrupted interactions and restart behavior remain open.

## 2026-12-14 — Expand town sketch page designs

Saved digital sketch pages now offer six trusted app-drawn cel-shaded motifs: pond, flowers, trees, shore, lanterns and market. Shore, lantern and market motifs are available to solo and shared pages, use the existing validated design field, and add matching local recollections. Existing saved page IDs, credited lines, SVG export and completion evidence remain unchanged. Static review only; no tests or build were run. These are vector templates, not bespoke generated artwork.

## 2026-12-14 — Prepare Soren Outfit 2 for review

Redrew the complete 20-pose Outfit 2 sheet from Soren’s approved idle reference and the staged design, restoring his lifeguard rescue-float work action and retaining a subtle alternating eight-frame walk. The candidate and side-by-side animated walk preview are review-only and not installed. The other Coast Lane wardrobe sets remain unfinished; no build or tests were run.

## 2026-12-14 — Anchor dialogs to every scrollable scene

Room-interior and Manaverse Park viewports now establish the positioning frame for scene-local phone/dialog overlays, matching street maps. This prevents absolute dialog layers from anchoring to an outer app container on those two viewport types. Static CSS review only; no tests or build were run. The broader live menu/map/scroll/resize acceptance remains open.

## 2026-12-14 — Keep Manaverse interaction menus inside the map

The resident invitation menu and Town Hall notice board now use the same active-scene dialog as the phone, beach and market interactions. Their overlays no longer use app-window placement or add height to the town scene; Town Hall decoration editing remains a separate nested scene editor. Static review and `git diff --check` passed. No tests, build or new asset generation were run. Live verification now covers Aishi’s phone/Map panel on Manaverse Street and the Town Hall notice board opened from the map; chat remained visible in both views. Other menus, destinations, scrolling and resizing remain open.

The dialog helper now reselects the visible map viewport when the active scene changes or its container resizes, so an already-open invitation can follow the current scene. Static code review only; no build or tests were run. Live acceptance remains open.

## 2026-12-14 — Manaverse map menu containment review

The scene lookup for map dialogs and both phones now selects the active visible viewport when the control is mounted outside the scrollable map, follows direct viewport replacements inside a room, and never falls back to the full Companion Room/chat pane when no scene is available. Room interiors and the park also establish a local positioning frame for their overlays. A live screenshot confirmed Aishi’s phone stays inside Manaverse Street in the three-panel layout while chat remains undimmed. This is one combination only; the broader menu/map/scroll/resize sweep and unrelated Manaverse acceptance checks remain open. No build or tests were run. See [Current status](CURRENT_STATUS.md), [Roadmap](ROADMAP.md) and [Manaverse town scope](MANAVERSE_TOWN.md).

## 2026-12-14 — Schedule-aware Community Garden group visits

Residents can now propose a small Community Garden visit through the existing independent invitation, schedule, route and attendance flow. The visit records observed company only; it neither changes beds nor claims tending or harvest. Matching return-summary and group-circle labels preserve the real venue. Production build passed; live arrival/interruption acceptance remains open. See [Current status](CURRENT_STATUS.md), [Roadmap](ROADMAP.md) and [Manaverse town scope](MANAVERSE_TOWN.md).

## 2026-12-14 — Manaverse offline continuity close-out recorded

The offline activity timeline and overlap guard now cover confirmed routine, need, economy, project, garden, gathering, encounter and town-event activity; interrupted paid café portions remain truthful and refundable once, and timezone changes start a fresh catch-up baseline. Six focused café/recovery suites (30 tests) and the production build passed. A desktop close/reopen confirmed saved chat, mood/needs and the away summary. Live café interruption/refund, timezone-change and backup-restore acceptance remain unverified. See [Current status](CURRENT_STATUS.md#manaverse-current-close-out--2026-12-16) and [Roadmap](ROADMAP.md).

## 2026-11-12 — Cover milestone closed

Source-guided Rock, Jazz, Pop and Country backings are installed with selectable leads, independent bass following, whole-song previews, preview mixing and the saved-cover handoff to Edit Tracks. The user closed the current cover milestone. Current scope, evidence and deferred work are recorded in [Current status](CURRENT_STATUS.md) and [Roadmap](ROADMAP.md).

## 2026-11-08 — tested source-note electric guitar integrated

Replaced failed Create Cover Rock regeneration with clearly labeled Electric guitar · source notes; shared route in Edit Tracks New accompaniment and guitar-part Clean/Distorted conversion in Builder/Edit Tracks. Installed guitar-specific Tsumugi runtime/checkpoint validation, electric samples/NAM, source-derived dynamics and gentle dip treatment. Retains other backing instruments/stereo, preview/explicitsave, existing songs and selected voices.60sCreate/Editsectionlimit; Builder existing chunking retained. Full genre rearrangement and precise bends/slides remain open. User melody gates passed on Country Roads and Reach Out to the Truth; remaining Country level dips accepted for now.

Frontend/native build,394JS tests(2optional skips),11Python checks,actualtwo-song productioncalls and packaged EditTracks/Builder smoke checks passed. See current status and work/guitar-integration-*.log.

## User test update — 2026-11-07

Genre changing failed the user’s three-song test: very poor quality and added windy noises. Earlier pipeline success is not musical acceptance. Hands-free is closed and removed from the pending list at the user’s request. This update changes documentation only; no code, saved audio, models or settings were altered. See [current status](CURRENT_STATUS.md).

<!-- current-status-2026-11-06 -->
## Current status — 2026-11-06

2026-11-06 reconciliation: approved independent Mana/Mousey voice choices; clarified speech-guide versus final identity; hands-free pause/silence guards and reduced prompt echo hints; library capacity 1,000 and manual discovery; corrected Builder Save gate/Stop status; added optional instrumental-only genre remix; installed Create Cover Play/seek/Stop plus explicit exact-preview Save. These are implemented changes, not proof of universal vocal quality. See [CURRENT_STATUS.md](CURRENT_STATUS.md) for remaining defects and verification provenance.

## Local picture generation — 2026-10-19

User chose installed stable-diffusion.cpp and requested standalone NetaYume, checkpoints at C:/Users/Admin/AppData/Local/Comfy-Desktop/ComfyUI-Shared/models/checkpoints. Added More → Create picture: checkpoint picker, prompt/negative, size/steps/guidance/seed, GPU/CPU option, manual Generate/Stop, preview and Save to existing image library. Native scans safetensor headers (no weights loaded during discovery), supports SD1/SDXL via C:/AI/stable-diffusion.cpp/build/bin/Release/sd-cli.exe and all-in-one Lumina2/Gemma NetaYume via installed Comfy Python tensor/conditioning libraries. Neta runs headlessly in one owned Python job; no ComfyUI window/server/custom nodes or downloads. Unsupported architectures (Flux/HiDream etc) disabled. Uses existing Comfy .venv Python; other image-generator repository/installed environments are unmodified. Each job exits/releases models; cancellation/close/app exit terminate only Mana-owned process tree, scoped job IDs protect replacement jobs. Models are never copied. Originals/JPEG previews, request and generation metadata saved in exports/images/image-*; explicit library Save stores a prepared JPEG in existing images backup key. No automatic avatar/self-recognition labels. UI suppresses idle/journal model work while open. Tests: both SD and Neta completed one128x128/one-step CPU connection check, not quality approval; Neta import preflight also passed. Native request/header tests passed. Live normal-resolution generation/save/Stop acceptance pending.

## Random morning/night outfit pools — 2026-10-19

User passed seasonal setup and requested random looks from user-set pools each morning/night. Added Wardrobe → Daily looks, opt-in enable, separate snapshot pools (max20 distinct combinations each), current-look/saved-look additions, removal and editable08:00/20:00 defaults in journal timezone. Scheduler checks once/minute and on resume/startup when visible/assets ready/persistence healthy, paused in wardrobe/background picker. Chooses latest due period only, remembers date:slot/choice/time in existing avatar config; no repeated reroll on reopen or missed-period replay, clock rollback guarded. Pools skip unavailable/locked items; empty pool retains current look. Prefer a different current combination when possible; one eligible look is allowed. No model/image generation, seasonal auto-switching or work while app closed. Background/view/seasonal settings and pool snapshots preserved. Pool additions do not change appearance until scheduler enabled and wardrobe closed. Tests255 passed,2 optional skipped. Live schedule acceptance pending.

## Seasonal look setup without new artwork — 2026-10-19

User requested seasonal outfits but has no new outfit assets. Confirmed only default outfit is currently installed. Added Wardrobe → Seasons: assign current look or a named saved look to spring/summer/autumn/winter, manually Apply, and clear assignments. Assignment is a snapshot of skin/outfit/hair/accessories; it does not change current clothes. Northern/southern calendar selector and current-season badge use journal timezone and explicit month labels (not assumed weather). No automatic selection or outfit switching. Existing defaults can be placeholders until actual new artwork is installed. Missing/locked selections apply safe defaults while preserving the assigned snapshot for later. View/background stay unchanged. Seasons/calendar persist in existing avatar config/backups and survive wardrobe resolution. No image/model generation or new asset files. Validation:252 tests passed,2 optional skipped. Live seasonal-setup acceptance pending; additional seasonal clothing artwork remains future work.

## Avatar backgrounds — 2026-10-19

Added Backgrounds control beside avatar view/Wardrobe buttons. Picker offers Original, Cozy room, Garden, Sunset and Starlight as fixed code-native SVG scenes, plus an optional local PNG/JPEG/WebP picture. Background fills only avatar area, separate from character zoom/blink/idle; chat/name text stays unchanged. Selection/custom image persist in existing avatar config and normal backups, survive wardrobe resolution/view changes; saved looks retain current background. Imports use temporary object URLs, bound input10MB/25MP, resize to1600px max dimension, encode JPEG <=450K chars, revoke URL; originals untouched, no external paths/network. Invalid or missing custom data falls back to Original. Remove saved picture supported. Background picker suppresses idle initiative while open. Game toolkit/star-placement acceptance recorded previously; no new game work. No AI generation used. Tests:249 passed,2 optional skipped; live background visual/reopen acceptance pending.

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

## 2026-10-19 — Multi-file game projects

Added local JS/JSON project files, file tabs, project example and complete-project drafts/revisions. Existing saves, reports, backups and exports preserve full projects. Single-file compatibility retained. Live acceptance pending.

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

## Connected Soft little hum selected and installed — 2026-10-18

User prefers the previous connected candidate over the subsequent warmer EQ version. Installed exports/singing/humming-connected-audition/soft-hum-connected.wav as musical-moments/soft-hum.wav; hashes verified equal, manifest duration5.0039s and listening approval updated. Old soft hum retained as soft-hum-before-connected.wav. Existing soft-hum playback route now uses selected candidate in previews/requests/initiative. Sunny little hum unchanged. User described connected candidate as better with slight robotic quality; do not claim complete naturalness. No extra inference or build needed for external audio replacement.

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

2026-10-18: User accepted separate Studio screens. Menu reordered: Song Player → Create Cover → Cover Builder → Original Song → Edit Tracks → Chat Clips. Default screen unchanged.

## Separate Studio menus — 2026-10-18

User requested UI-only separation after screenshot showed Original Song squeezed beside library/player. Replaced Create dropdown with explicit Original Song, Create Cover, Cover Builder, Song Player, Edit Tracks and Chat Clips menu buttons. Default screen Original Song. Original Song/Create Cover/Edit Tracks/Chat Clips use full-width focused workspace; library and saved-song player are visible only in Song Player (two-column layout). Cover Builder retains accepted full-width editor. Create Cover has a centered form and its own menu. Navigation clears prior playback, preserves existing generation callbacks; no audio/backend/settings changes. Responsive narrow layouts added. Saved libraries retained.

Production frontend build (TypeScript/Vite) and native debug build passed. Browser visual verification was blocked by automatic approval review reporting usage limit; action not executed. Do not claim screenshots or visual acceptance. Do not bypass gate or repeat attempted browser checks while unresolved. Preview harness work/studio-menus-preview.html ready for a later permitted UI check. User has not yet accepted new menus. No generation, separation or new listening requests.

## Current scope: duration and BPM only — 2026-10-18

User explicitly stopped vocal-artifact work due usage (10% remaining). Do not continue vocal repairs, separation, prompting experiments or generate previews. Only requested issues are35s vs15s preview and71 vs92 requested BPM. Existing shipped helper fixes verified: composer tempo line reaches numeric bpm before LM; requested bpm restored in synth plan if planner drifts;5Hz codes capped to requested duration; final saved WAV cannot overrun requested duration. Shorter generator output remains shorter (no silent padding or time stretching); numeric BPM conditioning does not establish measured audible BPM. Source helper and built bundled helper hashes match; latest native build already succeeded.

Strengthened regression recreates the exact35.2s/71BPM failure with mocked CLI output, checks92BPM supplied to both LM and synth,75-code/15s cap before synth and exact15s saved WAV despite35.2s fake renderer output. Four tests passed in0.154s. No actual generation, no vocal code changes, no rebuild needed for test-only edits.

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


## 2026-10-11 — Reviewed excerpts from finished covers

Added 1–30 second WAV excerpt extraction without voice reconversion. Existing listen/approve/title workflow gates chat-pool inclusion; full covers remain unchanged. Compact-pool appearance was user approved. Excerpt manual acceptance is pending.

## 2026-10-11 — Compact chat song pool (unreleased)

- Replaced tall pool cards with searchable library-style rows, linked album thumbnails, expandable aliases and icon actions with tooltips/accessibility labels. Long lists scroll within the pool.
- User confirmed Music Studio acceptance tests 1–4 passed. The new pool appearance still needs a desktop visual check.

## 2026-10-11 — Full-size pastel Music Studio (unreleased)

- More → Songs opens a full-size main view with saved-cover discovery, searchable library, album artwork, mix/vocal/instrument player, seeking and volume. The existing whole-song/excerpt cover workflow and reviewed chat pool remain available.
- Projects retain settings, truthful completion/interruption status and duration. Metadata/artwork use existing backups; audio remains external. Returning to chat preserves form/selection and pauses playback; pending conversion continues.
- Stage 1 is implemented; reviewed excerpt extraction without reconversion and new arrangements/original songs remain pending. See [Music Studio](MUSIC_STUDIO.md).
- Production build passed; 166 frontend and 57 Rust tests passed (two optional live checks skipped). Browser layout checks covered standard and minimum-window layouts; desktop manual acceptance remains pending.

## 2026-10-11 — Whole-song covers (unreleased)

- Songs offers Whole song, converting uploaded audio from beginning to end without the 60-second excerpt limit. Excerpt controls are disabled in this mode, and Stop/Close still cancel processing.
- Full covers can be auditioned; the chat pool remains limited to approved 1–30 second excerpts. Preview reads support generated WAVs up to 256 MB. Whole-song processing has a two-hour timeout.
- A real 61.25-second guide conversion preserved the complete output duration while ignoring five-second excerpt settings. Production build and 55 Rust checks passed; manual full-cover review remains pending. Trembling quality work remains unresolved.

## 2026-10-11 — Songs menu and named short songs (unreleased)

- More → Songs now manages a persistent approved short-song pool with titles, aliases, enabled switches, audition and removal. Uploaded guides can be converted with adjustable original-backing volume; only listened-to, explicitly approved 1–30 second clips enter the pool.
- Typed named-song requests play matching enabled clips; unavailable songs get suggestions from the real pool. Generic requests and musical initiative select enabled songs. Existing backups migrate the starter cover metadata without embedding audio.
- See [Songs](SONGS.md) for workflow, limits and manual checks.
- Validation: production build, 164 frontend tests and 55 Rust tests passed; two optional live tests skipped. Manual menu checks remain pending.

## 2026-10-11 — Voice startup and musical replay (unreleased)

- GPT-SoVITS loads on app opening when custom voice is selected, and when switching to it. Existing services are reused; setup's manual Start shares the same startup operation.
- Humming/song chat notes show Replay and play their clip instead of speaking the descriptive note. Both vocal-only hums passed listening review; the wordless song remains provisional.
- Production build passed; 162 frontend tests passed and two optional live checks were skipped.

User-facing changes to the current Rust/Tauri and React/TypeScript Mana.
Started 2026-10-09, retrospectively from project docs, available chat evidence and
Git history. This is a substantial development record, not a complete transcript.
Dates below identify known development sessions, not packaged release dates.
Unreleased changes must not be mistaken for committed or shipped releases.

## Unreleased — current development

### Voice delivery selection acceptance — 2026-10-10

- User passed revised cheerful and gentle, completing approval of all four delivery selections. Runtime presets and exact transcript checks remain pending; active settings were not changed.

### Longer voice reference candidates — 2026-10-10

- Recorded approval of short style auditions and prepared four 7–9 second review references. Default rebuilt from the unclipped original phrase; cheerful/thoughtful use continuous separated excerpts, gentle uses a small phrase assembly.
- Preserved previous baseline and source comparisons; active settings remain unchanged. Longer candidates require listening/transcript checks before adoption.

### Voice reference collection review — 2026-10-10

- Prepared provisional labels, draft Japanese transcripts and four short audition references for the user-supplied collection; original files and runtime settings remain unchanged. Final style/speaker/transcript approval and selective cleanup are pending listening review.
- Recorded corrected feedback: conversion speed is acceptable without the concurrent ComfyUI workload; chat singing should have light guitar or piano accompaniment.

### Custom voice and singing acceptance — 2026-10-10

- User confirmed all four manual checks passed and liked the singing mix. Corrected Japanese reference transcript improved speech; voice consistency and generation speed remain tuning work.
- Recorded the requested chat humming/acoustic snippets and separate original-song/cover studio roadmap. This update documents plans without enabling spontaneous audio or claiming full-song generation.

### Custom speech and supplied-guide singing — 2026-10-10

- Add reference-conditioned GPT-SoVITS speech to Voice selection, preview, read-aloud, Stop, speed/volume and hands-free. CPU server uses existing pretrained weights/reference; no new training.
- Add More → Singing for bounded guide segments, vocal separation, pitch-conditioned conversion and vocal/backing WAV previews/exports.
- Persist custom setup in SQLite/backups, with defaults for older backups; exclude audio/models. Cancel late results and stop owned processes on normal app exit.
- Real speech/native HTTP proxy and five-second guide separation/conversion/remix smoke tests passed. 151 frontend checks, 55 Rust checks and production frontend build passed; two optional live checks skipped. Listening and live UI acceptance remain pending.

### Hands-free background noise handling — 2026-10-10

- User confirmed repaired background-noise test 4 passed, completing all four hands-free manual checks.

- User passed manual tests 1–3; fan noise exposed a failure in test 4.
- Calibrate background level briefly and block caption-only sound output from automatic sending. Background stop needs retesting.

### Hands-free voice mode — 2026-10-10

- Explicit Start/Stop for Whisper listen/pause/transcribe/send/read-aloud/resume. Review mode stays available.
- Stop on no detected speech, errors, model loss or hidden app; release microphone during reply generation/playback.
- Session stays off after restart; no saved automatic-voice preference changes. Live loop acceptance pending.

### Voice input layout polish — 2026-10-10

- User confirmed all four manual polish checks passed.

- Collapse recognition setup behind Voice input while keeping recording actions visible.
- Widen transcription review and show recording time/input level during Whisper capture.
- Show avatar comparison options only when an image is attached; bound expanded panel height to preserve chat space.

### Local Whisper speech recognition — 2026-10-10

- Add local English Whisper small.en on CPU, with Record/Transcribe/Review and a 15-second recording limit. Windows recognition stays available as fallback.
- Save executable/model setup paths; exclude audio and model/runtime files from backups. Delete temporary audio/transcripts after processing/cancel/normal exit.
- Synthetic greeting/sentence passed; user confirmed accurate live “Hello Mana, how are you today?” and “My name is Aishi” transcription.

### Dictation tuning — 2026-10-10

- Assist recognition of configured companion/user names and greetings alongside normal dictation.
- Review/edit recognized text and select Windows alternatives before Add to draft; uncertain recognition is labelled. No forced word substitutions.
- Basic live capture confirmed; tuned accuracy still needs retesting. Synthetic “Hello Mana” recognized correctly.

### Microphone draft input — 2026-10-10

- Explicit one-phrase local Windows dictation with installed language selection, cancellation and timeout. Transcripts append to the draft for review; nothing sends automatically or records audio files.
- Microphone and read-aloud playback avoid simultaneous use. Synthetic audio recognition checked; real microphone manual acceptance deferred by the user.

### Avatar comparison manual acceptance — 2026-10-10

- User confirmed repaired tests 1, 2 and 4 passed; with the earlier comparison-off pass, all four reference checks are accepted. Minor visual wording errors remain tuning items.

### Avatar comparison repair — 2026-10-10

- Require complete comparison sections from vision; incomplete output preserves the attachment for retry.
- Add final reply guidance for concrete similarities/differences, glasses, tentative resemblance and no unsupported user identity or invented past activity.
- Manual comparison-off test passed; comparison tests 1, 2 and 4 need retesting after reported failures.

### Current avatar reference — 2026-10-10

- Chat image inspection optionally compares the attachment against a neutral composite of the current avatar. The session checkbox defaults on and follows wardrobe changes, without stage zoom or animation.
- Vision receives attachment first, reference second, and reports similarities/differences with tentative resemblance. Reference pixels stay transient; saved comparison text remains uncertain. Manual acceptance pending.

### Saved image attachments — 2026-10-10

- User confirmed manual tests 1–4 passed: restart thumbnails, reuse, backup/restore and pixel deletion preserving descriptions.

- New composer attachments retain the inspected JPEG locally, display thumbnails after restart and in archives, and support Use image again for fresh inspection.
- More → Saved images searches and explicitly deletes pixels without deleting descriptions. Shared image references use one stored copy; older backups can retain deleted pixels.
- JSON backups include images; old backups restore an empty library. Text exports include descriptions only. Limits: 100 images, 8 MB encoded data, 1280 pixels on the long edge; no automatic pruning.
- Older description-only records and the separate image review panel do not gain saved pixels retroactively.


### Current image grounding fix — 2026-10-10

- Fresh attached-image replies now focus on the latest image description, excluding
  prior scenes and unrelated saved project context. Image filenames stay in the UI but
  are withheld from model context; explicit grounding discourages unconfirmed identity
  and shared-game claims. Stored history and normal text follow-ups remain available.

### Local image understanding foundation — 2026-10-09

- Attach image in the chat composer now sends a question through the saved separate
  vision setup and then normal Mana chat. Loading/inspection status, Stop and retained
  attachment on failure. Completed chat stores bounded description metadata with the
  original question; collapsible source details, search/archive/backup/export support.
- Pixel previews remain transient. Chat-owned vision server stops after inspection;
  existing external servers remain running. Reminder distinguishes cat-ear headset
  decoration from anatomy and keeps identity/authorship claims unverified.

- More → Images starts/connects a separate vision server while keeping the current chat
  model. Matching model/projector setup, CPU default, user-selected PNG/JPEG preview,
  bounded local resizing, explicit vision capability check, inspect/cancel and reviewed
  description-to-chat. Installed Qwen3-VL pair detection, saved setup and old-backup defaults.
- Image pixels stay transient; only explicitly shared description/question enters chat.
  No automatic memories, camera access or self-recognition. Owned vision server stops
  on panel close/app exit; external server stays untouched.

### Manual read-aloud foundation — 2026-10-09

- Saved speech speed (-10 to +10, normal 0) and volume (0–100%, default 100%) controls
  apply to the next manual/automatic playback. Older backups retain voice and automatic
  preferences while defaulting the new controls. Voice controls use a compact responsive
  layout; native timing continues to drive lipsync at the selected speed.

- Windows speech viseme events now drive the avatar mouth during manual and automatic
  playback. Five existing vowel images approximate articulation; silence/Stop/completion
  restore the resting expression. Playback IDs reject stale events. Text-only preview
  remains available; custom voice and refined articulation remain future work.

- Voice selection and opt-in automatic read-aloud now persist across restarts/backups.
  Old backups restore automatic playback off. New completed replies play once; no
  startup replay, error playback or queue. Missing saved voices require explicit selection.

- Chat Voice selection and Speak/Stop voice controls use installed Windows voices
  locally, including with the model off. Completed cleaned replies only; no automatic
  playback by default. Native helper cancellation and exit cleanup.
- Custom voice training and singing remain future work.

### Confirmed skill practice foundation — 2026-10-09

- Fixed singular/plural record wording in skill counts and next-milestone labels.

- More → Skills records user-confirmed coding, writing and creative practice linked
  to saved work/activities. Source snapshots, notes, deduplication, count milestones,
  search/delete, model-off use and backup compatibility. Counts are not proficiency
  assessments and do not raise wardrobe coding levels.

### Direct interpretation revision editing — 2026-10-09

- Edit as revision opens saved wording without generation, including with the model
  off. Saving preserves the original and evidence, creates a parent-linked new version
  and starts with reply approval disabled. Empty/unchanged revisions are blocked.
- Clarified continued V1.x development; V2 room work is not the next implied milestone.

### Documentation organization — 2026-10-09

- Updated the current repository reference to Aishi-mana/ManaAI-CV-2.
- Extracted the milestone checklist into ROADMAP.md and created PROJECT_STRUCTURE.md
  for source responsibilities, runtime data locations and the existing avatar layout.
  ManaAI.md links to these maintained documents instead of duplicating their content.

### Recorded continuity and narrative foundations — 2026-10-09

- Recorded event history for newly saved goals/status changes, reviewed work,
  playtests, activity sessions/status changes, diaries, thoughts and chat archives.
  Search/filter/delete controls; source IDs, timestamps and brief outcome snapshots.
  Existing data is not backfilled. Capture stops at 500 events without pruning.
- Reviewed episodic memories and special moments from events, with editable notes,
  tags, source snapshots and one note per event (up to 200). Relevant ordinary chat
  can recall up to three notes. Deleting history does not erase their snapshots.
- Our timeline groups events and reviewed moments by original event date using the
  journal timezone. Search, date ranges, special-moment filters and oldest-first
  ordering. Current fictional bond/affection is a snapshot, not invented score history.
- Themes, lessons and belief interpretations from one to four selected reviewed
  moments. Editable drafts, explicit saves, evidence snapshots, version links,
  search and deletion; up to 100 versions without automatic pruning.
- Per-version Use in replies approval, off by default. Ordinary chat can use up to
  two relevant enabled interpretations; enabled descendants supersede linked
  ancestors. Saving a new version does not approve it or rewrite identity.
- Backup/restore includes these records and approvals. Older backups receive empty
  defaults for new sections. Saved data/restore previews show their counts.

### Chat and personality improvements — 2026-10-09 session

- Optional saved voice controls for warmth, playfulness, curiosity, expressiveness
  and reply length, separate from identity facts and mood.
- Brief/Detailed and low-playfulness prompt tuning; explicit user instructions
  retain priority. Selected manual examples passed; consistency remains model-dependent.
- Optional manual simulated thoughts, reviewed before saving, with recorded chat
  sources. These are character reflections, not hidden reasoning or offline activity.
- Removed duplicated current-context inclusion in ordinary chat and corrective
  requests. Explicit context-overflow errors can retry twice with less old history,
  preserving current instructions/evidence and stored chat.
- Focused approved-lesson requests omit old conversation, generic work excerpts
  and duplicate episodic context for that request. Task guidance follows style guidance.
- Narrative grounding prompts distinguish measured outcomes, draft configuration,
  proposed checks and untested scope. Remaining balance overclaims are deferred tuning.

### Preservation and navigation — 2026-10-09 session

- Search current visible chat and navigate matches/latest messages.
- Archive & clear with searchable read-only saved conversations; archived chats stay
  separate from current recall/diary sources. Capacity is 50 archives.
- Categorized UTF-8 text exports under `exports/conversations`, `diary`, `activities`,
  `work` and `playtests`, with unique filenames and no overwriting.
- Conversation and diary exports; all three activity types' transcripts; reviewed
  work draft exports; saved deterministic playtest report exports.
- More menu collects secondary tools and supports Escape/outside/selection dismissal.
- Saved wardrobe looks, safe defaults for unavailable items and backup support.

### Earlier foundations — retrospectively documented, exact per-feature dates unknown

- Local streaming GGUF chat through llama-server; server startup/health/stop handling.
- SQLite persistence and legacy localStorage migration; startup hydration, pending
  save recovery and safe closing. Browser development retains localStorage.
- Editable identity and fact memories; importance, pinning, keyword recall,
  non-destructive decay, reinforcement and reviewed conservative memory suggestions.
- Persistent mood/needs and fictional relationship stats; elapsed-time state handling,
  simulated rest/sleep and avatar integration.
- Reviewed reflections and daily diary scheduling/catch-up, source evidence,
  Recently deleted recovery and replacement safeguards.
- Opt-in initiative, waiting/reply windows, quiet hours, cooldowns, pause/return
  context and user-reviewed follow-up notes.
- Reviewed goals, manually recorded status/progress and interest enthusiasm.
- Versioned design/writing/code text drafts, revision comparisons, JSON validation,
  deterministic battle previews and version-specific saved reports.
- Saved word chain, shared story and creative challenge sessions with pause/resume,
  explicit completion and incomplete-response recovery.
- Validated backup/restore, count previews, safety copies and saved-data checks.
- Layered avatar, expressions, blinking, basic lip sync, wardrobe and unlock foundation.
- Reply grounding/repetition checks and diagnostics; simpler-prompt comparisons.

## Repository baseline — 2026-10-08

Git records these early checkpoints; commit titles do not establish a complete
feature inventory or verification history:

| Commit | Recorded title |
| --- | --- |
| f05e1b9 | Initial commit |
| ef1efe7 | Update .gitignore |
| 185f000 | step3 |
| 6f6b507 | Create ManaAI.md |

## Known limitations and future work

- The scoped V1 foundation checklist is implemented; this is not exhaustive release
  verification, perfect model adherence or parity with every legacy Python feature.
- Approved narrative replies can still overstate what outcomes/turn counts show
  about balance. More measurements and human review are required.
- Shared story can linger on the prior scene; challenge feedback can exceed one idea.
- Context recovery is reactive, not a tokenizer-based budget. Oversized current
  evidence alone can still require a shorter request or less context.
- Voice, skill progression, runnable game/code sandbox, richer autonomous routines,
  persistent room and Manaverse remain future roadmap work.

See [dev log](DEVLOG.md), [current roadmap](ROADMAP.md), [project structure](PROJECT_STRUCTURE.md),
[legacy comparison](Legacy-comparison.md) and [reliability checks](Reliability-checks.md).

## Updating this file

Add concise user-visible changes under Unreleased with a verified date when known.
Keep implementation decisions and test detail in DEVLOG.md. Record limitations
without marking partial manual checks as universal passes. Introduce a release
heading only when an actual version/release is designated.
# 2026-10-10 — Voice presets (unreleased)

Added persistent Default/Cheerful/Thoughtful/Gentle reference selection with per-preset transcript editing and separate Japanese/English reference and reply languages. Singing uses the selected reference. Existing default paths and custom runtime settings are preserved; recognized incorrect main-reference English text is migrated to the user's confirmed Japanese words. Style transcript approval remains pending.
# 2026-10-11 — Musical initiative foundation (unreleased)

Added opt-in occasional musical moments with persistent cooldowns, journal-timezone quiet hours and initiative pause coordination. Three original wordless piano/guitar candidates are prepared locally through Seed-VC. Voice previews and simple typed humming/singing requests share Stop, volume and mouth playback. Drafts, microphone, hands-free, hidden app state and active work block or stop music. Old backups restore with musical initiative disabled. Listening approval remains pending; lyrics and requested-song covers are future work.

## 2026-10-11 — Edit pool titles and aliases

User passed all excerpt checks. Added a pencil-icon editor with Save/Cancel and cross-song name collision checks, preserving clip files and enabled state. Clarified excerpt duration labeling.

## 2026-10-11 — Mix balance and WAV export

Finished projects offer Mix balance & export below the player. Vocal/instrument gains preview existing aligned stems without conversion, with shared peak reduction to avoid clipping. Save new mix creates a separate library entry and retains gains in metadata; existing audio and pool clips are preserved. Export copies the saved selected mix/vocal/instrument version to a new WAV filename chosen in the save dialog; existing destinations are rejected. Audio stays external to JSON backups. Mixing needs both saved stems and uses browser decoding, so large songs can take memory/time. Pool metadata editing passed user acceptance.

Manual checks: (1) preview vocal-only and quieter backing, (2) save a new mix and check original and new version after restart, (3) export mix/vocal/instruments and listen externally, (4) cancel export or choose an existing file and check it stays unchanged.

## 2026-10-11 — Mix and export accepted

User confirmed all four mix/export acceptance tests passed. New arrangements and original song generation remain future work; existing singing distortion/trembling remains deferred.

## 2026-10-11 — Piano arrangement controls

User accepted the piano/guitar audition and preferred piano. Finished covers now offer New accompaniment with Piano and Gentle piano, start and 1–60 second duration. Uses the original saved instrument stem to estimate triads and beats, synthesizes piano and combines the existing cropped Mana vocal; no new voice conversion. Gentle piano uses fewer notes, softer filtering and lower backing level. Output is a separate library project with vocal, instrument and mix WAVs, compatible with mixing/export and explicit short-pool review. Existing owned job progress/Stop/cancellation and interrupted-project recovery apply. Original covers and approved pool audio are preserved. Jazz/rock and full-length arrangements are future work; chord estimation is approximate.

Manual acceptance: (1) restart, select a separated cover and render Piano at start 15/duration 12; (2) render Gentle piano and compare; (3) test Stop and invalid/out-of-song selections; (4) restart and check saved arrangements, export or review a short pool clip.

## 2026-10-12 — Arrangement range validation

User confirmed Piano and Gentle piano sound distinct and work. Fixed out-of-range attempts creating failed library entries: validate start/duration against known project length and both actual WAV stem durations before adding a project or launching Python. Show a role-alert message directly under Make arrangement. Native launch rechecks the range before creating its output folder. Existing failed entries remain removable manually. Stop/persistence/export acceptance is not inferred from this feedback.

## 2026-10-12 — Piano arrangements accepted

User confirmed arrangement acceptance tests 1–4 passed after the range-validation fix: Piano/Gentle piano rendering, invalid-range rejection and Stop, saved projects across restart and export/chat-pool workflow. Jazz and rock auditions remain pending; existing high-note distortion and trembling remain deferred.

## 2026-10-12 — Jazz and Rock controls

User approved revised sax-led Jazz and electric-guitar Rock auditions. Both styles now appear in New accompaniment beside Piano/Gentle piano. Production rendering uses the approved synthetic reed/formant sax and plucked-string amp/cabinet guitar model with bass/percussion, preserving saved vocal timing. Existing 1–60 second preflight, owned Stop/job lifecycle, separate library save, stems, mix/export and explicit pool approval apply. Arrangement helper is bundled with the desktop app. Manual checks pending: render both styles, reject invalid ranges without adding entries, Stop, and verify restart/export/pool review.

## 2026-10-12 — Arrangement preview and recognition limitation

User passed Jazz/Rock controls but reported an unrecognizable arrangement on Reach Out to the Truth. Current chord/beat estimates omit signature riffs and instrumental melody; recognizability is unresolved. Added Preview arrangement with no library entry, playback and Save this preview (exact files, no rerender). Unsaved preview files remain on disk but are excluded from discovery; preview approval does not add to chat pool. Saved preview metadata uses existing backups. Range validation and Stop apply. Manual checks: preview without song-count change, pause and save the exact preview, invalid-range/Stop, restart and check saved playback. Melody/riff-preserving rendering remains future work.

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

## 2026-10-14 — Cover Builder

Added clean-vocal-to-Mana conversion with individually imported instrument tracks, timing/volume/mute controls, replacement auditions and editable saved covers. Simplified Music Studio navigation and folded advanced cover settings. Build, 175 frontend and 63 native checks passed; desktop listening acceptance pending.

## 2026-10-14 — Backing voices and karaoke lyrics

Fixed direct-track replacement crashes caused by null companion stems. Added multiple backing-vocal imports with optional Mana conversion, and saved/editable timed lyrics in the main song player. Lyrics use local Whisper and highlight whole lines during playback.

## 2026-10-14 — Approved piano melody and dynamics

Prepared piano tracks using the Salamander library now retain polyphonic chords, repair unsupported repeat attacks and use source-guided soft-note dynamics. Integrated the user-approved Whereabout audition method; other sources and instruments retain their existing renderer.

- Added separate Bright room guitar · NAM · +2 replacement in Cover Builder and Edit tracks, using the approved brighter/small-room tone and local NAM capture. Bass remains independently controlled; existing guitars retained. Verified rendering, backups and builds.

- Added Warm crunch, Rock rhythm and Sustained lead NAM guitar options, using the existing local JCM800 capture with separate voicings/effects. Existing Bright room +2 retained; other instrument libraries unchanged.

- Cover Builder: added detected-note/hit previews for the selected original-instrument interpretation, selectable1–60s sections and a separate original-recording preview. Audition without applying a replacement.

- Cover Builder: whole-song detected-note previews with seeking; melodic instrument customizer for pitch and extra note hold, preset reset and saved per-track tuning. NAM +2 can now be overridden directly.

- Integrated bass-specific slow/fast tracking and refined attacks for Bass → Finger bass/Picked bass. Quick notes use shorter releases, sustained notes4× release; pitch/hold customizer retained. Added Picked bass to Builder and Edit tracks; updated bass detected-note preview and saved metadata.

- Added separate Live HQ Tenor sax and Weresax Alto sax choices with softer releases, source-supported overlap and conservative short-noise note rejection. Preferred melody method retained; pitch/hold customization and saved identities supported.

- Rock drums now uses approved source-following kick/snare dynamics and trimmed cymbal layer at −6 dB, with ringing tails retained. Other drum kits unchanged; preview/save workflow retained.
# 2026-10-16

- String ensemble replacements now use smoother connected holds and conservative cleanup of weak passing notes, with softer dynamics for uncertain notes. Existing saved audio is retained.

# 2026-10-16 — Flute

- Flute replacements now have softer entrances, smoother connections and conservative correction of isolated octave jumps. Saved songs remain unchanged until a new replacement is made.

# 2026-10-16 — Solo violin

- Violin replacements now use a melody-focused audio guide to reduce notes picked up from other layers, with softer phrase entrances. Pitch and extension controls remain available.

# 2026-10-16 — Trumpet

- Added Trumpet · Live HQ replacements with phrased attacks and sustain, pitch/extension customization, and saved-library support.

# 2026-10-16 — Vocal melody instruments

- Cover Builder can turn a clean vocal melody into harmonica, flute, trumpet, violin, strings, ocarina or piano as a separate track, with pitch/hold controls and smoother held vocals.
- Mute the source vocal to preview and save the instrumental melody mix without converting it to Mana’s voice.

# 2026-10-16 — Gentler ocarina and vocal instrument choices

- Ocarina now has gentler entrances and connected sustain.
- Vocal-to-instrument melody supports the other melodic Builder instruments, including guitars, bass, keyboards, synths and sax variants; original vocals remain separate.

# 2026-10-17 — Electric piano touch

- Electric piano replacements and vocal-melody tracks now use gentler source-following key strength, shorter decay on quick notes and longer decay on held notes. Pitch and extra-hold controls remain available.

# 2026-10-17 — Held vocal electric-piano notes

- Reduced repeated electric-piano strikes caused by vocal vibrato crossing pitch boundaries, while retaining sustained pitch changes and vocal rests. Applies to newly generated vocal-melody previews.

# 2026-10-17 — Synth lead articulation

- Synth lead/saw replacements and vocal melody now use clearer accents and tighter release. Warm pad keeps its existing plain sound.

# 2026-10-17 — Backing harmony

- Cover Builder can regenerate a short third-above harmony in Mana’s singing voice, with Auto or chosen song key, preview and a separate quiet backing-vocal track.
- Harmony tracks retain their own volume, mute and timing controls while preserving the lead.

# 2026-10-17 — Harmony range fix

- Fixed valid harmony sections being rejected as out of range because of one-sample resampling rounding.

# 2026-10-17 — Upper/lower harmony

- Cover Builder now offers Third above and Third below for regenerated backing harmonies, with the existing key, preview and separate-track controls.

# 2026-10-17 — Preview harmony blend

- Hear lead and harmony together and adjust backing volume before adding the track.
- Previously generated upper/lower harmony previews are reused for matching settings during the current Builder session.

# 2026-10-17 — Whole-song backing harmony

- Generate a full-length third-above or third-below backing track after auditioning a short section. Existing key, blend-preview, volume, mute and timing controls remain available.

# 2026-10-17 — Harmony only where wanted

- Choose start/end sections on backing-vocal tracks with adjustable edge fades. Preview and save chorus-only harmonies without regenerating voices; original recordings remain available.

# 2026-10-17 — Selected section preview

- Backing-section previews now play only the selected audio, skipping unselected gaps. Saved mixes keep the original timing.

# 2026-10-17 — Consistent audio ranges

- Music clip, harmony and extraction controls now consistently use Start and End positions. Enter seconds (`90`) or minutes:seconds (`1:30`).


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

2026-10-21: Added manual outfit PNG prototype with body preview/alignment and selection reload/export. Improved outfit framing and accessory omission; dress references use a neutral guide. See OUTFIT_PNG_PROTOTYPE.md.

### 2026-11-08 shared piano path installed
User approved the intro, vocal excerpt and45svocal audition, then requested integration across cover tools. Create Cover backing style Piano trio uses Mega acoustic-piano extraction, local piano-specific CRNN (author checkpoint c3fa9730725bf4a762f1c14bc80cd5986eacda01b026f5a4a2525cd607876141), model note velocities, warm keys and sparse source-note bass. Soft percussion taps are optional/default off. Same Piano trio is default New accompaniment option in Edit Tracks; acoustic piano-source replacement in Builder/Edit Tracks uses shared CRNN for all banks, with existing destination/customizer paths retained. Acoustic piano extraction now uses accepted Mega target instead of nearly silent Banquet. Existing saved audio is not regenerated.
Trio1–60s, best on piano-led sources; no general/full-song jazz guarantee. Original backing remains default. Rock/Pop ACE previews remain unaccepted and unchanged. User's background sound cause is unconfirmed.
Validation: frontend/build/native check;394JS pass/2optional skips;5shared piano unit tests;2genre tests; existing direct-track Builder replacement regression passed. Production extraction/transcription reproduces accepted44-note intro pitches/onset/offset rounded. Real separate/LiveHQ/FluidR3 piano replacement render checks passed. Native debug build succeeded, packaged scripts verified. Artifacts/logs work/piano-shared-*. No active render/install job. App listening/UI acceptance after restart remains pending.


### 2026-12-14 shared-page postcard craft
At home, Aishi can use a purchased shore postcard and floral paper to prepare one handmade postcard inspired by a completed shared digital page. The page’s original credits stay intact; only Aishi is recorded as doing the physical work. Materials are reserved from gifting and other crafts, the result persists in the phone bag, and a nearby recipient must consent before it transfers. Production build passed; live crafting, gift and save/reopen acceptance remain open. Broader physical crafts, bespoke generated art and playable results are still open.


### 2026-12-14 resident keepsake exchanges
Adult residents may offer another nearby adult one non-food keepsake they actually purchased. The giver's choice and recipient's acceptance are separate; a successful gift transfers the item once, while a decline leaves it with the giver and records a cooldown. This does not change Aishi's explicit phone gifts and does not extend to children. Production build passed; live interaction and save/reopen acceptance remain open.
## 2026-12-14 — Add completed public group plans to the Town Chronicle

The Town Hall Chronicle now combines completed public celebrations with validated resident-led group plans at public venues. It shows supported activity labels and actual attendees, omitting private reasons, dialogue, Lyra’s home library gatherings and implied creative outcomes. `npm run build` passed; live Chronicle rendering/reopen acceptance remains open.

## 2026-12-14 — Check additional map-contained menus

Local 1280×720 All three preview measured the Shellglass Beach activity and Thread & Tide Outfitters dialogs at 495×528 px inside a 510×544 px map viewport, and the Coast Lane house board at 495×516 px inside its 510×532 px viewport. Chat remained outside; no purchase or activity was started. Native Tauri and the full map/menu, keyboard/focus and restart sweeps remain open.

### 2026-12-14 age-aligned offline personal routines
Under-thirteen residents retain their existing familiar daytime park routine records and can now also record a supported break in Town Square when their saved schedule keeps them there for the full 30-minute interval. Residents aged 13 and up retain eligible supported public routines. Weather, needs, events, commitments and existing schedule checks still apply. This records no supervision, conversation, shared activity, skill, purchase or finished creation. Code-only change; no build or tests were run, and live away/return and save/reopen acceptance remain open.

### 2026-12-15 offline garden observation gatherings
Saved-time recovery can now complete an already accepted Community Garden flowers-observation gathering only after its full saved slot passes schedule, child-safety, commitment, overlap and clear-weather checks. Optional shared flowers pages use only pre-agreed lines from actual attendees; the garden beds and work state do not change. Production build passed; tests and live away/return/save/reopen acceptance remain open.
## 2026-12-14 — Prevent whole-room fallback for map dialogs

- Shared map dialogs now wait for a visible scene viewport instead of using the full Companion Room body, which can include chat and avatar panes in split layouts.
- Production build and 13 focused town-map layout checks pass. The screenshot-triggered source guard still needs fresh visual and native-app acceptance.

## 2026-12-14 — First resident-authored playable project

Added an optional workbench puzzle project for Tessa and Orion. After one recorded tinkering session, the resident AI authors a digital three-choice pattern/logic puzzle with a checked answer and explanation. It is saved with the completed project and can be played/replayed from the project view. The workbench illustration is app-drawn; no physical mechanism, prior play or testing is claimed. Production build passed. Live generation, play and save/reopen acceptance remain open; broader playable formats and bespoke artwork remain future work.
## 2026-12-15 — Manaverse Workshop outings

- Adult residents can choose a short, free-afternoon visit to the public Workshop for reading, sketch practice, notes or quiet observation. Visits use the existing route and offline-recovery safeguards and do not imply tool use, repairs, purchases or completed work. Live route and persistence acceptance remain open.

## 2026-12-15 — Shared park-walk note pages

- Added an optional co-authored digital note to a resident-led park walk. Only willing contributors who attend the completed walk are credited. The saved lines are planned reflections and do not claim observed landmarks or map changes. Production build passed; live attendance and save/reopen checks remain open.

## 2026-12-15 — Align outing destination handling

- Centralized supported adult outing areas so Workshop arrival, continuity and saved-time recovery use the same eligibility list as the available choices. Outdoor weather handling remains limited to outdoor destinations. `npm run build` passed; live away/return acceptance remains open.

## 2026-12-16 — Keep saved walk-note memories accurate

- Offline completion memories now name the optional park walk-note page and clarify that its lines were planned reflections, not observations. Live away/return and save/reopen acceptance remain open.
## 2026-12-16 — Add a saved-page order game

Completed shared pages with two to four credited contributors can now be played as a small line-order activity as well as the existing contributor-matching game. It uses the saved contribution order and labeled keyboard-operable controls; the creation and its credits remain unchanged. Production build passed; no tests or live interaction/save-reopen acceptance were run.

## 2026-12-16 — Prepare Coast Lane outfit reviews

- Updated the Soren Outfit 2 and Mallow Outfit 2 walk-comparison pages so approved reference frames resolve both when opened as workspace files and when served by the app. Both full sheets and eight-frame interactive comparisons remain review-only; no wardrobe catalog or resident art was changed. Browser playback could not be checked because computer-use preview initialization failed.

## 2026-12-16 — Persist Town Chronicle history

- Added a room-saved archive of up to 512 validated public Chronicle entries. Regular saves merge prior history before source queues rotate, and load backfills older saves from still-available sources. Town Hall shows archived and current entries eight at a time. Private dialogue and invitation reasons are not archived. `npm run build` passed (624 modules); no tests or live save/reload acceptance were run.
## 2026-12-17 — Include Town Hall in offline continuity

- Added Town Hall to the authored indoor locations for saved-time public co-presence and supported quiet personal routines.
- Records still require residents' saved schedules to place them there for the full interval, and preserve the existing needs, commitment, overlap and age gates. Presence remains a location fact only; no conversation, relationship gain or civic/project result is created.
- No tests, build, or live away/return/save/reopen check was run. Broader offline simulation remains open.

## 2026-12-17 — Reject Soren Outfit 2 retry

- A complete sheet generated from approved Soren/Luna/Lyra references still showed colored edge fringe. It was rejected and not installed or saved as a project candidate; do not treat it as wardrobe progress.

## 2026-12-17 — Stabilize legacy room-save validation

- Legacy room saves now normalize with a stable move-in fallback rather than receiving a different timestamp each time they are validated. Normal load records and persists the actual arrival time once.
- Added a source-level regression guard for shared in-map menu containment and focus behavior. Focused backup, map-layout (14/14), café gathering (11/11), and selected asset/portrait/phone checks passed. Production build and live recovery acceptance were not run; the full map and native Tauri sweeps remain open.

## 2026-12-17 — Reject Soren Outfit 2 regeneration previews

- Two new full-sheet previews were rejected: one had opaque tile backgrounds and dividers; the other retained visible colored edge fringing. Neither was added to the project or installed. The Coast Lane wardrobe gap remains 48 complete sets.
## 2026-12-17 —

2026-12-18 migration follow-up: a previously persisted Unix-epoch clock is recognized as the old missing-clock sentinel and resets to detection time. Modern saved clocks are preserved. Focused recovery tests pass 7/7, including sentinel migration (`work/recovery-sentinel-verified.log`).

## 2026-12-18 — Four more wardrobe review sheets

Built-in image generation produced Fenn Outfit 2 (Mapmaker’s Green Layers), Corin Outfit 2 (Clay-Workshop Apron), Rhea Outfit 3 (Cardmaker’s Day) and Solene Outfit 3 (Pattern-Sampler). Original transparent PNGs and exact prompts are preserved under `work/town-events/wardrobe-expansion-v1/`; see `prompts-fenn-corin-20261218.json` and `prompts-rhea-solene-20261218.json`. All four sheets have 20 occupied cells according to the read-only `scripts/wardrobe-sheet-audit.py`; this establishes occupancy only, not correct poses or gait.

The durable queue is `docs/manaverse/wardrobe-review-candidates.json`: seven candidates across six missing set IDs. `node scripts/wardrobe-review-pages.cjs` regenerates `work/town-events/wardrobe-expansion-v1/review-20261218.html` with original sheets, normal-alpha background selection and numbered eight-phase walk inspection. No visual acceptance is claimed. Identity, body scale, floor anchors, complete poses and distinct anatomical gait phases still require review. Tavi and Ellis have no new candidate in this queue yet.

`node scripts/wardrobe-gap-audit.cjs` now reads the registry and checks candidate files as well as installed assets. Verification: 188 installed items, zero unavailable entries, zero missing referenced files; 48 missing sets / 1,088 frames remain. Zero new sets installed. Existing runtime art stays unchanged. Latest app regression remains 24/24 with a passing production build; this continuation adds review assets and read-only tooling. Work remains repository-only; outstanding native acceptance is still open.
