# Event keepsakes at home

Characters can choose a symbolic reminder of a completed town story they actually attended. The four seasonal stories have distinct display designs: a lantern reminder, blossom sketch reminder, music programme reminder, and harvest card reminder.

## Choosing and rotating

- A story becomes eligible six hours after completion and remains available for a year.
- The character must be awake, free, stationary in their own home, and available to use their own AI model. Mana chooses in her bedroom.
- Background checks share the existing model queue and pause for editing, hidden scenes, and open dialogs.
- Each character gets at most one attempt per day. A new completed story or a week since their last decision makes another choice possible.
- The model may choose a recorded event, keep the current display, or return to the ordinary home memento. The choice does not change schedules or move characters.

These are symbolic display reminders, not purchases, gifts, newly crafted objects, or removed festival equipment. No coins are charged and no new core memories are forced into character memory.

## Viewing

The chosen reminder replaces the ordinary memento on the existing home display. This includes all seven workforce and town-resident homes, as well as Mana, Luna, and Lyra. Click it to inspect the event, attendees, chosen reason, and display date. An available owner can reflect on it through their model.

Mana's phone Keepsake Album includes a **Town story reminders** filter. Previously chosen reminders remain in the collection when a character changes their display or returns to their ordinary memento. Ordinary activity, birthday, and project history is preserved.

## Persistence and limits

Choices, current displays, and decision timing are saved with the room. Replies arriving after the character leaves home, becomes busy, or loses the source event are discarded. Failed replies keep the attempt timing to avoid repeated requests.

Reminder records are capped at 120 choices and always checked against retained, completed event attendance. Removing or aging an event out of the existing 30-event history also removes its derived reminder from display and album; the ordinary display becomes visible again. A reminder never serves as proof that an absent character attended.

## Validation

`tests/event-home-displays.test.cjs` covers attendance, eligibility, reload persistence, rotation, ordinary-display fallback, collection retention, album integration, failed decisions, and stale responses.
