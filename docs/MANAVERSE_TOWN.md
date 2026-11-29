# Manaverse town layout

Current-cast foundation reviewed 2026-11-29. The design remains a hybrid: existing schedules and routes control movement, the shared local model supplies dialogue and supported choices, and recorded completions supply history. Saved state supports bounded routine restoration, not a closed-app social or project simulation.

## Shared character foundation

`src/core/townCharacters.ts` owns cast identity, names, display/map artwork, home references, control roles and memory scopes. Resident-specific voices, poses, activities, sleep placement and outings remain in `residentProfiles.ts`; existing controllers remain authoritative. Contacts, shared-memory validation, map tracking, core-memory grids, preferences, birthdays, daily intentions, project-owner selection and keepsake-owner lists derive their cast from this foundation.

| Actor | Control and movement | Memory and communication |
| --- | --- | --- |
| Mana | Scheduled AI companion; existing home, town and work controllers | Shared app memory, town memories, own phone and Aishi contact |
| Luna and Lyra | Scheduled AI residents; individual activities, sleep and doorway travel | Separate resident core facts and shared-event memories; phone/scene AI |
| Aishi | User-controlled player; normal shared doors and hangout routing | Separate saved phone and dated threads; no autonomous NPC routine or invented AI identity |
| Pet Bot | Independent home roaming; approved following; nightly return and charging | Pet-specific core facts/chat; no ordinary resident phone, birthday or project registration |

### Requirements for a complete AI resident

1. Register an identity, voice, home, display portrait and world animation assets. Diary portraits and in-world sprites are separate; Mana continues using her equipped avatar for diary identity.
2. Connect the home and all intended destinations through the existing shared passage/navigation system. Use its arrival, depth and movement-speed rules; no separate teleport or spawn path.
3. Provide routines, supported activities, idle/walk/held/sleep behavior and interruptions for weather, appointments, bedtime and wind-down. Complete controller-specific integration before exposing a new resident in live scenes.
4. Keep core facts, shared events and phone text distinct. Persist/read/forget through the existing validators; an invitation, inferred preference, AI line or loaded save never proves an activity happened.
5. Support the character's actual phone role, contact-specific context, read markers, cooldowns, late-reply cancellation and private audience rules. Aishi's interface does not expose Mana's inbox.
6. Register supported project choices and their real completion events, birthdays, relevant keepsakes and map status. Sessions alone remain session records. Completed projects with full session evidence can request a saved digital creation; only that validated result is a viewable artifact.
7. Pass the cast contract and applicable travel, activity, sleep, interruption, phone, memory and restore regressions. Adding a profile alone is not a complete character implementation.

### Current audit and boundaries

The existing three AI characters have connected homes and park/café routes, individual memory stores and supported projects. Their identities now share one cast source across the common surfaces above. Aishi and Pet Bot retain their deliberate role exceptions. Automated contract checks cover identities, contact/goal coverage, memory validation, birthdays, home connectivity, stairs and local artwork; the broader suite covers movement, interruptions, phones and activity completion.

Special home/outing controllers, group activities, project/action identifiers and some scene orchestration still contain character-specific adapters. These require an explicit onboarding review and behavioral tests when adding a resident; this refactor does not claim arbitrary actors are plug-and-play. The Community Garden, richer little-project creations beyond the supported digital pages, broader personal agency/relationships, additional group venues and activities beyond the first café gatherings and broader offline simulation beyond routine restoration remain future gaps.

### Live acceptance checklist

- Check each current map's default scale, pan/zoom, markers, door highlights and entry/exit positions.
- Invite remotely from another map; observe both independent routes and shared arrival before completion. Cancel or interrupt a second invitation and verify no completed moment is created.
- Cross bedtime and shelter transitions: residents finish appropriate travel, use their home/sleep routes, and Pet Bot returns to charge. Morning resumes normal schedules.
- Switch watching/Dive in with each phone open; verify inbox ownership, persisted read markers, late replies, dated reply anchors and personal-fact forgetting.
- Reopen during a pending or accepted plan; history must not restart a meeting. Restore a backup and verify actor-specific memories and artwork references.
- Check model-busy and long-session behavior separately. Automated results are not a claim that every live scene or all-day transition is issue-free.

```mermaid
flowchart LR
    Home["Mana’s home"] --- Street["Manaverse Street"]
    Library["Lyra’s library"] --- Street
    Luna["Luna’s home"] --- Street
    Street --- Park["Manaverse Park"]
    Street --- Square["Town Square"]
    Square --- Hall["Town Hall"]
    Square --- ExpansionStreet["Second street"]
    ExpansionStreet --- Office["AI Workforce Office"]
    ExpansionStreet --- Cafe["Coffee Shop"]
    ExpansionStreet --- Workshop["Workshop"]
    Park -.- Garden["Community Garden"]
```

Solid lines are current connections. Dotted lines are planned routes.

## First expansion

Keep Mana’s home, Lyra’s library, and Luna’s home in their current order. The park keeps its street entrance. Continue from the far end of Manaverse Street through Town Square to a second street.

Give the AI Workforce Office, Coffee Shop, and Workshop their own entrances on the second street. The office gives the Mana Studio workforce a place to meet and work. The coffee shop is the regular hangout for Git and Office Coffee, as described in Aishi’s Future Vision. Connect the Community Garden to the park by a footpath.

The legacy roadmap also lists visitor houses. Keep room for them in a later residential expansion as more residents arrive. Lyra’s library keeps the founding note from Aishi’s Future Vision.

Town Square connects Manaverse Street to Second Street. Mana, Luna, and Lyra can walk the square and stop to chat. On Second Street, Mana can walk to each of the three doors and enter. The interiors and activities are implemented for the current cast; shared doorway points remain authoritative. All four new locations are camera destinations in the phone map.

Town Hall uses the blue door on the right side of Town Square. It is also a camera destination in the phone map. Its notice board shows active park meetups and upcoming home or hosted visits from Mana’s plans.

## Decoration schedules

Open Town Hall’s notice board and choose **Decorations**. Add a schedule, choose its decorations, and set a start and end date. Both dates are included. **Repeat every year** uses the month and day; turn it off for a one-time range. Annual ranges can cross New Year. A February 29-only schedule appears only in leap years.

Schedules can also follow calendar event hours. Choose a provided event group or enter a specific event title. These schedules follow actual active events; date-only decoration schedules do not create gatherings or events.

Each schedule can be edited, disabled, or deleted independently. Overlapping schedules combine their selected decorations in Town Square. Existing December and event settings migrate automatically. Settings travel with room saves and backups.

The available decoration catalog is defined in `src/core/townFestivities.ts`; future decoration assets can be added to that catalog and its renderer without introducing another holiday-specific settings page.

### Arranging decorations

In **Town Hall → Notice board → Decorations**, choose **Edit layout** on a schedule. The editor previews that schedule against the full Town Square background, even when the schedule is inactive.

- Drag from the object library onto the square, or click a library item to add it.
- Drag objects to move them; use the corner handle or width/height fields to resize. Proportions are preserved by default.
- Adjust rotation, flip, opacity, layer, visibility, and locking in the inspector. The object list selects small, hidden, or overlapping pieces.
- Use grid/snapping, zoom, and background dragging to arrange the scene. Arrow keys nudge; Shift nudges further. Ctrl/Cmd+Z undoes, Ctrl/Cmd+Shift+Z or Ctrl+Y redoes, Ctrl/Cmd+D duplicates, and Delete removes the selection.
- Save layout to apply it to that schedule. Cancel preserves the previous arrangement; unsaved changes prompt before being discarded. Each schedule has its own objects, and layouts are included in room saves and backups.

These are visual decorations; their placement does not add navigation obstacles or change the town’s walking routes.

Phone message read markers are saved with room data as well. Reading a conversation or selecting **Mark all read** clears its unread badge across restarts; newly received text can raise the badge again.

Editor shortcuts also include Ctrl/Cmd+C, X, and V for an object clipboard shared between schedule editors during the current app session, and Ctrl/Cmd+S to save. Copy/paste in text fields keeps its normal behavior. The round handle rotates the selected object around its base; holding Shift (or enabling Snap) snaps rotation to 15° increments. Square bracket keys rotate by 15° as well. Escape cancels an unfinished gesture without adding it to undo history. **Find selected** (F) centers the view, and the inspector provides reset rotation and front/back layer buttons. Each completed mouse gesture is one undo step.

## Town weather and shelter

