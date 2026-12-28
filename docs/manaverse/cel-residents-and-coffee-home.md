# Cel residents and the Coffee twins’ home

The four newcomers now use cel-shaded anime art with clean outlines, flat colors and hard-edged shadows. Older residents retain their existing art.

- Git Coffee keeps his black-and-white bomber outfit and empty hands.
- Office Coffee keeps her cream cardigan and notebook. Her four-phase walk alternates the leading leg and the free arm; a subtle cream seam on her left trouser leg makes the foot change visible. Passing frames alternate which knee lifts. The final strip has no panel borders or background tiles.
- Gem keeps her ash-blonde/pink twin tails, with a new cream oversized bomber, lavender lining, plum mock-neck top, lilac pleated skirt and black ankle boots.
- Banan has a high messy side ponytail, unruly loose strands and a sweeping fringe. Her green roots still fade into flowing golden-yellow ends. Her green jacket, charcoal trousers and yellow sneakers remain simple.

World sprites, full-proportion diary references and phone-head crops use the revised designs. Newcomers have four walk phases; the original residents retain their two-phase cycles. Standing and walking frames use the same 443×443 canvas and baseline 435, preserving the shared character sizing policy.

## Three connected rooms

The existing Coffee cottage opens into a shared living room. It contains a window, reading corner, sofa, bookshelf and low table, with two visible highlighted bedroom doors attached to the back wall. Git and Office each have a separate bedroom with their own bed, desk and personal details. Bedroom return arrows point southwest toward the living room; the living-room exit still leads to Coffee Lane. Both bedrooms map to the same cottage on the illustrated town overview.

The twins walk through real doors to sleep in their own bedrooms. They can also choose a quiet moment at their own desk. Ordinary company and invitations use the living room. Personal home improvements appear in the owner’s bedroom, while wallets, memories and histories stay independent. Save/reopen return targets recognize both bedrooms.

Living-room furniture blocks walking. Interest activities choose positions from the actual public room, so private desk coordinates cannot become destinations inside the coffee table. Multiple locations for the same activity share its preference weight and produce one option in the preference prompt.

## Artwork

The [art manifest](cel-resident-art-manifest.json) records the built-in generation prompts and all final project asset paths. New art uses versioned WebP filenames; the earlier designs remain available. The preparation script extracts approved cells, pads them consistently and verifies lossless encoding. It does not redraw character pixels. A separate pose guide was used to correct Office’s leg and arm cycle.

## Validation

Production build passed. The full automated suite finished with **1,364 passed, 2 skipped, and no failures**. Targeted checks cover highlighted bedroom doors, bidirectional travel, sleep and saved returns, personal furniture, four distinct walk phases, public-room interest destinations and preference fairness. All 40 standing/walking cel frames were checked for their common canvas and baseline. Artwork and Office’s complete walk strip were visually inspected on an opaque background. Live model dialogue and a manual tour of the running app were not part of these checks.
