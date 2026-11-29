# Declines and changed gathering plans

Character-organized gatherings now support three model replies: accept, decline, or suggest one supplied alternative. This covers ordinary pair outings, friendship lunches and project sessions, after-event follow-ups, and café groups. Aishi's direct invitations, home visits, and the shared seasonal event timetable retain their existing separate flows.

## Agreement and alternatives

Pair declines are retained in the existing town/phone gathering list instead of silently disappearing. A decline ends that offer without changing friendship or recording an activity. Group guests can still decline individually; a group needs at least two remaining guests.

A counteroffer makes the plan **pending**, not agreed. It grants no travel assignment, reserves nobody, and records no attendance or project progress. Before it becomes planned again, the organizer and every remaining guest must each accept the same exact activity and time through their own model. A further counteroffer starts a fresh round of consent. A decline closes the changed plan rather than removing that person and silently moving everyone else.

Alternatives come from supported pair/group activities and real shared free windows. The menu includes later times and another day within 48 hours, bounded by 72 hours from the original invitation. Work, sleep, town events, group café support, friendship lunch times, recurring habit times, and unfinished-project activity types stay protected. Current shelter weather rules out today's outdoor alternatives; later outdoor choices remain tentative and are checked again near the time.

## Changed circumstances

An agreed gathering that has not started can become pending if its schedule becomes unavailable, its arrival grace period passes, or shelter weather conflicts within 30 minutes of an outdoor start. The original time, invitation, reply, and subsequent model replies remain visible under **Changes and replies**. The displayed current time changes only after fresh unanimous agreement.

Missing source memories, removed project/event evidence, manual cancellation, interrupted live gatherings, and unfinished journeys loaded after an app close remain cancellations. They do not manufacture a replacement visit or completed activity. Changed plans continue using the existing movement controllers and real entry/exit routes after their agreed start time.

## Limits and persistence

Pending discussions survive reopening. They use the existing shared background model queue, only while the app is visible, the town is awake, and all participants are free. There is a ten-minute retry cooldown, at most three discussion attempts, and a fixed 72-hour deadline from the original invitation. A failed or malformed model reply leaves the discussion pending until a later bounded attempt. Partial replies never become unanimous consent after a reload.

Each model response is checked again against current availability, weather, source evidence, cancellation, and the request's cancellation signal. Late replies cannot resurrect a cancelled plan. The last permitted attempt is allowed to finish before its retry window closes.

The phone calendar and town noticeboard share the updated gathering list, including pending state, the original offer, the proposed alternative, individual replies, and cancellation controls. Character chat receives a bounded summary of changed plans rather than the full discussion archive.

## Verification

`tests/gathering-changes.test.cjs` exercises alternative validity, persisted pending state, fresh consent from the host and all guests, second counteroffers, declines, schedule/weather changes, cancellation, sleep, stale evidence, aborted/offline requests, group counteroffers, and retry/deadline limits. Existing gathering, friendship, and event-aftercare tests continue covering real travel and completion.