Open the phone’s **Weather** app to choose automatic weather, clear skies, or rain. Automatic weather is local to Manaverse, follows the town calendar in stable three-hour blocks, and does not use a real-world weather service. Manual choices, intensity, and effect visibility persist with room saves and backups.

Rain appears on Manaverse Street, Town Square, Second Street, and the park. Gentle and steady settings change the visuals. Reduced-motion preferences show still rain, and the effects can be hidden without changing behavior.

Mana keeps indoor appointments. Outdoor free-time stops favor shelter: Town Hall from the square, the café from Second Street, or home from the residential street and park. She stays indoors if she is already sheltered. Luna and Lyra avoid new outdoor outings, finish the current walking segment, then use normal exits to return home; residents already in the café or library can wait there. Park residents leave their benches and walk to the exit. Their normal schedule can resume once the weather clears.

Outdoor gatherings and park meetups pause during rain. A canceled park meetup records the weather reason without recording a completed activity. Indoor café meetups remain possible. Event dates and hours stay on the calendar, and passing through the rainy square does not add guestbook attendance. Weather facts are included in scene dialogue context.

When Pet Bot is accompanying Mana, she favors bringing it back home during rain rather than leaving it outside another building; both use their normal walking routes and home-return behavior.

### Snow and seasonal automatic weather

Snow uses two depths of drifting flakes on all four outdoor maps, with gentle and steady intensity. The floor and walking routes stay the same. Reduced-motion preferences show still flakes; hiding weather effects preserves the current weather behavior.

Gentle snow allows ordinary outdoor activities, park meetups, and holiday gatherings. Steady snow shares the existing indoor-shelter behavior, including normal doorway travel and bringing Pet Bot home when accompanying Mana. Scene dialogue receives the snowfall and shelter context without inventing snow-related activities.

Automatic weather now varies by town season. Per three-hour block, the chances are spring 35% rain, 10% fog, 20% breeze; summer 20% rain, 5% fog, 25% breeze; autumn 30% rain, 20% fog, 25% breeze; winter 45% snow, 10% rain, 15% fog, 10% breeze. Clear weather covers the remainder. Blocks remain stable across refreshes and restarts. Snow occurs automatically only in winter. The default town calendar has winter in December–February; **Phone → Weather → Town seasons** also supports June–August winter. These are fantasy-town seasons rather than a claim about the user’s location.

Manual clear/rain/snow choices remain available for testing, including snow outside winter. Automatic is the default. They can be removed after weather testing is complete.


### Fog and breezy weather

Fog and breeze are available in the phone’s testing overrides and seasonal automatic mode. Fog uses two drifting mist layers while retaining visible paths and doors. Breezes carry a few leaves across the scene, with warmer leaf colors in autumn. Gentle settings keep the effects light; steady settings add denser fog or more leaves.

Neither fog nor breeze interrupts outdoor activities or gatherings. Both share weather dialogue context, persisted settings, the effects toggle, and static reduced-motion variants. All effects remain inside outdoor maps and do not intercept character or door controls.

### Weather transitions and local ambience

Outdoor weather layers crossfade over about 1.4 seconds, including a fade to clear skies or hidden visual effects. Inactive layers pause their animations. Reduced-motion preferences disable fades and particle animation.

**Phone → Weather → Ambient sound** provides a weather-sound checkbox and independent volume slider. Settings persist with room saves and backups. Visual effects and sound can be controlled independently. Rain and wind textures are synthesized locally with Web Audio filtered noise; no audio downloads, samples, licensing dependencies, or network requests are involved. Rain has a hiss with soft wind modulation, breezes use slowly varying wind, snow uses faint wind, and clear skies/fog stay quiet.

Audio starts after user interaction, with **Enable ambience** available if browser playback needs another gesture. Changing weather and moving indoors adjusts gains smoothly. Indoor ambience is quieter and low-pass filtered. Leaving the room view, opening its editor, or hiding the app suspends the audio context; unmounting releases its sources and context. Shelter decisions still use the actual current weather rather than the fading visual layer.

### Winter scenery

Winter adds map-aligned snow caps to roof ridges, awnings, benches, shrubs, and selected path edges across Manaverse Street, Town Square, Second Street, and the park. These SVG surface accents sit over the existing artwork; buildings, character positions, walkable routes, and collisions are unchanged. Masks use the shared doorway coordinates to keep entry/exit approaches clear. The scenery remains behind characters and decorations and does not intercept input.

Snow caps remain throughout the town’s winter season, including clear days. The manual **Snow** override also previews winter scenery outside winter for testing. **Phone → Weather → Seasonal scenery** controls the landscape accents separately from falling weather effects and ambience. The preference persists with room saves/backups. Season changes fade the overlays; reduced-motion preferences switch without animation.

### Autumn scenery

Autumn adds warm foliage and stable fallen-leaf piles beside paths and along selected roof edges on all four outdoor maps. Feathered masks recolor the existing foliage artwork, preserving its detail. The overlays share winter’s doorway clearance masks and leave navigation unchanged. Breeze weather still supplies the moving leaves independently.

All seasonal scenery follows the town calendar and the Seasonal scenery preference. The manual Snow preview takes precedence over other seasons.

### Spring scenery

Spring adds pastel flower clusters in existing planters and planted borders on all four outdoor maps. Stable placements do not change on refresh or weather checks. Flowers use the same doorway masks, lighting, visibility preference, and season transitions as the other scenery. Paths, collisions, and decorations remain unchanged. In November, the June–August winter calendar gives a spring preview; restore the preferred calendar afterwards.

### Summer scenery

Summer uses larger eight-petal golden, apricot, cream, and coral daisies in the same established planted borders across all outdoor maps. Spring and summer share a flower renderer and doorway masks. Each season selects only its own scenery; the Snow test override selects winter. Summer follows June–August in the default northern calendar and December–February in the southern calendar. No scenery changes navigation or creates new obstacles. Seasonal scenery, lighting, and reduced-motion preferences apply as with the other seasons.

**Temporary testing:** Phone → Weather → Scenery preview selects Automatic, Spring, Summer, Autumn, or Winter without changing the clock, actual weather, schedules, shelter behavior, or season-based outfits. Explicit scenery previews take precedence over the Snow test override. Seasonal scenery must be enabled. Choose Automatic to return to normal selection. The preview is session-only and is excluded from saved settings and backups; reopening the app resets it.

### Phone quiet hours and visit wording

Automatic phone invitations, AI text generation/publication, and replies pause during the shared 22:00–06:00 sleep window in the town timezone. Mana’s daytime sleep also pauses messaging. Pending drafts and replies remain available after waking; a reply timer or AI request finishing across bedtime cannot publish overnight. This also applies when Mana skips bedtime, since her contacts still sleep. Invitation prompts and validation distinguish a proposed visit from a recorded completed visit; an invitation cannot claim someone already stopped by.

### Occasional weather reactions

Mana and registered residents share a single weather-reaction controller across all maps. After a 30-second warmup, it may request one short line from the character’s AI about the actual weather, or visible seasonal scenery on clear outdoor days. Only a character recorded in the current map with a visible, awake, unheld sprite is eligible. Lines attach to that existing sprite and follow it while walking. Indoor prompts explicitly distinguish shelter from exposure; seasonal previews are visible scenery, not a changed date. Other characters in the map are not evidence of a shared activity or Aishi being present.

There is at least 90 seconds between reactions town-wide, five minutes per character, and fifteen minutes before that character can react to the same weather/scenery topic again. Changing maps does not reset these cooldowns. Existing conversations, activity speech, invitations, editing, hidden views, model unavailability, and the 22:00–06:00 sleep window suppress new reactions. Pending lines are discarded when location, weather, activity, or eligibility changes. Existing six-second speech-bubble timing applies. Weather reactions are observations, not recorded activities or memories, and do not change schedules, routing, shelter behavior, or saved data. The earlier uncapped immediate Mana weather-change reaction is replaced by this controller.

### Memory-supported free-time preferences

Mana, Luna, and Lyra now use gentle activity weights inside existing free-time opportunities. Default interests favor Mana’s ideas/games, Luna’s sketching, and Lyra’s reading. Other supported activities remain possible, and immediately repeating the same activity is less likely. Mana’s “Tinkering and ideas” preference supports thinking at her home workstation; the scheduled workshop visit still controls actual workshop tinkering. Resident goals add a modest weight alongside preferences. Sleep, before-bed routines, shared activities, appointments, destinations, door approaches, and movement remain under their existing controllers. A preference update does not interrupt a current walk or activity.

