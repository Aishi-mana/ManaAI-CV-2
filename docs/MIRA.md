# Mira — Luna’s little sister

Mira is seven to eight, the same age as Mana. She is curious, earnest, a little mischievous, and fond of drawing, picture books, make-believe, and small discoveries. She admires Luna while having opinions of her own. Her yellow cardigan, blue dress, midnight-blue bob, amber eyes, and moon clip identify her across world sprites and her cel-shaded child-proportion diary portrait.

## Household and routine

Mira has a private bedroom inside Luna’s home. The internal map id `mira-home` means this bedroom, not another street building. The only doorway connects Luna’s downstairs home and her bedroom. Transfer arrows, player movement, NPC routes, and map grouping use that shared passage. The town overview groups the room under Luna and Mira’s existing home.

Her routine runs 07:00–19:00, with drawing, picture books, thinking up games, and play. At bedtime she walks to her own room and bed before the sleeping pose appears. Sleeping art faces the pillow; sprite alignment was previewed against the actual room background. Walking speed, doorway transfers, facing, blinking, dragging, dialogue bubbles, and depth use the common actor implementation.

## Supervised company

Mira periodically visits downstairs. After some company she returns to her own activities instead of staying attached to Luna. An outing starts only after she has actually met Luna at home; she never heads out alone to find an already absent guardian. She follows Luna’s observed position with her own walking route. Missing guardian presence makes her wait. No predicted schedule is treated as actual attendance, and no new late outing is started.

A completed forty-second stationary moment near Luna can enter their separate shared memory histories. If Mana is genuinely stationary nearby too, it can include Mana. AI lines distinguish Luna’s little sister from Mana’s same-age peer. Pausing, walking, missing people, and merely being invited do not establish shared time.

Supported gathering pairs involving Mira require Luna; a group organized by Luna can include Mira and other friends. Timing excludes late plans. Adult solo home visits, furniture shopping journeys, garden work assignments, and solo Aishi hangout invitations do not send her off independently. Her phone thread remains available for conversation; its invitation area explains that outings are arranged with Luna. Other trusted-adult escort workflows are not implemented yet.

## Identity and persistence

Mira uses the same character registry, AI reply path, core memory UI, phone contacts, preferences, projects, shared memories, and backup validation as the town. Her core and visit memory keys are independent from Luna’s. Family identity is a profile fact, never a fabricated encounter or playdate. She has a supported small drawing project and does not inherit office shifts or work wages. Diary references use her full-body child portrait; phone contacts crop to her head.

Existing characters and saved histories retain their identities. Shared event locations include a distinct extra spot without shifting Aishi onto Mira’s spot. Adult activity tests continue covering adult behavior, while Mira has explicit child-routine and supervision tests.

## Verification

The test suite covers independent memories, shared-house map grouping, both indoor doorway directions, every hourly routine destination, real bedtime transfers, absent guardians, independent following, bounded downstairs company, restricted solo errands, art presence, unique cast/event points, and phone contact behavior. Production builds pass. The room/sleep composite was visually inspected; live-model conversation and in-app interaction still need user observation. No development server was started for this task.

Art generation source prompts and final asset locations are recorded in `mira-art.json`.
