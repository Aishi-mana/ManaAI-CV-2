# Friends noticing home improvements

Character-organized home visits can include an optional, two-person conversation about an improvement actually installed in the shared room. This uses the managed home-visit system's real arrival and sharing phase. It does not change visit destinations, duration, movement, or schedules.

## What qualifies

The visit must be recorded as sharing, with both characters stationary at their real meeting spots. The current scene must be the host's improvement room, both characters must be visible, and the improvement must have valid purchase and installation evidence. Choosing a goal, saving for it, buying it without placing it, or merely accepting a visit does not qualify.

Mana's improvements are on her bedroom desk, while her hosted visits take place in the living room. Those visitors cannot see or comment on the bedroom items from there. Mana can notice friends' improvements while visiting their homes. Older phone-driven short visits retain their existing dialogue; the new exchange belongs to the character-organized home-visit flow.

## Own-model dialogue

The guest's model may notice or ask about the visible item, or leave the moment quiet. It receives the item and its display spot, without the owner's private reason, price, or wallet. If the guest opts in, the owner's model receives the opening and their own recorded reason, and may respond or decline.

Both lines must be valid and the same live visit must still be underway before dialogue is displayed. The guest's bubble appears first, then the owner's. This replaces ordinary sharing-phase dialogue for that exchange, while welcomes and goodbyes retain their normal behavior. Other speech and open dialogs prevent overlapping comments.

Only after both six-second bubbles have finished visibly does the game save a completed conversation and a small shared memory for the two speakers. The factual memory says they talked about the installed item; it does not assume an affection, favorite, gift, private reason disclosure, or completion of the whole visit. The completed interaction also enters existing activity history for diaries. It awards no coins or project progress and does not force a limited core memory.

## Quiet repeats and interruption

- One attempt per visit, with persisted six-hour host/guest and ten-minute global attempt cooldowns.
- A guest comments on a particular installed improvement at most once after a completed exchange; other friends can notice it independently.
- Either character may decline. Failed or malformed model output records only the attempt.
- Movement, a changed scene, hidden visibility, competing dialogue, missing payment proof, changed item evidence, cancelled visits, or replaced character anchors discard an unfinished exchange.
- Model requests use the existing shared queue and are cancelled when the live sharing phase ends. Reopening does not replay a conversation or infer that it happened offline.

Attempts are bounded to 120 records; completed guest/item observations to 720, enough for every guest across the retained improvement catalogue. These fields persist with room saves and backups.

## Verification

`tests/home-improvement-noticing.test.cjs` covers purchase/installation and co-location gates, room boundaries, model privacy, declines, persistence, per-guest repeats, both visible dialogue phases before memory, and stale or interrupted results. Existing home-visit tests continue checking travel, sharing, return walks, and schedule priority.