An occasional background AI request may suggest up to two liked activities and one less-frequent activity, citing one to three supplied core memories by index. Unknown activity ids, conflicting likes/dislikes, missing evidence, and malformed responses are rejected. Mana’s inputs come from her existing app memories tagged mana/shared, with pinned/high-importance memories first; user-only facts are excluded. Residents use their own core-memory fields. Requests share the existing scene-task lease, pause overnight/while hidden/editing, and run at most one candidate per 90-second opportunity. Unsupported suggestions wait six hours before retrying unchanged memories; supported preferences are revisited after 24 hours or when their supporting memories disappear. Results generated against changed/forgotten memories, aborted requests, or newly sleeping characters are discarded.

Preferences persist in room saves and backups. Each use checks that the supporting memory text is still present; forgetting that source immediately removes its influence and displayed reason, falling back to usual interests. Preferences are observations about choices, not completed activities or newly invented core memories. Character speech can reference a current supported preference only when relevant, without claiming it was acted on. **Phone → Plans → Free-time preferences** shows each character’s current interests and any AI explanation.

### Repeating Mana home activities

Mana’s planned stays in her bedroom and living space now allow repeated activities rather than one action per schedule slot. Bedroom free time uses the existing room activities and preference/energy weights. The living space chooses among watering, reading, and beanbag rest, restricted to furniture available there. The choice stays fixed for a cycle so ordinary rendering does not reroll her destination. She walks to the appropriate furniture before starting the existing activity animation and records completion normally.

After a home activity, the persisted cooldown now gives a 30-second quiet break. Its new timestamp opens the next cycle within the same routine slot. Scheduled departures, bedtime, visitors, shared activities, and the existing movement controllers keep priority; being physically at home while due elsewhere does not start a new activity. Home activities also work during a planned weather-shelter stay. An interrupted living activity can be chosen again after the interruption ends. These changes replace the bedroom’s evening-only single-action gate and the living space’s single watering-per-slot gate; they do not restore the old random roaming loop.

### Small optional favors for Aishi

During an actual available shared activity, a nearby, stationary Aishi can receive an AI-written optional request: choose a focus for Luna’s pond sketch, give Lyra reading-pace feedback, or suggest a simple/playful direction for Mana’s workbench idea. Requests use the existing bounded invitation writer and model lease. They can happen without past shared memories; a past activity is supplied only when an actual matching shared-memory record exists. Mana must physically reach the workbench before offering tinkering or a favor there.

After a 45-second session warmup, eligibility is checked every 15 seconds, with at most one favor attempt per 20 minutes. Ordinary Aishi invitations are suppressed during that cooldown to avoid back-to-back requests. A favor needs the actual available activity, host sprite, awake/daytime status, same map, and a nearby avatar. Walking, being far away, an open conversation, a held/asleep host, competing gatherings/meetups, or an unavailable model prevent new offers. Delayed AI results are rejected when the host/activity, avatar position, or cited memory is no longer valid.

Help uses Aishi’s existing join-and-walk path; answer buttons appear only after arrival. If Aishi already stands exactly at the shared activity point, no zero-length walk is needed. Not now/Skip, leaving, sleep, or the host’s normal departure can end the request without a failure record or penalty. Offers expire after one minute, with up to two minutes for an accepted interaction. Requests do not extend NPC schedules or hold them in place. Clicking Leave activity also dismisses the favor.

Only a supplied answer chosen after arrival records a Small favor event and shared memory. It records the actual opinion, never a finished book, sketch, game, gift, or project. Completion is guarded against duplicate clicks. The character may give one AI-written acknowledgment. Pending favors are session-only; completed answers use the existing durable Home Stories/shared-memory history. Normal shared-activity completion remains separate.

### Friendship habits

Optional visits and autonomous meetups now use gentle weights derived from retained shared-memory records. Recorded meetings are deduplicated across the reciprocal memories of both characters. Future records, cancelled/declined meetings, invitations/requests and visits while Mana slept do not count. Familiarity is bounded: repeated completions in one six-hour session do not keep increasing its effect, and the total bonus is capped at 65% of neutral weight. Every eligible pair retains a positive choice weight. A meeting within the last 30 minutes temporarily lowers that pair’s weight to encourage other company; absence does not create a dislike or relationship penalty.

The existing autonomous Mana/resident and Luna/Lyra meetup opportunities sample eligible pairs using these weights. Home-visit contact choices use the same shared-history weighting. Weather, quiet hours, work, visits, events, availability gates, AI acceptance, cooldowns, and the existing door-to-door travel controllers remain authoritative. A proposed invitation does not create a shared memory or increase familiarity; actual completion must still come through the normal activity flow. No additional background model requests are introduced.

Characters’ AI dialogue and invitation prompts receive a bounded factual summary of their OWN remembered shared experiences. Another character’s memory is not injected as the speaker’s private recollection. These summaries do not imply affection levels, exclusivity, dislikes, promises, automatic acceptance, or current presence. Phone → Plans has a collapsible Friendship habits section listing remembered shared moments and activity types, including completed moments with Aishi. Habits are derived rather than separately saved, so they follow shared-memory saves, backups and forgetting; removing the last retained evidence for a pair restores neutral weights.

### Evening wind-down

From 21:45 until 22:00 in the configured town timezone, characters finish their current activity and choose quieter behavior at home. Mana walks to her desk for a twelve-second tidy, Luna puts away her sketchbook at her desk, and Lyra puts her bottles away at their existing activity positions. Existing poses and walking routes are reused. Tidy-ups are not credited as reading/sketching goal progress or fabricated completed creative work. Only actual tidy completion saves that character’s evening date and records a solo Evening wind-down event. Reopening does not replay a completed tidy or goodnight, and opening after bedtime does not backfill missed actions.

Afterward, Mana chooses reading, the window, or a memory rather than starting games; she leaves the final two minutes quiet rather than starting a long session. Luna settles by her window and Lyra reads quietly. If visible and the AI is available, each character may give a short grounded winding-down thought or goodnight after their tidy. It does not claim Aishi is present, that anyone is already asleep, or that a phone message was sent. A line from an unseen room is not replayed later.

New home/story invitations, autonomous social invitations, and new small favors pause during wind-down. Accepted shared activities may finish, with the normal bedtime rules remaining in charge. These are activity changes within existing home stays, not new destinations or teleports. At the existing 22:00 bedtime, usual walking-to-bed and Lyra’s upstairs routing continue. Pet Bot still returns through the existing home route and charges at its original spot when Mana sleeps. Scenery previews do not change the clock or trigger wind-down. Per-character completed dates persist with room saves and backups.

### Town Sketchbook (phone)

Phone → Town Sketchbook opens a daily keepsake grid with place-art covers, character portraits, and small vector doodles. Opening a day shows its recorded moments, participants, local times, and original event text. Character filtering and text search work on both the grid and the day page. The phone Back button returns a day page to the grid. View-place buttons use the existing map/view callback and normal Aishi travel behavior.

Pages derive from retained Manaverse event history and shared memories, including shared sketches/reading, visits, small-favor answers, workshop trinkets, photo-board keepsakes, and evening wind-downs. Reciprocal memories are merged by their original shared-event id; an event-log copy and its corresponding shared memories become one moment. Event text is preferred when both sources exist. Group participants come from structured shared-memory metadata or known completed-action types, not names mentioned in quotes. Proposals, cancelled/declined activities, future-dated entries, unrelated background actions, and sleeping-visit followups do not become sketchbook moments. Calendar grouping and timestamps follow the configured town timezone.

The book is read-only and uses existing saved history, saves/backups and existing location artwork. It does not create additional event copies, trigger image/model jobs, invent illustrated scenes, change core memories, or alter character schedules. It is a separate town keepsake view from Mana’s scheduled imaginative-drawing workspace. Deleting/pruning a source record removes its sketchbook copy when no corresponding retained record remains; another retained event or shared-memory copy can still supply that moment.

### While you were away and offline routines

The first launch of this version establishes a separate Manaverse checkpoint. After at least five minutes away on a later launch, a pure return reconciliation updates the current routine snapshot before the scene is displayed. A small “While you were away” summary appears above the room; Got it dismisses that banner, while both phones retain the latest report in Plans. Reports use the town timezone, state their update timestamp, and describe current routine assignments rather than claiming unobserved activities happened.

Mana resumes at the current scheduled location, respecting shelter and skip-bedtime settings. Luna and Lyra resume their current home/outing routine; nighttime restoration uses their established sleep poses and does not replay Luna's pre-bed stargazing. The initialization uses shared map entry points and current furniture placement; it never replaces live walking/door rules or creates a travel-completion record. Pet Bot starts at home with its existing roaming/charging controller, without permission to follow Mana outside.

