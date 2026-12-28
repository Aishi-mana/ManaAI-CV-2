# Mira — Luna’s little sister

Mira is seven, the same age as Mana. She is curious, earnest, a little mischievous, and fond of drawing, picture books, make-believe, and small discoveries. She admires Luna while having opinions of her own. Her yellow cardigan, blue dress, midnight-blue bob, amber eyes, and moon clip identify her across world sprites and her cel-shaded child-proportion diary portrait.

## Household and routine

Mira has a private bedroom inside Luna’s home. The internal map id `mira-home` means this bedroom, not another street building. The only doorway connects Luna’s downstairs home and her bedroom. Transfer arrows, player movement, NPC routes, and map grouping use that shared passage. The town overview groups the room under Luna and Mira’s existing home.

Her routine runs 07:00–19:00, with drawing, picture books, thinking up games, and play. At bedtime she walks to her own room and bed before the sleeping pose appears. Sleeping art faces the pillow; sprite alignment was previewed against the actual room background. Walking speed, doorway transfers, facing, blinking, dragging, dialogue bubbles, and depth use the common actor implementation.

## Supervised company

Mira can follow supported familiar daytime routines in the park, Town Square, streets and library without an escort. These choices do not imply a purchase, group agreement or completed visit. Family outings remain a separate path: she meets Luna at home first and follows Luna's observed location. The family-event planner starts before 17:00 and returns the household when that daytime window closes; sleeping and late-hour routines remain in control.

A completed forty-second stationary moment near Luna can enter their separate shared memory histories. If Mana is genuinely stationary nearby too, it can include Mana. AI lines distinguish Luna’s little sister from Mana’s same-age peer. Pausing, walking, missing people, and merely being invited do not establish shared time.

Familiar daytime pair activities can include supported peers. Cafe conversations and orders retain their guardian rules. A shared-interest cafe invitation involving another friend includes Luna as a separate invitee: both friend and guardian answer independently. An accompanied option remains visible beside independent reading choices. A decline cancels that offer and preserves actual replies without implying attendance. Beach and market group outings also require Luna. Adult furniture-shopping and unsupported work tasks do not become Mira's solo errands. Her phone and supported short hangout choices remain available.

## Identity and persistence

Mira uses the same character registry, AI reply path, core memory UI, phone contacts, preferences, projects, shared memories, and backup validation as the town. Her core and visit memory keys are independent from Luna’s. Family identity is a profile fact, never a fabricated encounter or playdate. She has a supported small drawing project and does not inherit office shifts or work wages. Diary references use her full-body child portrait; phone contacts crop to her head.

Existing characters and saved histories retain their identities. Shared event locations include a distinct extra spot without shifting Aishi onto Mira’s spot. Adult activity tests continue covering adult behavior, while Mira has explicit child-routine and supervision tests.

## Verification

The test suite covers independent memories, shared-house map grouping, both indoor doorway directions, every hourly routine destination, real bedtime transfers, absent guardians, independent following, bounded downstairs company, restricted solo errands, art presence, unique cast/event points, and phone contact behavior. Production builds pass. The room/sleep composite was visually inspected; live-model conversation and in-app interaction still need user observation. No development server was started for this task.

Art generation source prompts and final asset locations are recorded in `mira-art.json`.

2026-12-18 verification: Mira tests pass 11/11; the supervised-interest, group-plan, alternatives, knowledge-boundary and destination-group regression passes 62/62. Live-model and native acceptance remain open.
