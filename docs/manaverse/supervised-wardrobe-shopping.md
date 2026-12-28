# Supervised wardrobe shopping

The nearby Activities menu offers **Visit the outfit shop with Lyra** when Aishi selects Mana. Mana and Lyra answer independently through the local model. Either can decline; an unreadable or interrupted reply does not start a trip. This option is deliberately unavailable in remote phone invitations and unsolicited hangout offers.

After both agree, Lyra walks to Mana's actual stationary location. Mana waits for collection, follows Lyra through normal connected doorways, and waits with her at Thread & Tide. Aishi follows his ordinary walking route to the market. The trip uses existing character artwork and idle/walk animation; no props or new sprite images are introduced.

Browsing does not grant clothing or promise a purchase. Thread & Tide still checks actual stationary buyer presence, Solene's staffed counter, the guardian's proximity, ownership, complete artwork and the buyer's available coins at transaction time. Choosing Mana's wallet charges Mana; it never falls back to Lyra or Aishi. Ownership, receipts and an equipped daily outfit use the existing saved wardrobe records.

**End hangout** sends Lyra and Mana back together. Lyra returns Mana before resuming her own location. Shelter, bedtime, scheduled work, expiry, a hidden app or cancellation ends browsing and initiates the same return. Hidden/disabled scenes pause movement rather than simulating an arrival. The same plan cannot replay a second trip in one mounted session. A final settled frame publishes the actual arrived map and point before normal routine ownership resumes, including when the last step crosses a doorway. No completed activity, purchase or memory is inferred from an invitation or browsing.

The managed actors share the existing scene rendering, presence and routine ownership. The original routines pause while these walkers own Mana and Lyra. A blocked return uses the existing reachable-floor recovery; it does not teleport across maps. Active-trip restart, all interruption variants and the complete live visual matrix remain acceptance work.

The shared model request now asks for a JSON decision on the invitation channel, rather than asking for a spoken bubble after a JSON system prompt. Mana's invitation context uses her current activity rather than a stale bedroom status outside that room.

Automated checks cover independent consent, stationary origins, collection, actual doorway transfers, counter arrival followed by a real child-wallet transaction, reload, cancellation/return, schedule and shelter changes, hidden scenes, expired frame deltas and replay prevention. These checks do not establish a successful native purchase.

Live review on 2026-12-19 reached Mana through normal player walking in Town Square. The initial requests produced no usable decisions. After correcting the request format, Mana declined; the first decline exposed stale room-status context, which was corrected. A fresh valid decision still declined ("I'm busy right now, maybe later?"). No agreement, trip or child-wallet purchase was fabricated. Positive native escorted arrival, purchase, return, restart and full animation acceptance remain open.

The focus fix lets wrapped keyboard targets scroll into view. Its native-debug reverse/forward wrapping and Escape checks pass. Installed acceptance requires rebuilding, upgrading and retesting the packaged app. See the [current handoff](../NEXT_CHAT_HANDOFF.md) for the latest package and approval state.

A native check at 19:26 also confirmed the closed-shop gate: Solene was away, and purchase buttons were disabled. Her authored shift is 10:00–19:00 with a 14:00 break and Wednesday off. Positive native purchase requires an actual staffed counter.


## Next installed acceptance

After the rebuilt installer is complete, obtain the required action-time confirmation for the upgrade and first launch, close the existing installed window normally, and keep app-data deletion unchecked. The local SQLite safety snapshot and previous installer are preserved under `exports/focus-shopping-20261219`; this is a local database copy, not a new portable ZIP restore.

Retest the installed origin without Vite: open Thread & Tide from the phone map, Shift+Tab from the top Close button to visibly revealed Saved purchases, Tab back to visible Close, and Escape back to the scene. Then close/relaunch and recheck the saved wardrobe/wallet baseline. Native source/debug acceptance cannot substitute for this installed check.

During a staffed shift, invite Mana nearby and require fresh, valid independent agreement from Mana and Lyra. Observe collection, real connected-door travel and both stationary actors at the counter. Select Mana's wallet and re-read available funds before purchasing one unowned usable set. Verify the native receipt names Mana as buyer, only her wallet is debited, equip changes the world immediately, and ownership/equip/receipt survive reopen and restart. End the visit and observe the accompanied return and settled handoff at the actual arrived map/point. Do not fabricate agreement, shift the clock, inject presence, or infer a purchase or completed activity from browsing. The full visual/action/phase/facing/blink matrix remains separate.

The final installer is now built and verified: [`Mana_0.1.0_focus-shopping_x64-setup.exe`](../../exports/focus-shopping-20261219/Mana_0.1.0_focus-shopping_x64-setup.exe), 1,275,828,290 bytes, SHA-256 `4a1996bc6c0062752f2df68ab31cf462fbe8260ee7f7e273632e27692f282405`. It is not installed yet; action-time confirmation and the installed retest remain pending. The fresh ready-stage SQLite safety snapshot passes quick_check; the previous installer and earlier safety snapshot remain local.