Scheduled night rest can grant Mana a bounded energy allowance: up to 35 points for eight scheduled rest hours, capped at 100 total energy. Calculation inspects at most the last seven days and never credits more than eight hours; skipped nights are excluded. No offline energy loss, skills, money, friendship gain, chores, work sessions or project creations are awarded. A timezone change skips the rest allowance. First launch, short gaps and backwards/future-clock checkpoints do not apply catch-up rewards. Repeating a refresh after the checkpoint advances cannot apply the same allowance twice.

Interrupted or overdue character gatherings are marked cancelled/missed, with future accepted plans preserved. Old pending visits more than 30 minutes overdue gain an expired status on the original record; no character cancellation dialogue is invented, and undelivered expired drafts are not sent on reopening. Previously invited pond-sketch plans defer rather than restart. Existing histories, read markers, shared/core memories, guestbook attendance and project evidence remain intact. Live current-time attendance or activities may resume normally after reopening.

The dedicated `mana.manaverse-return.v1` checkpoint/report key is whitelisted in the desktop store and included in backups, with an empty baseline for older backup files. A one-minute foreground heartbeat, visibility/page-hide handlers and a checkpoint before the desktop close flush keep it current; crashes may fall back to the last heartbeat. Reconciliation commits the updated room before advancing the checkpoint. These startup changes do not fast-forward a running scene or fabricate past social events. Live close/reopen, backup-restore and day/night acceptance still need an in-app check.

### Character-organized gatherings

The first version supports one host and one invited friend: park sketching, a small park reading circle, or a café catch-up for pairs involving Mana. Luna and Lyra use their existing park group route; Mana pairs use the existing park/café meetup flow. Larger groups and new venues are not added in this increment.

While the town is open, visible and awake, a shared-model task checks every five minutes for an organizing opportunity. Existing work/visits/events/activities and rest/quiet intentions can block a new proposal. Familiarity influences the eligible pair, and the host AI chooses only from supplied time/activity slots, or waits. The invited friend's AI separately accepts or declines. Only a valid acceptance persists a plan and its invitation/reply; a decline or invalid response produces no posted gathering. Attempts have a saved six-hour cooldown, with at most one accepted plan created per town day and one outstanding plan at a time.

Slots are at least 30 minutes ahead, within the next 48 hours, last 30 minutes, and fit the town timezone's 10:00–20:00 window. Mana's office/workshop blocks and calendar events are excluded across the whole interval, including short events. A new conflict after acceptance cancels the plan. The 15 minutes before an accepted plan pause new spontaneous social offers; user-initiated interactions and already accepted plans retain priority. Once due, existing movement controllers walk the participants independently. Busy participants may start within ten minutes; otherwise the plan is marked missed. Outdoor shelter cancels due park plans, while future plans are not cancelled merely because it is raining now.

Character gatherings are one-time ISO-dated records in room saves/backups, separate from recurring custom town events. Town Hall Notices and phone Plans list them, and calendar date cells/details show the dated plans without turning them into annual occurrences. The list keeps the last 12 records visible. The host/guest AI context knows its own agreed plans and status but cannot equate an agreement or journey with arrival/completion.

Only a matching real shared-activity completion with both participants marks the plan completed; normal shared memories and project progress remain in the existing activity flow. Missed, stopped, weather-cancelled or reopened journeys never invent attendance. A loaded in-progress journey is marked interrupted instead of restarting; future accepted plans remain scheduled. Closed-app or hidden-view time never backfills a gathering. Live planning, walking, interruption and date-view acceptance still need an in-app check.

### Pair-specific friendship habits

Each pair's retained completed shared memories can now suggest familiar activities: sketching, reading, quiet company, café breaks, workbench time or stargazing. Activity habits count separated sessions at least six hours apart, deduplicate reciprocal records, and need at least two sessions before they influence preference. Dialogue about a project, cancelled/declined invitations and future records cannot establish an activity habit. Generic park meetings use their recorded completed outcome; unrelated conversation text is not scanned into a claimed activity.

A bounded weight gently favors familiar activities among supplied, available choices; every alternative remains possible and very recent repetition gets less weight. Existing AI invitation choices can be reordered as suggestions, preserving all original choice objects and evidence. The AI may choose another option or decline. Project requirements, rest/quiet intentions, shelter, accepted plans and schedules keep their priority. No extra model timer, new destination, teleport or autonomous gift is introduced.

After two days apart, known friends receive a small catch-up weighting, capped at 12% after seven days. No prior history means no catch-up boost. This never creates a debt, inferred loneliness, affection score, automatic acceptance or a reason to interrupt work/sleep. In Mana's existing home visits, repeated quiet company gently raises the chance of another quiet break from 50% to at most 65%; conversations remain possible and visit routes/durations stay unchanged.

Phone Plans → Friendship habits shows often-shared activities, separated-session counts, the last recorded shared date in the town timezone, and a neutral catch-up opportunity. Dialogue context exposes only the speaker's own surviving records, not another character's private copy. All habits are derived on demand from existing memory storage and disappear when the supporting history is forgotten; save and backup schemas are unchanged.

### Personal free-time choices

Mana, Luna and Lyra can choose a session-only direction for their next free-time opportunities: project time, friends, a quiet break or rest. A shared-lease AI task checks every two minutes and attempts at most one decision per character per 30 minutes. It runs only in an active, awake town, outside wind-down, without an event, accepted visit/hangout, pending visit request or town travel. Decisions are requested while the character is free at home. Existing memory-supported activity preferences and personality supply the fallback when the model is unavailable or declines.

Context contains only that character's core facts, their own recent shared-memory records and recorded project sessions from the last 48 hours, their unfinished daily project step, and Mana's current energy when available. The model selects a bounded mode and a brief first-person reason, with optional indexes for supporting evidence. Unsupported project choices and invalid outputs are dropped. Interrupted requests or changed/forgotten sources cannot install late decisions. Source-dependent decisions stop applying when their evidence is removed. A choice is neither an activity completion nor a durable memory; nothing is backfilled on restart.

At the next normal home activity boundary, the choice gently changes weights among supported activities. Rest favors short pauses; quiet favors reading/reflection/window time. Project time boosts an available matching solo project activity, and the usual daily-session limit stops further project preference after today's work. A workshop goal does not count home thinking as workshop progress. Existing walk targets, schedules, shelter and bedtime remain authoritative, and living-space choices stay fixed during a current activity cycle.

Quiet and rest pause new optional visit requests, autonomous town meetups and character-initiated invitations to Aishi. They do not cancel an accepted plan or prevent Aishi from initiating an interaction. Friends/project intentions can inform the existing AI invitation text; they do not force a new outing or acceptance. Quiet company remains available through existing shared activities and small favors. Phone Plans → Free-time preferences shows a temporary “For now” label and reason, explicitly described as an intention. Richer independent planning and destination choice remain future work.

### Little ongoing projects

New projects finishing with complete session evidence queue a small digital page. The existing shared model writes a short title and one to four original lines and chooses an allowed illustration design: nature sketch cards for Luna, reading reflections or an imagined bottle catalogue for Lyra, and digital trinket designs for Mana. Trusted vector shapes provide the simple illustration; this is not image-model artwork, a sourced book summary, a physical gift, a working mechanism, or a game.

Creation runs only while the town is active, awake, and the shared AI lease is free. It does not change movement or schedules. Busy, invalid or failed attempts retain a pending status and retry no more than every 30 minutes per project during the current session. Abort, changed evidence, or removed projects cannot save a late result. A successful page is bound to the project and actual session IDs, saved once, restored/validated with room backups, and never regenerated on load. Older completed projects retain their original session mementos without automatic backfill.

Saved pages appear in Little Projects, the Keepsake Album, and the home display dialog. Export creation saves a standalone SVG in `exports/town-creations` in the desktop app (download in browser preview). Exporting allows the user to share the image; it is not an in-world delivery or an automatic message. Owners may describe their saved page through existing project dialogue. Other residents learn through actual dialogue, never through global artifact knowledge. The completion history records a saved digital page only after persistence.

The phone's Little Projects app opens a character grid, then a separate project page. Aishi can choose a supported project, or the character can choose through the existing AI goal system. Projects reuse personal goals and their saved evidence rather than introducing a second progress store.

Only completed matching activities advance a project, at most once per project per town day in the configured timezone. Existing schedules, routes, visits and bedtime remain authoritative. New sessions retain their actual action and timestamp; older saved evidence stays valid without invented historical dates. Completed projects have a 24-hour pause before another can start.

