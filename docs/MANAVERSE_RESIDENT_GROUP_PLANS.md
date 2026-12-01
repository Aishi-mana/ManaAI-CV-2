# Resident-led small group plans

Residents can choose a one-time lunch, park outing, or creative afternoon with two or three guests. The host's model chooses the supported time, guests, invitation and personal reason. Each guest answers through their own model. The phone and town calendar expose **Suggest a group plan** as an optional way to invite a resident to consider organizing one; autonomous proposals use the existing social opportunity rotation and cooldown.

Lunch starts between 11:30 and 13:00; park outings between 10:00 and 16:30; creative afternoons between 14:00 and 16:30. Each booking lasts thirty minutes and respects work, events, rest, existing commitments, decline boundaries and current outdoor shelter weather. Alternative times preserve the activity's time window. Mira attends only with Luna.

A group requires at least three residents. If a fourth declines, the smaller group is pending until its host and every remaining guest agree again. Counteroffers also require fresh unanimous agreement. An insufficient group cancels without attendance or friendship penalties.

Participants walk through actual passages to separate meeting positions. Shared time starts only after everyone arrives. Luna collects Mira, waits at crossings, escorts her home, then returns to her own original position. Speech uses the same actor anchors and layout as other town activities. Optional own-model conversation follows the agreed conversational pace.

Only a completed shared session records attendance and a shared memory. Creative afternoons are sketching practice, with no invented finished artwork. Lunch plans do not prove food was ordered or served; the existing café ordering system handles actual purchases separately. Interruptions return participants without completion credit. Saved agreed/pending plans retain their normal recovery behavior; reopening an unfinished live journey cancels it rather than inventing an off-screen completion.

Coverage: `tests/resident-group-plans.test.cjs` exercises proposals, invitation consent, all three real travel routes, Luna/Mira accompaniment, interruption, suspended time, persistence, activity time windows, weather and event conflicts, and the live journey hook. Existing café and changed-plan tests retain coverage of the older group system.

## Small group traditions

Two completed outings with the same actual group, activity, weekday and local time, at least six days apart, can suggest a familiar weekly occasion. Any actual member can choose to organize it through their own model. It appears alongside ordinary group choices, rather than becoming an automatic booking. The host supplies their own reason; history proves shared attendance, never universal enjoyment or a favorite.

The familiar time must fit the next 48 hours and all existing schedule, booking, boundary and weather rules. Each guest still answers independently. A smaller group needs fresh unanimous consent; alternatives may move this occasion to another free day without rewriting the original history. The phone and calendar distinguish a familiar group occasion and its earlier shared time from the currently agreed date.

There is at least six days of space after the last shared outing and after a tradition offer, including declined or cancelled offers. These limits survive reopening. Options fade after 21 days without another completed outing; no friendship penalty or invented conflict is attached. Removing the source outings cancels a waiting suggestion. A skipped host choice persists the existing proposal cooldown without booking anyone. All attendance and completion still come from the real journey system.

`tests/group-traditions.test.cjs` covers formation, all three activities, actual-member hosting, absent and future evidence, skipped and smaller plans, fresh consent, source deletion during an AI reply, alternative days, weather/events, cooldowns, fading, and saving/reopening.
