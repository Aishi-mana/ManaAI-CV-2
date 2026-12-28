# Residents' own free afternoons

When free between 13:00 and 16:40, a resident's own model can choose a supported solo activity, revisit an earlier plan, or choose nothing. Options come from the character's actual home poses, with park reading or sketching where supported. Mira can choose a brief familiar daytime park reading or sketching break, as described in her profile; this does not extend to the beach, market or unsupervised group plans. Friends are never moved or assumed to accept an invitation through this flow.

The model receives the resident's own interests, recent afternoon records, current free-time direction, budget context and Mana's measured energy when relevant. Low energy narrows Mana's options; existing project intentions keep their own controller. These initial activities use already available things and cost zero. They award no coins, finished objects, project progress or shared attendance.

Each plan has a twenty-minute window. Work, events, existing commitments, rest, weather and player interruptions take priority. Actual actors walk through supported passages, spend thirty seconds at a window or sixty seconds on another activity after arrival, and return to their original position. Hidden or suspended time is not completion evidence. Reopening an unfinished plan marks it interrupted, with no invented progress.

Started plans are limited to one per resident per town day. Attempts, including null choices, have a saved three-hour cooldown and rotate toward residents least recently asked. History is bounded to 120 records. Revisiting an earlier plan is a separate explicit model option for seven days; ordinary alternatives and skipping remain available. No permanent favorite, loneliness or obligation is inferred.

The phone shows the resident's reason, location, time and actual status. Conversation context exposes only the speaker's own records; other residents do not automatically learn this private history. A completed record means a little practice or a break, not a finished book, artwork, invention or purchase.

## Pet bot sizing

The pet bot previously had a percentage width indoors and separate 64-unit outdoor CSS rules. Both renderers now use `worldCharacterWidth('pet-bot')`, calibrated to 48 scene design units. The shared scene unit applies panel fit and zoom, so the same source controls home, streets, plaza, park and garden. Old outdoor width overrides are removed.

`tests/resident-afternoons.test.cjs` covers all resident routes, park travel, supported options, continuation, privacy, schedules, energy, interruptions, suspended frames, late replies, reload, cooldowns, bounded history and the two pet bot renderers' shared sizing rule. The shared activity ownership checks also cover the new controller.

## Discovering interests

Afternoon options can now include exploring story ideas, nature, drawing ideas or little mechanisms. Familiar subjects from the resident's starting profile are retained rather than overwritten. Exploration uses existing reading artwork, or Luna's notebook/writing artwork; reading about drawing is not recorded as sketching, and a mechanism idea is not a built device. These remain optional zero-cost small steps through the actual travel/session system.

Only after completing and returning from a real exploration can the resident's own model reflect: try more, remain curious, or set it aside. Completion alone never infers enjoyment. A single affirmative response says they would like more; affirmations after sessions on two separate local dates can show an emerging interest. These are self-reported reactions, never permanent favorites or a replacement personality.

Tentative curiosity gets two days of space; setting a subject aside removes exploration and continuation offers for fourteen days. Older reactions fade from current interest summaries after twenty-eight days. Reflection attempts and reactions survive reopening, are bounded by the 120 source-session history, and cannot outlive deleted source evidence. Other residents never automatically learn these private reactions. The phone shows the current topic reaction separately from each session's actual status.

`tests/resident-interests.test.cjs` covers supported artwork for every resident, separate-day evidence, negative and tentative choices, fading, private context, save validation, real live completion before reflection, late model replies after source deletion, and a simulated month of mixed replies and interruptions.
