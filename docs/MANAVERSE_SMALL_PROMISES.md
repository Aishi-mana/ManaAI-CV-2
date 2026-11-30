# Following through on small promises

## First supported commitments

During ordinary character-organized invitations, café group invitations, friendship routines, after-event plans, and their counteroffers, each model can explicitly declare one small promise for itself:

- Prepare a sketchbook for a sketching session, when that character already has a native home sketch activity.
- Prepare reading for a reading session, when that character already has a native home reading activity.
- Make time to keep the friends company during the planned activity.

The model includes its commitment in its own spoken invitation/reply. A structured optional declaration records what it actually chose. Arbitrary chat wording is not automatically converted into a task. Gifts, deliveries, purchases, new physical objects, named books, or finished artwork are not implemented by these commitments.

## Lifecycle and actual actions

Promise records live on the gathering and survive room saves. The owner is assigned from the model speaker, never JSON supplied by the model. One promise per invited participant is retained, with the spoken source and timestamps.

A forthcoming preparation promise gently increases the matching native home activity’s chance. Rest, quiet time, and project modes retain priority; no movement controller, teleport, schedule override, or instant activity was added. Mana uses her ordinary reading activity; residents and workforce characters use their own existing read/sketch activities. Only a completed matching home session after the promise and before the meeting marks it prepared. Workforce callbacks check the actual place is their own home. Hidden-app callbacks do not prepare promises. One session cannot be reused to prepare several plans.

Only the existing real gathering completion callback can mark follow-through. The owner must actually attend; preparation commitments must also have their home-session evidence. An absent group guest, invitation, elapsed offline time, partial session, or unsupported action cannot fulfill a promise. A cancelled, incompatible, or unprepared finished plan releases the commitment without a relationship penalty. A released record is not evidence of delivery or completion.

## Changing their mind

An unprepared commitment can receive one model review before its upcoming plan (45 minutes to six hours ahead, during daytime availability). The review shares the existing model lease and gathering task interval; a persisted timestamp prevents retries after malformed replies or reopening. The owner can keep it, withdraw just the promise with a gentle reply, decline the plan, or suggest a supplied alternative. Reviews never establish anyone else’s consent. Changed activity, time, and pace still require the existing unanimous negotiation before travel.

A postponed plan retains valid preparation. A promise for a newly counteroffered activity becomes actionable only when everyone agrees to that activity. Subsequent negotiation replies can also withdraw or explicitly replace the speaker’s own commitment.

## Visible records and conversation

The phone/town gathering details show Small promises, their original words, preparation/follow-through status, and any later review. Character gathering context and café group scene prompts distinguish intention, real preparation, fulfillment, and release. They forbid repeated reminders, pressure, guilt, invented dislike, and unearned completion. Existing gathering activity history continues normally; promises do not consume core memory slots or award coins/project progress.

## Validation

Focused tests cover live declaration, real home preparation, completed attendance, save/reload, unsupported actions, ownership, duplicate/early/late/hidden evidence, changed plans, absent group members, exact consent after a counteroffer, withdrawal without cancelling company, bounded reviews, malformed replies, and stale replies. Live model wording and UI remain to be observed in the running app.