Progress milestones enter the Town Sketchbook through the existing activity recorder. Loading a save does not generate milestones. The AI receives recorded progress and the next session in its existing context; a completed session is not proof that a generated illustration, book or playable game exists.

Project finishing touches: a newly completed project can trigger one short AI speech bubble when Aishi is in the scene with its owner. It uses the saved completion record, does not replay from loaded goals, and expires or cancels when leaving the view. Existing ambient activity bubbles yield while this completion bubble is shown. The completion bubble still describes the work sessions, not a creation that has not been saved yet. The existing 24-hour project break remains in effect.

### Remembering shared moments in conversation

Completed shared activities already create reciprocal memories automatically. Street and park encounters, café greetings and home visits may now offer one relevant past memory to the existing AI line request. Explicit scene partner IDs keep selection tied to the friend present. Selection is occasional (25%), excludes moments under 30 minutes old or over 30 days old, spaces a pair by six hours and the same owner's memory by 24 hours. A successful line stores the offered timestamp; it does not assert that the AI mentioned the memory, or turn its reply into a new memory. Cancelled, empty and rejected lines do not consume the spacing. Saves retain newer recall spacing across stale scene snapshots without restoring deleted memories. No additional AI timer is introduced.

### Quiet companionship

Half of beanbag meetings may become a quiet break instead of an exchanged conversation. Both characters must reach their usual meeting positions; one optional short AI remark is followed by silence. The shared break completes after 12 seconds together. Departure, sleep, or an interrupted meeting cancels its completion timer. A completed break saves a quiet-company visit fact and reciprocal shared memories, and appears in the Town Sketchbook without a phone follow-up or project progress. Park reading keeps its existing travel and completion rules but omits the second spoken turn, leaving the rest of the session quiet. These changes reuse existing visits and reading sessions rather than adding autonomous timers or changing schedules.

### Picking up a project later

Existing paired encounters can occasionally ask about a friend's little project instead of recalling a general shared moment. Eligibility requires a reciprocal shared memory of matching work, recorded within a minute of a real project session; characters are not given knowledge of unrelated solo projects. Completed projects remain eligible for seven days. The existing shared-memory selection and saved spacing apply, with no extra AI request or timer. Quiet breaks, park reading and goodbyes do not start project follow-ups. If an AI line actually asks a question, the reciprocal turn can answer it using the current saved project progress; that short-lived turn expires after two minutes and is not stored as a new memory. Project progress and schedules are unchanged.

### Personal touches at home

Each existing home keepsake spot displays its owner's latest completed personal project, derived from saved goals rather than copied into another save field. Incomplete or future completions do not qualify. The original activity keepsake remains saved and is used when there is no completed project. Sketch, notes and trinket icons remain symbolic display markers. Selecting one shows the project, owner and completion timestamp, plus a saved digital creation when present. Older projects remain session mementos. When the owner is home and awake, the existing scene voice may supply a short reflection on demand. The display reflection does not add a background model loop, invented participant list, furniture collision or new placement; digital page generation uses the separate shared-lease task described above. Mana's display continues following her editable bedroom desk.

### Small favors: quiet company and open-ended offers

Small favors extend the existing optional sketch-focus, reading-pace and workbench-choice requests. Lyra can also ask Aishi for quiet reading company. The AI chooses between supported reading requests or declines to ask; it cannot invent tasks or rewards. A matching active personal project may ground an opinion request, without implying completion. Offers and accepted answers have no countdown: they remain valid only while the original activity and nearby characters are still available. The speech bubble fades normally while the panel remains usable.

Quiet company uses the normal join route and animation. Completion needs twelve seconds at the shared reading spot; cancellation, departure, sleep, a missing host or leaving the shared activity cancels its timer. Only a completed break records the favor and reciprocal memory. It has no answer choices or claimed book contents. The existing twenty-minute offer spacing and evening/sleep rules still apply. Joining an activity at its exact existing spot now starts directly instead of rejecting a zero-length walk.

### Character birthdays

In Town Hall's annual calendar, select a date, choose a character birthday under Event type, and save. Each character has one birthday event; saving a different date or time replaces it. Default celebrations are 16:00–16:30, with at most one hour between 08:00 and 21:00. Dates repeat yearly; February 29 birthdays occur on February 28 in non-leap years. No birthday dates or ages are invented.

Birthdays use the existing Town Square event gathering and route system. Weather shelter and existing travel rules remain authoritative. Shared birthday memories require the birthday owner and friend to actually be present together, independently of model availability. The existing shared-memory IDs deduplicate each pair and date. Birthday wishes use existing AI scene bubbles, one speaker at a time, only while both characters are present; the birthday owner can thank the company. No gifts, cake, age, or absent attendees are invented. Successful wishes are stored with the event's guestbook occurrence so reopening does not replay them. Failed/cancelled generation does not mark a wish as sent. Aishi may walk into the square normally; no participation is required. Wishes are visible when viewing the square, and completed celebrations remain in the guestbook and shared moments in the Town Sketchbook.

### Birthday cards at home

The existing single home display spot can show a birthday card after a completed birthday celebration. Guestbook occurrences now retain the guests who were actually present at the same time as the birthday owner; separate arrivals alone do not establish shared company. This survives saves and does not depend on AI availability. Older occurrences with a recorded friend's successful wish can also supply evidence of company.

The card is derived from the saved celebration, showing its calendar date and recorded company, with a short optional AI reflection when its owner is home and awake. It is a symbolic keepsake, not a claim that anyone made, wrote or delivered a physical gift. The latest completed birthday or project takes the existing spot; original activity keepsakes and prior project/guestbook records remain saved. No furniture, collision area, background generation or new save store is added.

### Keepsake Album

The phone's Keepsake Album opens with a character grid. Selecting a character opens a separate page with dated expandable entries and filters for birthday cards, completed projects and activity mementos. Back returns to the character grid. The album uses retained completed project records, eligible birthday guestbook occurrences, current saved activity keepsakes and completed moments already curated by the Town Sketchbook. Reciprocal activity memories are merged and matching mementos deduplicated. Future or unfinished records do not create keepsakes.

This is a read-only view of saved records, not a second archive store. The later long-term history update removes the former retention limits; it cannot recover history already removed by an older version. The home display remains a single latest memento. Opening album entries does not call the AI, generate images, modify memory, or record new activities.

### Recent-feature polish

Phone detail pages keep their parent navigation (album → character, projects → character, sketchbook → day) and reset non-message page scroll when switching pages or characters. Heading focus avoids scrolling the underlying room. Tab and Shift+Tab stay within visible, enabled phone controls; Escape still closes and restores the launcher. Phone headers, app labels and project choices wrap within smaller widths. Album empty states distinguish an empty character album from a category with no matches.

Speech priority now covers birthdays, project completions and favors as well as older ambient bubbles; phone overlays and open character chats suppress competing scene bubbles visually. Birthday attempts that find the AI busy can retry after two minutes through existing scene updates, while saved successful wishes are still excluded. No new AI loop or feature is added. Regression coverage includes recent phone back paths, focus wrapping and failed/successful birthday turn behavior.

### Bundled artwork: lossless WebP

Bundled room artwork, sprite frames and avatar layers now use WebP. The migration converted 135 PNGs (76,871,469 bytes) into lossless WebP (51,385,826 bytes), saving 25,485,643 bytes (33.15%). Five existing WebP assets were retained. Bundled image content now totals 140 WebPs and 53,706,492 bytes; the largest individual image is under 3 MB.

Every converted file was decoded and compared against the original in RGBA, including invisible RGB and alpha pixels. Dimensions and all sprite frame counts were preserved. Source images had no ICC/gamma/EXIF metadata to migrate. The conversion manifest records original/output hashes, dimensions, pixel hashes and sizes. `python scripts/convert_bundled_webp.py --verify` checks the converted files. Original backups are only needed for the separate source-removal step; user data, exports, generated artwork, models, native Windows icons and PNG editor/test fixture contracts are outside its input roots.

Frontend URLs and dynamic frame URLs were updated. Hair generation accepts both bundled WebP layers and legacy PNG avatar folders, and native generation still receives PNG snapshots produced by the existing canvas boundary. Avatar resource tests require the new WebP layer names. The image worker's default garment guide supports either format. No format-wide replacement was applied to generated PNG outputs or private saved artwork.

