# Saving for home improvements

All ten town characters can choose a small improvement through their own model while free at home. The starting catalogue contains a warm desk lamp (96 coins), a ceramic planter (120), and wooden bookends (144). These are small display objects, not floor obstacles or replacements for the existing room editor.

## Choosing and saving

Characters may choose an unowned item and an empty left, middle, or right desk display spot, or decline. There is one unfinished home goal per character, at most one of each item, at most one new goal per week, and a persisted daily model-attempt limit. Ordinary NPCs choose for themselves; Aishi can inspect their progress in the phone Wallet app.

Savings are a reservation within the existing wallet, not a transfer, purchase, or source of income. Unpaid personal-project supplies take priority. Remaining coins accumulate toward the home goal as actual wages, project awards, or garden earnings arrive. Café treats, gifts, donations, and Mana's existing furniture shop respect both reserves. No offline wages or new free coins are introduced.

## Buying and placing

When affordable, an awake character who is stationary at home and free for the next twenty minutes can make an errand. They use the existing pathfinding, movement speed, entry points, and exits to reach the workshop catalogue pickup point. This does not invent a conversation or service by Tessa.

After five visible seconds at the workshop, the item is paid for through an idempotent furniture receipt. The character then walks back to their original home position and spends fifteen visible seconds placing it. Only then does it appear on the chosen desk spot. The original character is paused during the errand and resumes at that same position, avoiding a duplicate sprite or a teleport on handoff.

Work, sleep, town events, gatherings, other interactions, and shelter weather keep priority. An interrupted errand returns home without granting an installation. An unpaid trip costs nothing. A paid item stays owned if its installation must wait. Shelter weather may briefly keep the character inside the workshop before the return deadline.

## Home and phone views

Every character home supports the three display spots. Mana's upgrades follow her editable desk, including its mirrored placement. Existing birthday, project, and event keepsake displays remain separate. Click a placed improvement for its owner, reason, cost, and installation date; an owner actually at home can reflect through their model.

The phone Wallet shows the chosen goal, reserved progress, purchase state, chosen spot, and installed improvements. Scene/chat budget context distinguishes saving, paid inventory, and installed objects. Actual installation also emits a stable recorded activity for existing history and diary systems; merely choosing or buying does not record a finished home improvement.

## Reopening and verification

Goals, attempt limits, receipts, owned items, and installations persist in room saves and backups. Transient journeys are not replayed and no offline installation is inferred. An owned item can be placed during a later real home session without another charge. Old visible receipts may be pruned while permanent processed keys continue proving ownership.

`tests/home-improvements.test.cjs` checks bounded model choices, savings and project priority, insufficient funds, payment idempotence, actual door-by-door journeys for every character, interruptions, owned inventory after reopening, and stale model replies. The existing town-economy and full regression suites check compatibility with other activities.