Git now includes `public/` and `assets/avatar/`. Personal voice/training material, `data/`, `exports/`, model weights, build output and migration scratch files remain ignored. The conversion work does not push a commit or upload personal files. Existing PNG copies in generated avatar resources were verified against the migration manifest and removed to prevent shipping both formats. App icons remain in native PNG/ICO formats required by the desktop tooling.

### Long-term town history

Shared activity memories and completed personal projects are no longer truncated at 64 memories, nine completed goals, or the last 24 goal inputs. Recorded events continue beyond the former 500-record stop instead of refusing new entries. Existing record IDs, data validation, deduplication, explicit forgetting/deletion and save/backup formats remain authoritative. This preserves surviving history and future records; it does not manufacture already-deleted older memories or backfill activities from the clock. Core fact memory limits remain intentional and separate.

The event-history drawer loads 100 entries at a time, the Keepsake Album and Sketchbook grids load 30 at a time, and phone shared-memory/Story views load 40 at a time. Load-more buttons expose older records without rendering the entire history. The AI continues receiving bounded relevant selections (for example, five shared memories and two project summaries), not the full archive. Regression coverage uses 180 shared memories, 40 completed projects and 701 events through validation and JSON backup restoration, and checks preserved deletion and bounded prompt context.

### Full-proportion diary identity portraits

Luna, Lyra and Aishi have separate 1024×1536 full-body cel-shaded anime reference portraits under `public/companion-room/portraits/`, saved as lossless WebP with generated alpha preserved. They retain their established hair, eyes, outfits and accessories with adult proportions. `townPortraits.ts` is the canonical reference catalogue; phone contact, memory, project and keepsake character grids use the new guest portraits. In-world movement sprites and map markers remain separate.

Mana has no replacement portrait. Diary references still prepare her current full-body avatar and equipped outfit through the existing `prepareAvatarReference` path. Solo Mana references return that prepared image unchanged; group composites add only the named guests' full portraits, without the old chibi crop rectangles or sprite-sheet frames. Diary prompts request cel shading while preserving each reference's own proportions. Mana retains her current avatar's compact proportions; the guests retain their full-body reference proportions. Existing diary illustrations are not regenerated automatically. The unused generated Mana image was removed from bundled assets per the user's correction.

### Calendar management

Selecting a calendar date lists its scheduled events. Custom events and character birthdays have Edit and Delete controls; built-in town traditions are read-only. Edit loads the saved event into the same form, with month/day controls for moving its annual date, title changes for custom events and time changes for either type. Saving retains the original event ID. Birthday identity and title remain fixed to the chosen character, with waking-hour/one-hour limits and the existing February 29 fallback. Cancel editing restores the original selected date without saving.

Delete uses an inline Remove event / Keep event confirmation and removes that custom annual recurrence from room state. Past guestbook attendance, birthday cards, project records and shared memories are untouched. Updates use the existing calendar state, so active gatherings respond through the existing route controllers rather than a new travel path. No additional AI requests or personal-data store is introduced. Changes persist with ordinary room saves and backups.

### Weekly routine variations

The town's configured local calendar date selects deterministic weekday/weekend routines; no daily AI planning call or random rescheduling is introduced. Mana keeps ordinary office/café/workshop days on Tuesday, Thursday and Friday, with home afternoons on Monday and Wednesday. Weekends replace office hours with home and park time; Saturday includes a living-space afternoon, while Sunday has a quieter home evening.

Luna keeps park mornings but stays home on Tuesday/Wednesday afternoons. Saturday adds a later park start, café break and library visit; Sunday has one park outing. Lyra has quieter library afternoons on Monday/Wednesday, park then café outings on Saturday, and a single late-morning café break on Sunday. Existing home activities fill the remaining home stays. Sleep/wind-down times are unchanged.

Outing keys include date, starting time and destination so separate visits to one place are distinct. Today/Map next-stop previews use the same dated schedules, including the following day's pattern. Weather shelter, actual accepted visits, gatherings, birthdays and bedtime continue through their existing priority gates and shared door-to-door movement controllers; weekly variations do not create teleports or extra memories. Tests cover all seven days, sorted/non-overlapping slots, weekend previews, boundaries and night overrides.

### Aishi-led hangouts
In Dive in mode, walk near an awake character to invite them to a park break, reading by the pond, or a café break. Their AI can accept or decline. Accepted invitations guide Aishi and the invited character through their own normal walking routes and shared doors. The activity waits for both to arrive; only a completed shared break enters their memories, sketchbook, and relevant personal goals. Cancelled invitations, late replies, and interrupted activities create no completed memories. Bedtime, evening wind-down, town gatherings, and sheltering take priority.

### Daily intentions
The phone's Today and Plans pages show a small daily step from each character's existing ongoing project, including their saved reason. These are views of the same project records, not a separate planner or schedule. A real matching completed session marks the step done for the local calendar day. Unfinished steps carry forward; finishing a daily step does not finish a multi-session project. No missed-day sessions, memories, or artifacts are invented. Dialogue receives this state and may mention it when relevant, without extra AI requests. Existing schedules and project activity preferences remain in charge.

### Friends noticing project progress
Existing cross-path conversations can gently acknowledge a witnessed project session or congratulate the owner after a witnessed final session. Older witnesses are not given the project's current totals. An actual owner reply is retained only in the listening friend's shared memories, as remembered dialogue rather than proof of work. Later conversations can refer to that news without assuming subsequent progress. These use the existing shared-moment probability, pair cooldown, and quiet-scene exclusions. Project news never advances sessions or creates artifacts. The scene synchronizes saved news before its next state save.

### Nearby characters inviting Aishi
In Dive in mode, awake nearby characters with free time may use the AI to offer a park break, reading by the pond, or a café break. A speech bubble and invitation card provide Accept and Not now. Acceptance uses the existing independent hangout routes and completion checks. Unanswered invitations expire after 45 seconds or when Aishi walks away; bedtime, wind-down, shelter, work, visits, and existing activities take priority. A 30-minute saved cooldown applies to proposal attempts, including an AI decision not to invite, and survives reopening. Invitations and declines do not create shared activity memories.

### Aishi's phone
Dive in opens Aishi's phone; watching Mana opens hers. Aishi has a separate saved inbox and read markers, with Mana, Luna, and Lyra as contacts. Text replies use the shared AI model with only that contact's Aishi conversation and grounded context. Diving out cancels a pending reply; the sent message remains available to retry without duplication. Nearby character invitations are copied into Aishi's inbox and can be accepted only while the original offer is still active and nearby. Accepted hangouts appear in My plans; completion appears in Shared moments only through the existing real-activity records. Map, weather, and the town calendar are shared town tools. Mana's phone continues its existing background activity while its private interface is hidden during Dive in. Old saves start with an empty Aishi inbox, and room saves/backups retain both phones separately.

### Characters texting Aishi first
While Aishi is actively exploring, an awake, free character may send an AI-written check-in after an initial 90-second settling period. There is at most one attempt per hour across the town, a four-hour minimum between a character's check-ins, and no repeated check-in from a sender whose previous one is unanswered. Unread messages and recent conversations also pause new attempts. The AI can choose to send nothing, which still uses the saved attempt cooldown. Five minutes without input, a hidden app, diving out, bedtime/wind-down, travel, work, gatherings, visits, or active hangouts prevent delivery. No catch-up queue runs on reopening. Prompts contain the sender's current activity and only their own recorded work sessions from the past six hours. These notes update only Aishi's inbox, never activity progress or shared memories.

### Picking up unfinished phone conversations
Aishi's outgoing texts retain a link to the earlier message being answered; the AI's response links back to his text. The default is the latest non-invitation message from that contact, and Reply to this lets Aishi select an older one. The composer and saved thread show the quoted context. Links survive room saves and backups, and validation accepts only earlier messages from the other sender in the same contact thread. Reply prompts include dated recent messages and the selected earlier message even if it fell outside the eight-message context window. Old saves fall back to their actual prior message without inventing a summary. Characters can continue naturally after a time gap or follow a new topic; old invitations never become accepted plans or proof of activity. No reminder task or extra AI request is added.

### Core facts shared in phone chats
After a successful reply to Aishi, clear first-person preferences, work facts, and a current project statement can enter the recipient's existing core-memory store. Extraction reuses the conservative memory-suggestion rules; it never uses the AI's reply, a quoted reply anchor, a check-in, a hypothetical statement, or an invitation as a user fact. Phone chats receive their sender's saved core facts. Mana uses her shared app user-memory store; Luna and Lyra use their existing resident core memories, so in-person conversations use the same facts. Repeated facts are deduplicated; explicit favorite/project updates replace that topic rather than adding conflicting copies. No activity or project progress is recorded from these statements.
Aishi's Memories app opens a character grid and a separate detail page. It shows only facts he shared by phone that still exist in that recipient's memory, with the original source text. Forget removes the fact from that existing store and suppresses re-extraction from the same saved message, including a pending repeated reply. A new explicit statement can be remembered again. Phone provenance is validated against the original Aishi message and retained in room saves/backups. No additional AI extraction call is used.

### Natural uses of personal facts
Existing AI replies can receive one optional, scene-relevant cue from a phone fact the speaker still knows. Food/snack/drink facts can fit a café conversation; reading or drawing interests can fit a library or park conversation; a reported current project can fit a work/project chat. The selector checks the receipt's recipient, forgotten status, and the current live core-memory store, so old provenance cannot restore a removed fact or teach it to another character. Cues are spaced one hour apart per character within the running session. Quick greetings, quiet moments, goodbyes, NPC-only conversations, and scenes not addressing Aishi do not receive cues. Phone replies and direct Manaverse conversations reuse their existing AI call. The model may omit a cue; a preference never becomes an order, gift, purchase, activity, or proof of project progress. No new timer or memory is created.

### Inviting friends from Aishi's phone
Each Messages thread offers a park, pond-reading, or café invitation. It uses the same AI decision and hangout controller as nearby invitations, with a remote audience prompt and authoritative schedule availability. The AI can decline; acceptance is revalidated before a meeting is committed. Both actors then use the shared doors and independent walking routes, and only the existing completed-session callback records a shared activity. The phone stores the actual invitation and AI response separately from core facts.
Unconfirmed requests expire after 90 seconds or on cancellation/diving out. Old pending messages are expired on load; accepted history never resumes a meeting. A confirmed remote plan expires after ten minutes, with expiry shown in My plans. Shelter, bedtime, wind-down, visits, and other active plans retain priority. Generic chat retry cannot turn an old invitation into a meeting. The same base creates nearby and remote hangouts, with unique ids protecting new meetings from stale completion callbacks.


### Character-organized café gatherings

A host can now invite two to four friends to a one-time café gathering (three to five NPCs including the host). The host chooses a supported future time and guest list; every invited friend answers independently through their own model voice. Accepted and declined replies stay separate in the plan. Fewer than two acceptances cancel the proposal. Work shifts, sleep, calendar events and accepted commitments retain priority; Bram cannot leave his café shift to become a guest.

Automatic suggestions alternate group and pair proposals when enough friends are available, sharing the existing gathering task, daily/cooldown limits and model lease. **Suggest a café gathering** is also available in Mana’s Phone → Plans, Aishi’s calendar, and Town Hall’s calendar. This explicit suggestion can retry a declined proposal, but cannot create a second outstanding gathering, override availability, force acceptance, or bypass the shared model lease. Times are at least 30 minutes ahead, within 48 hours, and use the town timezone.

At the agreed time all accepted participants use their existing doorway and walking controllers. The original residents’ café entrance walkers and the workforce walking engine approach five separate reachable positions. There is no party spawn or teleport. Rain does not turn an indoor café plan into an outdoor gathering. Town events, schedule changes, expiry and interrupted/reloaded travel can cancel a plan without granting attendance. After the gathering the normal controllers walk people back to their routines.

The group waits for expected guests during a ten-minute arrival grace period. Then a host and at least two actually present invited friends may continue without missing guests. A continuous visible minute together completes the shared café moment; leaving, moving or changing the participating cohort resets that minute. Hidden or closed-app time never backfills attendance. A few short model-generated conversation turns use the actual present group rather than the invitation list.

While dived in at the café, Aishi can choose **Ask to join**. The host can accept or decline. An accepted request uses the normal café walking route to Aishi’s own spot. His attendance requires actual stationary presence for at least 15 seconds during the group’s shared stay, and he must still be present at completion. Leaving the café or a cancelled request cannot apply a stale acceptance. **Leave the gathering** releases his participation.

Plans and both calendars retain the individual replies and completed attendee list. Cancel gathering stops a planned or running group without adding attendance memories; actors resume their normal walking routines. Only actual attendees receive pairwise shared memories; declined or absent invitees do not. The completion uses a unique gathering event in the Town Sketchbook. Saved groups reuse the existing room/backup format, while old pair plans retain their previous behavior. This is the first café group activity, not arbitrary multi-location events or a closed-app social simulation.


### Community Garden

The park north gate leads to a separate Community Garden with three shared raised beds. This is separate from residential Garden Lane. All characters use the shared gate, floor routes, speed, and weather rules. During existing park free time, a character may choose one short gardening task per day; work, sleep and accepted plans retain priority. Work is credited only after arrival and twelve visible seconds at the bed.

Dive in as Aishi, select a bed, then plant strawberries, carrots or lavender, water, tend, or gather mature plants. Aishi walks to the selected bed before working. Completed care appears in the town sketchbook; only actual recently participating gardeners receive shared memories. The harvest counter is a lifetime ledger; each newly gathered crop also creates a carried basket for sharing.

Saved plants grow across calendar days, with automatic seasonal weather and slower dry-weather growth. Winter pauses strawberries and carrots; lavender grows slowly. Southern seasons are supported. Scenery previews do not affect growth. Reopening advances natural growth only: it never invents NPC labor, harvests or memories. Interrupted work earns nothing.


### Sharing garden harvests

Each newly gathered mature bed creates one carried basket, recording its crop, original planter and collector. Earlier harvest counters do not create retroactive stock. The shelf holds 64 baskets; a full shelf leaves mature crops in the bed. Stock and the latest 64 delivery receipts survive saves and backups.

Open Garden baskets while dived in. Bring food to Bram at the café, or lavender to a friend at home, and choose Offer. Aishi walks beside the recipient before offering. The recipient decides with their AI; NPC collectors can offer when their normal routines bring them alongside a recipient, and both NPCs decide independently. Busy/sleeping/absent/moving characters, interrupted offers and model failures do not consume stock. NPC sharing never reroutes work or sleep.

Only accepted, physically verified handoffs consume a basket and record a shared memory for the giver and recipient. The original planter stays named as provenance without gaining attendance credit. Lavender accepted at home has a small vase display (Mana uses her current desk). Café receipts describe supplies, not invented meals or recipes. No sharing is simulated during offline catch-up.

Garden plants and selection outlines use individually measured wood/soil polygons from the illustrated background. All nine planting points project onto each soil surface, with roots and shadows inset from the front boards at every growth stage and zoom.


### Garden café specials

Bram can prepare garden strawberry compote or carrot soup using accepted produce deliveries and café water. One basket makes three servings. No purchase, milk, sugar, cream or other ingredient is inferred. Cooking requires Bram to be physically stationary at the café counter and twenty seconds of live, visible-app preparation; stopping early leaves the basket unused. His original work hours and days off still apply, and shared movement takes him to the illustrated counter.

At the café, open Garden café specials. Dive in to ask Bram to prepare an available basket, or choose Take a seat and order from a prepared batch. Aishi walks to the window-table approach first. The AI can decline. NPCs independently choose a serving during existing café breaks, at most once per day. Ordering spends one serving; staying stationary for twenty seconds records a finished meal. Walking away, closing the app or a priority change leaves it unfinished without a finished-meal memory. A served portion is not refunded. Specials are offered only on the day prepared; no cooking, eating, reactions or shared memories are created during offline catch-up.

Bram remembers actual preparation; only diners who finished a portion receive dining credit. A shared meal requires recent completed servings from the same batch, actual continued presence and nearby positions. The planter, collector and cook are named as provenance without being credited as diners. NPC reactions come from their own model after factual completion. Remaining servings, basket use, batch provenance and meal receipts survive saves and backups.


### Noticing nearby changes

Characters can make occasional one-sentence AI observations about the current appearance of a nearby garden bed, a displayed lavender gift, or a prepared café special. A first observation describes the visible state without claiming a change since a previous visit. An empty bed is a change only for a character who previously observed its plants. Visitors see lavender without learning the giver or grower; a participant in the original gift handoff can know the giver and recipient. Seeing a café special never establishes ordering or tasting it.

The character must be in the viewed map, visible in the camera, awake, not dragged, stationary for four seconds and physically close to the subject. The feature waits 45 seconds after starting and ten seconds after entering a map, yields to chats, activities, phone screens and other speech, and shows its bubble for six seconds. Attempts are limited to once every three minutes globally and once every ten minutes per character. Unchanged subjects stay quiet across reloads; visible growth or a genuinely different subject can become eligible later. Stale or failed AI replies do not create observations.

Only bounded perception signatures and cooldowns are stored in townNoticing, including in backups. They do not create activity events, shared experiences, core memories, preferences, orders, gifts or schedule changes. Offline catch-up does not generate observations.


### Diary action scenes and phone portraits

Diary art selects one concrete activity sentence before choosing its cast. Incidental preferences and future wishes in other sentences do not add characters. Compact identity instructions leave room for the action excerpt; garden, sketching, reading, watering, cooking and walking prompts specify engaged hands and appropriate poses. Reference panels establish identity and each character’s proportions, not a standing lineup or the reference background. Mana keeps her current-avatar proportions. Existing illustrations remain intact until Draw another illustration generates a replacement.

Phone contacts, message lists and memory character grids use shared render-only head crops that adapt to the source image dimensions, including Mana and Pet Bot. Full-body reference files and their diary/map uses are unchanged.


Diary cast art now uses separate Qwen Edit Plus image inputs: Picture 1 is always Mana’s unmodified current-avatar snapshot; Pictures 2 and 3 identify the guests. With three guests, only the final two share an unlabeled guest panel. No cast labels are painted into these inputs. The app transports the extra images through bounded native validation to the local image encoder, rather than flattening Mana and guests into a single reference sheet. The prompt sends compact location/crop facts instead of quotable diary sentences to reduce accidental captions. Native changes require restarting Mana before testing a redraw.

### Shared town stories: Winter Lantern Festival

The shared-event registry and bounded saved `sharedTownEvents` state add one-time, dated stories above the annual calendar. The first story defaults to December 21, 18:00–20:00, in the configured town timezone. Before any task is accepted, choose another future date from Town Hall → Notices → Town stories, Mana’s phone → Plans, or Aishi’s phone → Calendar. The calendar marks the actual story date rather than also advertising the old fixed festival date. Choosing a nearby date opens all preparations already due; it does not complete them.

Edda’s model writes an optional invitation to Aishi’s inbox. The invitation is saved once and does not resend on reopening. Individual preparation owners accept or decline through their own model: Edda plans at Town Hall seven days before, Tessa builds frames at the Workshop five days before, Iris paints shades three days before, and Bram prepares refreshments at the café one day before. Frames require the plan; painting requires frames; refreshments require the plan. Accepted tasks use normal character routes, shared doorway points and the existing walking speed. Work and sleep retain priority. A task completes only after its actual owner arrives at the specified work spot and spends forty visible seconds there. Interrupted work resumes from saved agreement without claiming unobserved completion.

Aishi can RSVP or sit it out. While dived in, preparation and festival buttons explicitly request normal travel through each map’s entry and exit, then a walk to the activity spot. Escape cancels pending guided travel. RSVP alone never moves him or credits attendance. At least fifteen seconds of actual presence near the preparation spot credits help when the owner finishes.

Unfinished preparations move the evening to the next day, up to seven postponements; Edda can send an updated AI invitation for the changed date. Ready gatherings use Town Square, or the Coffee Shop when the weather needs shelter. Rain starting during an outdoor gathering moves guests indoors through normal routes and resets the shared-session clock. A cleared sky does not send the group back outside. All target points are checked against actual walkable floors.

Festival completion requires Edda and at least two other characters physically at their assigned spots for forty visible seconds. Before 18:10 it waits for the whole cast, allowing normal travel; afterward it can finish with the people who actually arrived. Aishi receives attendance only after at least fifteen seconds at his spot. The resulting activity, keepsake and shared-memory paths use only the observed attendees. Dialogue receives the factual event stage and actual attendance, not invented visits or automatic core facts. Finished lantern dressing remains for seven calendar days without replaying attendance. Reduced-motion settings disable the lantern sway.

Reopening does not simulate preparations, invite acceptance, shared work or festival attendance. An evening that passed without observed completion is marked missed; a still-current evening can resume with fresh observed time. Saves and room backups retain task agreements, results, RSVP, venue, postponements and final attendees. Other annual events and birthday handling remain on the existing calendar path.
### Friendships changing free time

The existing character gathering organizer can now turn remembered company into a specific one-time free-time plan. After two genuine shared occasions separated by at least six hours, a pair may consider a lunchtime café break; repeated reading or sketching can also suggest doing that activity again. These options draw only from experiences known to the proposing character. Mirrored memory receipts, future records, invitations, phone exchanges and project-news chatter do not manufacture repeated company. No new friendship scores or permanent weekly schedules are created.

The feature considers free half-hour slots within the next 48 hours, with at least 30 minutes of travel lead time. Lunch starts between 11:30 and 13:00; outdoor reading/sketching uses afternoon slots. Only pair/activity combinations already supported by the walking controllers are offered. Work, sleep, town events (including a shared festival’s actual chosen date), existing accepted plans and current weather constrain the options. Quiet and rest intentions block new invitations; accepted commitments retain the existing start behavior.

The host’s model can choose a supplied opportunity or keep the ordinary routine. A guest must accept separately. Pending source removal, a changed schedule, lost availability, cancellation, or stale model replies prevent commitment. The same global proposal cooldown and daily plan limit apply; recent company and recent plans for the same pair leave room for other friendships. Eligible older experiences also appear as temporary factual context for the character’s free-time intention, so catching up can be considered without implying loneliness, neglect, exclusivity or a favorite activity.

Agreed plans save their source memory IDs, the last shared moment and the host’s short reason. Phone calendars, phone Plans and the Town Hall gathering list explain the friendship-inspired choice and offer cancellation. Forgetting its source experiences cancels an unstarted choice; completed history stays historical. Both characters still walk through the normal shared doors and only the existing observed shared-activity completion path grants a new memory. An agreed café break does not imply food was bought, served or eaten.
### Natural visits across the cast

The new home-visit lifecycle extends the original Mana/Luna/Lyra visits without replacing their specialized stories. Every town character can host and visit. Mana receives guests in her Living Space rather than her private bedroom; other hosts use their own public home floor. NPCs consider a visit only while both are physically at their own homes, stationary, awake and socially available, with a free 20-minute window. Work, scheduled outings, wind-down, sleep, accepted gatherings, actual shared festival dates and current weather protect availability. Familiar friendships gently influence pair selection without creating an exclusive friendship or an obligation. Automatic proposals share the existing model lease, wait five minutes between checks, and persist a one-hour attempt cooldown; the same pair leaves 48 hours between offers.

The guest’s own model asks about one supported activity, and the host independently accepts or declines. Quiet company is supported throughout; reading and sketching depend on the home and both characters’ existing animation capabilities. No tea, food, gift, purchase or book contents are invented. The host may optionally compose a phone invitation to Aishi. That invitation never counts as his acceptance or attendance.

Accepted visits hand the two stationary actors from their normal controllers to the existing shared `stepStaff` walking engine. The original controller pauses and its actor is hidden, so there is only one live driver and one rendered character. Real doorway passages, map routes, furniture geometry, movement speed and facing are reused. The host and guest walk to reachable shared spots, then an eight-second welcome precedes one observed minute of reading, sketching or quiet company. Phase-specific speech comes from the actual speaking character’s model and is requested only when both friends are present. Ending or cancelling before arrival turns the guest back without inventing a greeting or a completed meeting.

After the shared minute, an eight-second farewell precedes the return walk. Both return to their exact pre-visit home positions before their own controller resumes, including a host who returns before the guest. The camera, map, phone context, sprite poses and furniture depth follow the live visit actor. Mana’s room editing is disabled while a visit is in progress so furniture cannot invalidate a saved return point. Upcoming commitments end sharing early and reserve five minutes for the return. If rain begins before departure, a guest already inside waits sheltered until it clears or the reserved five-minute return window begins; weather does not turn a short visit into an unplanned overnight stay. The returned host can resume their own routine meanwhile. Closing the app cancels unfinished journeys and never invents sharing or a return home.

Town Hall → Notices, Mana’s phone → Plans, and Aishi’s phone → Calendar list invitations, replies, activities, shared-time completion and return status. “Let friends consider a home visit” requests an optional model decision within the same availability rules. Ending a visit uses a proper goodbye and return route. When dived in, Aishi can accept an actual host invitation and walk over using the same general town-activity travel helper as the festival. A new shared memory and keepsake require the observed minute together; Aishi is included only after at least fifteen seconds at his invited activity spot. Saved records keep shared and returned timestamps separate, so an interrupted return cannot erase completed shared time or turn into an invented successful visit.