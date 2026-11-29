# Roadmap

## Current milestone — V1.x, 2026-11-12

Cover work is closed at the user's request. See [current status](CURRENT_STATUS.md) for the installed features, validation scope and remaining work.

- [x] Source-guided Rock, Jazz, Pop and Country backing with selectable leads, excerpts and whole songs up to six minutes.
- [x] Follow guitar, acoustic piano, keys or vocal melody, with an independent Follow bass groove option.
- [x] Band preview volume, solo, mute, reset and explicit save. Saved cover previews can open directly in Edit Tracks, where New accompaniment shares Create Cover's band choices.
- [x] Shared electric guitar and piano source-note replacement across the cover tools where applicable. Piano trio and electric guitar source-note options support sections up to 60 seconds.

Earlier ACE-Step backing experiments are recorded in the project history. The installed band workflow uses detected notes and beats.

Repository: [Aishi-mana/ManaAI-CV-2](https://github.com/Aishi-mana/ManaAI-CV-2.git)

Extracted from ManaAI.md on 2026-10-09. This file owns the milestone checklist.
See [design notes](ManaAI.md), [project structure](PROJECT_STRUCTURE.md),
[changelog](CHANGELOG.md) and [dev log](DEVLOG.md) for supporting detail.

Deferred narrative reply tuning: the user tested an explicitly edited Lesson v4
(enabled, with v3 disabled). The reply proposed comparing changed outcomes and
acknowledged that the preview is not the whole game, but still claimed outcome/turn
counts reveal whether moves are balanced. Record this as a remaining grounding
limitation: these measurements support investigating balance, not establishing it
alone. The manual example supports approval/retrieval flow; wording is a partial
pass. Further tuning is deferred while development continues, without claiming
universal narrative adherence or changing the user's saved interpretations.

Focused lesson request fix: read-only inspection of saved state and a request
reconstruction confirmed Lesson v3 and its task guidance were present. Competing
inputs included two older damage-focused answers, 4,566 characters of work context,
and general Detailed instructions appended after lesson evidence. This reconstruction
was not an exact captured historical wire request. Ordinary chat now detects a
selected enabled lesson with a learning/revision question and uses only the latest
user request as conversation history, retaining identity/current-state context and
the selected interpretation's source evidence. Generic work excerpts and duplicate
episodic context are omitted for that request. The lesson-specific task reminder is
appended after general style guidance, including on a corrective retry. Saved chat,
work and memories are unchanged; other questions retain normal context. This gives
the local model a focused request rather than additional competing prompts. Live
adherence remains to be checked.

Approved-lesson reply tuning follows a live partial pass: the reply recovered from
overflow and recalled the result, but substituted character/damage details for the
lesson and asserted that a skill's damage was good. Relevant enabled lessons now
receive focused application guidance for learning/revision questions: practical
takeaway, proposed comparison/check and evidence limit. Draft values do not establish
skill execution, effectiveness or balance; unsupported older chat claims should be
corrected. Future results are compared to understand changes, not force consistency.
The full-game limitation must remain explicit when present in the source. This is
prompt guidance for selected approved lessons, not automatic reply fact verification;
another live example is needed to verify model adherence.

Context recovery fix: live narrative-context testing exceeded the local 8,192-token
capacity (requests of 8,817 and 8,902 tokens). Ordinary chat and its corrective retry
now place current saved context only in the latest user message, removing duplicate
system inclusion. The shared streaming boundary recognizes the server's explicit
context-overflow error and retries at most twice, progressively dropping older
conversation while retaining system instructions and the latest request/evidence.
It does not truncate structured evidence or mutate stored chat. Other server errors
are not retried this way. If current context alone is oversized, the request fails
with a readable message rather than silently deleting essential evidence. This is
reactive recovery, not an exact tokenizer-based context budget; larger-context-only
requests may still need less selected evidence or shorter user input.

## Remaining V1.x work

- [x] Restore Headpat, Boop, Hug and Hold hand on the avatar portrait, with an Interact menu for keyboard access and cropped views. Includes a separate double-click reaction, temporary expressions, chat history and small relationship updates. The native build and automated tests passed. The user confirmed the feature works in their live check.
- [x] Record first-time portrait milestones and allow portrait interactions to be saved as special moments from the Growth Timeline.
- [x] First chat-grounding pass. Short social turns use focused context, and ordinary chat recall filters for relevant memories. Common wording variants and explicit follow-ups are covered by tests.
- [x] The user confirmed chat reliability was tested earlier. Semantic search is installed and the local Qwen model passed a paraphrase ranking smoke test. The user verified Search by meaning in Memories and explicit recall in chat.
- [x] The user verified SearXNG lookup, source links, and automatic chat routing. A public release-date question showed web sources, while personal recall questions stayed local. The explicit **Search the web** command is covered by an automated routing test. Mana drafts an answer locally from search snippets and shows the source links. See [Web search setup](WEB_SEARCH.md).
- [x] Restore the Cover Builder working draft and completed unsaved Cover and Original Song previews across restarts. Cover preview mix controls are retained.
- [x] Support larger metadata backups. Validation passed for 1,000 artwork-heavy projects above the old 20 MB cap. Native JSON read and write now allow up to 256 MB.
- [x] Portable ZIP export and restore for referenced Studio music, disk gallery images and the optional configured GGUF chat model.
- [x] Portable ZIP options for custom avatar assets, installed Wardrobe items, vision GGUFs and the llama-server runtime. Bundled avatar, model and runtime paths are resolved on the destination.
- [x] Broaden portable ZIP backups to include the Game Dev GGUF and Whisper model, executable, and DLLs. Restore rewrites bundled paths for the destination.
- [x] Live-check portable ZIP export and restore with custom avatar and Wardrobe enabled. The user exported 252 files and confirmed the saved outfit returned after restore.
- [x] Chat voice and mouth timing polish. Compared both trained voices across neutral, cheerful, and gentle delivery. The user verified the mouth timing in Mana and closed this pass.
- [x] Close the planned fresh outfit and hairstyle fit review at the user's request.
### Future enhancements carried forward from V1.x

- [ ] ACE-Step original vocal artifacts and broader voice refinement.
- [ ] Broader vision, wardrobe fit and visual consistency, memory retrieval, and game and coding capabilities, including the first successful autonomous game build.
- [ ] Portability for additional local runtimes and their dependencies.

Hands-free testing is closed at the user's request. V2 Companion Room and the bounded current-cast V3 Manaverse are implemented; see MANAVERSE_TOWN.md for current scope and remaining expansion work.

## V1 — Foundation

Status: the scoped V1 foundation checklist is fully implemented. Personality length/style and
manual simulated thoughts passed their latest user-reviewed examples. This does not establish
exhaustive release readiness or perfect model adherence. Future personality tuning should cover
more topics, stronger Detailed examples, low-playfulness consistency and interactions with mood
and profile prose. Long-session stability and regression review remain ongoing quality work.

### Current / near-term

- [x] Tauri desktop application
- [x] React/TypeScript UI
- [x] Local llama-server integration
- [x] GGUF model selection
- [x] Streaming local chat
- [x] Persistent basic chat history
- [x] Configurable user/Mana names
- [x] Modular avatar
- [x] Expressions
- [x] Blinking
- [x] Basic lip sync
- [x] Avatar customization
- [x] Wardrobe/loadout system
- [x] Required default skin/outfit/hair
- [x] Accessory layering
- [x] Progress/unlock foundation

### Planned

- [x] Structured Mana identity model (relationship, background, personality, values, interests)
- [x] Personality foundation (optional persistent voice traits; model adherence varies)
- [x] Persistent local database (SQLite settings, chat, avatar loadout, and progress)
- [x] Manual memory storage foundation (SQLite, importance, pinning, timestamps)
- [x] Basic memory retrieval (keyword matches and pinned-note priority; semantic search available in Memories and for explicit chat recall)
- [x] Memory strength and decay (importance-based half-life, non-destructive floor, pinned protection)
- [x] Memory reinforcement (relevant context on completed replies, recall count and timestamp)
- [x] Memory management UI (add, edit, delete, search, pin)
- [x] Stable internal state model (mood/intensity, energy, curiosity, social need, timestamps)
- [x] Mood/state persistence (SQLite, elapsed-time updates, idle avatar and chat integration)
- [x] Simulated thought foundation (optional manual grounded character reflections, review before saving; no hidden reasoning)
- [x] Manual reflection system (local model, bounded evidence, reviewable drafts)
- [x] Basic agency/activity scheduler (priority modes, simulated rest/sleep, session-aware timestamps)

---

## V1.x — Growing Mana

### Future interface polish

- [x] Compact chat controls for voice settings, export, search, input settings, microphone and attachments. Icon buttons have accessible names and hover/focus labels, while stop and recording actions retain explicit text.

- [ ] Replace word-heavy action buttons with clear, consistent icons to reduce crowding.
- [ ] Add descriptive tooltips on hover and keyboard focus, plus accessible names for screen readers.
- [ ] Keep start/stop, recording, playback and disabled states easy to distinguish; retain text where an icon alone would be ambiguous.

User-requested enhancement, deferred for future implementation; current buttons are unchanged.


Current development remains in V1.x. The continuity foundations below do not complete
all V1.x scope or imply readiness to move to the V2 room. Skills, TTS/singing,
multimodality, runnable game/code work and broader routines still have open items.
Interpretations support model-generated revisions and direct Edit as revision,
including model-off editing; unchanged revisions are blocked and new versions require
their own reply approval.

Legacy planning cross-check: see [Legacy-comparison.md](Legacy-comparison.md).
The legacy version labels are independent of this roadmap. These additional plans
recover the experience-to-identity thread without changing completed V1 scope:

- [x] Meaningful event history foundation with timestamps, source references and recorded outcomes
- [x] Reviewed episodic memories/special moments with tags and source snapshots
- [x] Relationship and growth timeline foundation grounded in recorded events and reviewed moments
- [x] Reviewable life themes, lessons and belief interpretations foundation with evidence and revision history
- [x] Explicitly enabled narrative interpretations in relevant ordinary reply context; automatic identity changes remain out of scope

Event history is available through More. It records newly saved goals and their
status changes, reviewed work drafts, deterministic playtests, activity sessions and
their status changes, diary entries, reviewed simulated thoughts and chat archives.
Loading existing data does not backfill events; unchanged saves and deletions do
not create events. Timestamps identify when the action was recorded. Source IDs and
brief title/outcome snapshots remain even if the source later changes or is deleted.
Goal/activity status is user-recorded, draft saves are not executed work, and
generated reflections are not verified facts. No chat text, unsaved drafts, stopped
generations or automatic belief changes enter this history. Search/category filters,
delete and clear controls are provided. At 500 records capture stops until space is
made; there is no automatic pruning. Backup/restore includes history, and older
backups default to an empty history. Events are not yet supplied to model context.

Each event now offers Review as memory: edit the wording, choose an episodic memory
or special moment and add up to eight normalized tags. These notes are stored
separately from fact memories, with a maximum of 200 and one note per event. Saved
notes can be searched, edited and deleted in Event history. Their original event
snapshot retains the source ID, event ID, time and outcome after source/history
deletion. Saving requires review; cancellation saves nothing. No model generation
is needed. Ordinary chat supplies up to three keyword-relevant saved notes as JSON
evidence, identifying the note as a user-reviewed interpretation and preserving
draft/preview/simulated-reflection qualifications. Model adherence still varies.
Other generation flows do not yet recall these notes. There is no automatic belief,
identity, bond or mood change. Backup/restore and its count preview include episodic
memories; older backups restore an empty list. The limit blocks new notes without
pruning existing ones. Editing an existing note remains available at the limit.

Our timeline is a separate view within Event history. It groups events and reviewed
memories by original event date using the journal timezone, merging one memory with
its event rather than counting both as separate experiences. Search includes notes,
tags, source titles and outcomes; filters support reviewed memories, special moments,
inclusive local date ranges and oldest-first order. A reviewed source snapshot still
appears when the event has been deleted. Note-save time is displayed separately from
event time. Current fictional bond and affection are shown as a snapshot; historical
scores and personal growth are not inferred. The timeline is derived from existing
backed-up events/memories and has no additional persistence or model context changes.

Themes & lessons is a separate More panel. Select one to four reviewed moments and
request a tentative life theme or lesson from the local model. Generation shares the
model lock and Stop control. Only a completed short response becomes an editable
draft; saving requires explicit review. Stop, failure, discard or closing the panel
saves no interpretation. Saved records retain full selected note/event snapshots,
creation time, type and version. Draft revision uses that version's original evidence
and interpretation, saving a new version with its parent ID while preserving older
versions. Each saved version can be searched or deleted independently. Limits are
100 saved versions and 2,000 characters per interpretation; there is no automatic
pruning. Backup/restore and count previews include versions; older backups restore
an empty list. The prompt distinguishes interpretations from facts and restricts
claims about identity, feelings, offline actions and full-game execution; live model
adherence still needs review. No automatic belief/identity/stat changes occur and
these interpretations require explicit enablement for ordinary chat context. Belief interpretations
were initially deferred; both foundations are now implemented below.

Live lesson review exposed unsupported psychological inferences from one preview
win (preferences, strategic pacing and comfort with JSON), despite tentative wording.
The tuned prompt now separates practical workflow lessons from topic-based themes.
Lessons describe what the recorded result supports checking or doing next and its
limits. Themes describe the evidenced topic and explicitly avoid an enduring pattern
from one moment. Hedging does not excuse unsupported personal-quality claims. A
revision must correct unsupported earlier wording rather than use it as evidence.
Existing versions remain unchanged; new drafts and revisions use this guidance.
This is prompt tuning, not a semantic output validator; live adherence needs review.

Second live review removed psychological claims but still overstated verification
of JSON state transitions and suggested preserving the deterministic outcome. The
lesson prompt now requests three short sentences: recorded measurements, a proposed
future comparison/check, and untested scope. A win alone does not verify structure,
transitions, correctness or balance. Deterministic preview rules do not require later
versions to produce the same outcome. Unrecorded logs/actions must not be invented;
future log inspection can be proposed rather than claimed as completed. Additional
complexity requires a recorded need. Existing versions remain untouched; live review
of a new revision is still needed.

Belief interpretation is now a third draft type in Themes & lessons. It proposes a
modest working outlook motivated by selected recorded outcomes and explicitly
states limited evidence/scope. It must not claim an established trait, preference,
permanent value, recurring pattern from one event, another person's feelings or a
relationship stage. The same manual review, source snapshots, version limits,
revision history and backup/restore apply. Existing themes/lessons remain valid.
These are proposed character interpretations, not automatically adopted beliefs;
identity and relationship stats are unchanged. Reply context requires explicit enablement. Live wording still
requires review before enabling it in reply context.

Approved narrative context is now available for ordinary chat. Each saved version
has a Use this interpretation in relevant replies checkbox, off by default for old
and new records. Saving a draft or revision does not enable it. Requests include up
to two enabled keyword-relevant interpretations with their reviewed notes and source
outcomes. An enabled descendant supersedes its linked ancestors; disabling it lets
an earlier enabled version become eligible again. Deleted ancestor links can no
longer establish that chain. Evidence snapshots survive source deletion. The prompt
keeps these outlooks tentative and subordinate to user instructions, configured
identity, current state and recorded factual outcomes; model adherence still varies.
Approval flags persist in existing narrative backup records without a new section.
Unchecking excludes a version from future requests but cannot erase text already
present in saved chat history. Initiative, diary, thought and other generation flows
do not use this context. Identity, mood and relationship stats remain unchanged.

- [x] Mana diary (manual reflection plus automatic daily journal, date deduplication and catch-up)
- [x] Diary milestones (first_diary)
- [x] Initiative conversations (opt-in idle checks, quiet hours, cooldown, manual testing)
- [x] Waiting for user replies (persisted pending opening, reply context, dismiss, no reminders)
- [x] Internal clock/time awareness (shared journal timezone, dated context, request-time clock)
- [x] Basic autonomous activity selection (idle/rest/sleep and actual model-task modes; projects planned)
- [x] Reviewable goals (proposals, user-recorded progress, pause/resume/completion, SQLite context)
- [x] Interest enthusiasm foundation (Identity names, editable levels, accepted-goal reinforcement)
- [x] Skill progression foundation (user-confirmed practice counts, milestones and source snapshots)
- [x] User-reviewed coding checks tied to exact saved game/manual report snapshots, separate from practice counts (user accepted)
- [ ] Broader assessed competence and independently verified correctness progression
- [x] Manual Windows TTS foundation (installed voice selection, completed reply Speak/Stop)
- [x] Persistent voice preferences and opt-in automatic playback of new completed replies
- [x] Saved speech speed and volume (manual/automatic playback, old-backup defaults)
- [x] Voice-timed mouth foundation (Windows viseme events mapped to five vowel images)
- [ ] Refined articulation and timing calibration across voices
- [x] Reference-conditioned GPT-SoVITS speech integration (CPU, shared playback/Stop/preferences; all four foundation manual checks passed; broader consistency tuning remains)
- [x] Songs menu with reviewed short-song pool, named/alias requests, grounded missing-song suggestions and adjustable original backing (user verified)
- [x] Music Studio direction agreed and documented: full-size pastel music-player view; existing song pool and full-song conversion user-tested
- [x] Music Studio stage 1: full-size pastel library/player using the existing cover workflow, with basic artwork and saved project settings (user passed tests 1–4; see MUSIC_STUDIO.md)
- [x] Music Studio stage 2: artwork, saved project settings, mix/export controls and reviewed chat excerpts without reconversion (implemented; see MUSIC_STUDIO.md)
- [x] Music Studio stage 3: instrument melody workflow and prompt-driven original songs (user accepted)
- [ ] Deferred by user: revisit reported sung-word distortion, sharp notes and trembling if singing quality work resumes
- [x] Supplied-guide singing workbench (Demucs + pitch-conditioned Seed-VC, vocal/backing WAV previews; five-second CPU smoke and all four manual checks passed; speed tuning remains)
- [x] Separate approved trained Mana v1 and Mousey v2 RVC voice profiles for chat and songs
- [ ] Broader singing articulation, distortion and timing refinement (known defects remain)
- [x] Independent Japanese/English reference and reply language controls; confirmed main-reference words rendered in Japanese
- [x] Approved trained voice identities and independent persistent chat/singing selection
- [ ] Broader expression consistency; optional dedicated speech/singing fine-tuning beyond the installed RVC models
- [x] Provisional voice collection catalogue and short audition references (269 cuts; listening/transcript approval pending)
- [x] Short style auditions approved; longer 7–9 second reference candidates and source comparisons prepared
- [x] Final default, thoughtful, revised cheerful and gentle delivery selections approved
- [x] Manual runtime Default/Cheerful/Thoughtful/Gentle presets with persistent selection and matching editable transcripts
- [ ] Exact style-reference transcript approval and generated delivery listening checks
- [x] Mana Legacy English reference preset and four manual delivery options; neutral/thoughtful/gentle and revised cheerful auditions approved
- [x] Supplied Mana v2 Default/Cheerful/Gentle/Sad/Worried/Angry references prepared; automatic per-reply emotion routing connected to Speak, read-aloud and hands-free
- [ ] Mana v2 same-sentence emotion audition approval and exact reference transcript verification
- [x] Offline English pilot generated from legacy Mana: 16 training candidates and four separate held-out recordings; prompts and quality metadata saved
- [ ] Optional archived legacy GPT-SoVITS pilot: exact transcript/listening approval, fine-tuning and held-out evaluation; not a prerequisite for the approved RVC voices
- [ ] Optional generation timing breakdown, warm singing worker, reference/stem/audio caches and preview/final quality presets (current speed acceptable without competing ComfyUI workload)
- [ ] VRAM-aware GPU scheduling with CPU fallback; benchmark alongside the chat model
- [x] Opt-in musical initiative foundation: original wordless piano/guitar candidates, persistent cooldowns, typed requests, shared Stop/mute and microphone coordination
- [ ] Listening approval and refinement of the three musical candidates; natural sung lyrics and broader original motif library
- [ ] Short acoustic renditions of requested songs in chat
- [x] Separate Music Studio: original songs, uploaded-song covers and dedicated player/editor menus (user accepted)
- [x] Cover vocal extraction, Mana conversion and instrument replacement workflow (user accepted)
- [x] Short/full-song workflows, editable lyrics/style, progress/cancel, preview and export (current supported workflows accepted)
- [x] User-selected image understanding foundation (separate local vision model, reviewed description to chat)
- [x] Inline chat attachments (vision description behind the scenes, normal reply/voice, retry/cancel)
- [x] Local prepared image persistence, thumbnails, explicit deletion and backup support (V1.x; manual tests 1–4 passed)
- [x] Saved-song requests through hands-free, microphone pause during songs, automatic resume and Stop (user passed all checks, 2026-10-18)
- [x] Cover Builder clip fades and instrument note editor with compact dark tools dock (implemented; UI improved with user feedback)
- [x] Word-by-word karaoke with editable lyrics (user accepted)
- [x] Explicit hands-free Whisper conversation loop (V1.x; all four manual checks passed after background-noise repair)
- [x] Compact voice input setup, full-width review, Whisper recording timer and level meter (all four manual checks passed)
- [x] Local CPU Whisper English transcription with review (V1.x; synthetic smoke and live Mana/Aishi phrases passed; remaining manual edge checks pending)
- [x] One-phrase microphone transcription to reviewed draft (V1.x; basic live capture confirmed; name/greeting tuning and review implemented, accuracy retest pending)
- [x] Current avatar visual reference comparison (V1.x; all four manual checks passed after repair)
- [ ] Improved image understanding, direct multimodal chat and verified image provenance
- [x] User-confirmed saved-image avatar labels with backup persistence and grounded chat context (implemented; live acceptance pending)
- [ ] Automatic self-recognition across new artwork (beyond saved user labels/reference resemblance)
- [x] Manual local picture generation through installed Stable Diffusion engine and headless all-in-one NetaYume, preview/save/stop (user accepted generation, library Save, Stop and standalone NetaYume speed around3min, 2026-10-19)
- [x] Record the local image generation job, model, seed and reference on new artwork. Retain that information in chat, gallery and backups. Reused artwork keeps the generation record separate from user-confirmed identity.
- [ ] Live-check the new artwork origin display and reuse path.
- [x] Manual JavaScript canvas coding playground with model-assisted drafts (live checks 1–4 passed after state-reset repair)
- [x] Saved game versions, exact-source run reports and report-based revision drafts (user passed checks1–4; generated-code quality remains variable)
- [x] Bounded automatic game smoke checks with explicit saved evidence (implemented; live acceptance pending)
- [x] Standalone playable HTML game export with isolated Run/Stop (user accepted)
- [x] Bounded multi-file game projects, local assets, mouse/buttons, sprites, tile collision, game progress and visual wall/star editing (combined user acceptance passed)
- [x] Star Collector pilot checks visible movement, collection, scoring, winning and restart in the isolated game runner. Mana gets one repair attempt before a failed candidate is rejected.
- [ ] Live-check the Star Collector draft with the configured chat model and broaden game correctness checks.
- [x] Mana's Game Dev, a full-screen menu separate from Code playground. Reuse the existing editor, isolated runner and verification tools where they fit.
- [x] Keep ongoing projects and published games in the same Game Dev workspace, with separate Projects and Published views as the initial layout.
- [x] Opt-in daily development pilot progresses through core gameplay, presentation and release verification, with saved project state and session notes. The first game family uses the Star Collector verifier.
- [x] Publish a pilot game to the local library after movement, collection, scoring, win and restart checks pass.
- [x] Run one to three daily automated playtests on randomly selected published games, keep notes, and optionally include those records in the diary.
- [x] Projects and Published have independent automatic schedules and limits of one to three attempts per day. Projects can use an optional local GGUF model for drafting and restore the Mana-managed chat model afterward.
- [x] New projects use a genre pool. Mana invents the premise and mechanics, and development notes show the model identifier when the server reports it.
- [x] Projects and Published use game grids with a details drawer and an isolated manual playtest.
- [ ] Automate genre-specific playability checks. Genre projects use genre-tailored smoke inputs and manual playability confirmation before publishing.
- [ ] Live-check model drafting, next-day continuation and publishing. Expand game types and playtest strategies beyond the collector pilot.
- [ ] Develop more complex games with multiple levels, deeper mechanics, and progress saved across development sessions.
- [ ] Let Mana generate cover art for ongoing projects and show it on their cards in Projects and Published.
- [ ] Let Mana generate game assets such as sprites, tiles, and backgrounds, then wire them into her games through the existing asset pipeline.
- [ ] Let Mana record her own gameplay and add commentary. Start with one game that exposes enough state for her to make decisions, record the game canvas, and use the playtest events to write and narrate commentary afterward.
- [x] Simple JavaScript canvas game foundation with source review and explicit Run/Stop (user accepted)
- [x] Restricted worker-in-opaque-frame browser game runner with watchdog (Run/movement/Stop live checks passed; security boundary not independently audited)
- [ ] Broader code sandbox/tool runners and stronger resource isolation
- [ ] More avatar customization
- [x] Selectable avatar backgrounds and local custom-picture import, persisted with backups (user accepted, 2026-10-19)
- [x] Saved looks (named loadouts, safe apply, backup/restore)
- [x] Seasonal look assignments using current/saved looks, manual Apply, calendar settings and backup persistence (user accepted, 2026-10-19)
- [ ] Broader seasonal artwork variety and visual acceptance; generation and seasonal inventory assignments already exist
- [x] Opt-in random morning/night looks from user-approved pools, editable times and persistent deduplication (implemented; live schedule acceptance pending)
- [ ] Broader preference-driven outfit choice beyond approved random pools

---

## V2 — Companion Room

The room is available from More → Companion Room. It uses legacy room art and miniature Mana sprites. Mana routes around furniture across the floor, including the space behind the table. Watering the plant saves the room state.

- [x] Persistent virtual room
- [x] Switch between Avatar + Chat, Avatar + Room + Chat, and Room + Chat from the main screen. The room continues its routine when its panel is hidden.
- [x] Photo board can display a saved special moment, episode, or memory.
- [x] Completed Companion Room activities feed the daily diary and can be reviewed as memories from Event history.
- [x] Completed room activities establish furniture favorites. Favorites are slightly more likely during automatic activity selection and can inform the diary as background context.
- [x] Home Stories groups recorded room activities and game releases by day in Mana’s phone.
- [x] Miniature Mana avatar
- [x] Click and keyboard walking around room furniture
- [x] Home free-time activity cycles follow the current town stay, preferences, energy and cooldowns. Scheduled departures, visits, sleep and shelter take priority; earlier standalone roaming probabilities are historical behavior.
- [x] Click miniature Mana for a reaction or drag her around the floor. Dragging pauses and resumes her current action.
- [x] First interactive room activities with legacy sprites. Water the plant, read at the bookshelf, play at the table, and nap in the chair.
- [x] Restore legacy desk thinking, window watching, and remembering at the photo board.
- [x] Brief room thoughts reflect the activity, time of day at the window, and whether there are memories at the photo board.
- [x] First interactive object, a plant Mana can water
- [x] Room editor catalog places or stores a rose beanbag, side table, and small potted plant. Floor furniture can be mirrored, with collision and route checks applied to the resulting placement.
- [x] The game table opens published games and their isolated player.
- [x] The desk opens Mana’s Game Dev workspace and individual projects.
- [x] Mana walks to the desk for actual Game Dev work, automated playtests, and games running in Game Dev.
- [x] Click the bed to have Mana walk over and sleep briefly using the legacy bed and sleeping sprites.
- [x] Mana goes to bed at 10 PM and wakes at 6 AM in her configured time zone. Room activities use energy, and naps or sleep restore it. A manual wake skips the rest of the current night.
- [x] Edit the floor layout with drag or keyboard placement, route checks, saved arrangements, and reset to the legacy layout.
- [x] Preview and save wall and floor finishes, and move the sign, wall shelf, and photo board within their walls.
- [x] Full-window room editor with a scrollable catalog and individual piece colors.
- [x] Cartoon room shell and furniture sprites are the default room art. New shop designs use the matching cartoon sprites as references.
- [x] Daylight, sunset, and night lighting follow Mana’s configured time zone.
- [x] Room header shows Mana’s energy and whether she is rested, getting tired, low on energy, or recovering during sleep.
- [x] Play activity animations on arrival and persist the last completed activity.
- [x] Automatic room activities favor plant care and window watching in the morning, play and desk time on rested afternoons, quiet activities in the evening, and rest when energy is low.
- [x] The Furniture shop uses a matching room sprite as a three-quarter camera reference for local Qwen generation. It isolates the generated piece before stocking it, and purchased pieces can be placed from the room editor catalog.
- [x] Choose seating, tables, storage, or plants for shop generation, or let Mana pick from any category.
- [x] Placed shop seating, bookcases, and planters support naps, reading, and watering. The room editor previews generated empty backgrounds and checks their outline before saving.
- [x] Generated room backgrounds are saved in a separate library and can be applied or swapped back to Default.
- [x] Completed furniture activities apply legacy-inspired focus, happiness, knowledge, and gaming effects. The room shows the changes and uses low focus and happiness to gently bias future activities.
- [x] Persist Mana’s position and the last watering in local storage and backups

---

## V3 — Manaverse

Consolidated 2026-11-29 against the current implementation. Checked items describe the supported current cast, not a fully emergent society or closed-app simulation. See [character requirements and current gaps](MANAVERSE_TOWN.md#shared-character-foundation).

- [x] A southeast bedroom exit and a living space door connect the rooms. Mana roams and can use the living room plant, bookshelf, and beanbag. Each area saves her position separately.
- [x] Mana can choose to change rooms. The camera can browse independently or follow her, and resumes following after 30 seconds of inactivity.
- [x] Invite Luna to the living space. She uses her own locally generated sprite, roams independently, and returns to the door when the visit ends.
- [x] Luna has a walk cycle and idle blink, and greets Mana and says goodbye when they share the living space.
- [x] Mana and Luna can meet by the living room beanbag for a brief conversation during a visit.
- [x] Luna remembers completed beanbag chats and visits Mana slept through, and can mention the latest one in a later greeting.
- [x] Mana’s phone stores a local text thread with Luna, including visit follow-ups, check-ins, and automatic replies.
- [x] Luna occasionally texts to ask to visit. Mana can accept when free, walk to the living space, and meet her at the door.
- [x] Luna has her own personality and interests, with varied local dialogue for texts and visits and greetings that draw on her visit memories.
- [x] Lyra joins as a second visitor with a portrait-matched sprite, her own phone thread and visit memories, and dialogue drawn from her Manaverse profile.
- [x] The living space's southeast exit links to a street and Lyra's library. Visitors use the street entrance, and a small clickable frame in the library reveals the founding quote and its authors.
- [x] Mana can walk along the street between her home, Lyra’s library, and Luna’s home. Visitors use the same street on their way to and from Mana’s living space.
- [x] Mana, Lyra, and Luna alternate between indoor routines and independent walks on the cobblestones. Bedtime brings them home.
- [x] Lyra reads, sorts her bottles, and occasionally stops at the library frame to comment on the note.
- [x] Mana stops at the library frame when she visits, and Luna sometimes visits the library during an outing. Both have their own reactions to the note.
- [x] Manaverse Park is a pannable outdoor area off the street, with a walkable loop around a pond and evening lanterns.
- [x] The Manaverse map in Mana’s phone shows her location and lets you switch the camera between places while her activities continue.
- [x] The Plans phone app shows park meetups and pending living-space visits, with camera links and park meetup cancellation. Mana can also invite Luna or Lyra over.
- [x] Luna and Lyra can invite Mana to their own places. Plans shows the invitation and lets you cancel it or view the destination. Mana waits until she and the host are available, then walks there.
- [x] Plans can schedule, reschedule, or cancel home and library visits. If the time passes while either character is unavailable, the visit waits until both are free.
- [x] Planned park meetups use activity poses and dialogue for sketching with Luna, reading with Lyra, or stargazing after dark before bedtime. Completed activities appear in Home Stories.
- [x] Plan the first town expansion and show its landmarks on the phone map. See [Manaverse town layout](MANAVERSE_TOWN.md).
- [x] Build the route from Manaverse Street through Town Square to a second street, then open the AI Workforce Office, Coffee Shop, and Workshop along it.
- [ ] Open the Community Garden from the park.
- [x] Illustrate the neighborhood map once these routes and entrances are in place.
- [x] Luna sketches and Lyra reads by the pond. Characters can stop for chance chats, and Mana can arrange a bench meetup through her phone.
- [x] Add AI visitors to the living space, with their own identities, memories, and relationships as outlined in the legacy Manaverse roadmap.
- [x] Multiple AI characters
- [x] Independent character identities
- [x] Independent personalities
- [x] Independent memories
- [x] Independent avatars
- [x] Luna’s first persistent goal is to finish a pond sketch with Mana. She sends an invitation, records the outcome in Plans, and follows up on a later day if the meetup is deferred.
- [x] Lyra drafts the story behind the framed note, invites Mana to the library, and keeps her draft if the visit is deferred. The finished story appears in Home Stories.
- [x] Mana chooses a recent Home Stories moment and pursues a persistent goal to pin it to her photo board. Plans shows her progress.
- [x] Mana can save one shared keepsake alongside her solo keepsake. She asks Luna or Lyra about a recorded park meetup or visit, then uses their reply in the caption.
- [x] Character activities
- [x] Relationships
- [x] AI-to-AI communication
- [x] Friendships
- [x] Persistent world state
- [x] Calendar-driven gatherings, birthdays, annual/custom events and seasonal weather.
- [x] First resident-organized proposals and confirmed one-time calendar plans: AI host plus invited friend, existing park/café routes, decline/miss/interruption handling (2026-11-29).
- [x] First larger resident-organized café gatherings: host plus 2–4 independently invited friends, shared door travel, real attendance, short AI conversation and optional Aishi participation (2026-11-29).
- [ ] Additional group venues and activities beyond café gatherings.
- [x] Multiple locations
- [x] Social interactions
- [x] Shared activities
- [ ] Emergent AI society/world
- [x] First reviewable little-project outputs: saved AI-written digital pages with bounded illustrations, home/phone previews and SVG export (2026-11-29). Rich generated artwork, playable project results, physical crafting and in-world gift delivery remain future work.
- [x] First personal free-time intentions: AI chooses project/friends/quiet/rest from own evidence; bounded home activity weights and optional invitations honor this for 30 minutes. Existing schedules and routes stay authoritative (2026-11-29).
- [x] Pair-specific familiar activities, bounded catch-up weighting and familiar quiet-company visits from retained shared memories; phone Plans displays these habits without friendship scores (2026-11-29).
- [ ] Broader supported personal planning and deeper experience-driven relationships.
- [x] Bounded offline routine restoration and a replayable “While you were away” summary: current schedule/sleep placement, capped scheduled-rest allowance and missed-plan statuses, without invented closed-app conversations or project work (2026-11-29).
- [ ] Broader offline simulation beyond routine restoration.

---


- [x] Whole-song cover conversion and full-cover preview, with the chat pool kept to short excerpts (61.25-second conversion smoke passed; manual full-song review pending).


### Multi-file game projects (2026-10-19)

Implemented bounded local JS/JSON projects, editable file tabs, complete-project drafts/revisions, and whole-project preservation through versions/reports/backups/HTML export. Automated checks: 223 passed, 2 optional skipped; frontend and native builds passed. User acceptance pending. This covers small canvas projects, not package-based engines or broad independent game correctness.


### Game asset support (2026-10-19)

Multi-file project and level.json editing accepted. Bounded local image/sound imports, preview/removal, game APIs, asset demo and whole-project offline export implemented; asset live acceptance pending. Broader engines, package imports, scene editors and independent gameplay verification remain outside this increment.


### Game mouse controls (2026-10-19)

Asset demo user-accepted. Primary mouse/pointer coordinates, held/press/release input and drawn clickable buttons implemented in Mana and standalone exports. Mouse target/menu demo and automated checks added; live mouse acceptance pending.


### Sprite animation (2026-10-19)

Mouse/buttons live-accepted. Sprite sheet crops, frame timing helper, looping/one-shot animation and idle/walk/react project demo implemented for Mana and offline exports. Live sprite acceptance pending.


### Tile maps/collision (2026-10-19)

Sprite animation accepted. Bounded ASCII tile maps, swept solid rectangle movement, wall sliding, overlap detection and editable maze/goal/reset demo implemented in the shared worker for Mana/exports. Live maze acceptance pending. This is a small game helper, not a general physics engine or visual level editor.


### Saved game progress (2026-10-19)

Tile maze user-accepted. Bounded game-local JSON progress, saved family/draft scopes, normal backup preservation, separate offline-browser saves, failure acknowledgement and best/unlock/theme demo implemented. Live persistence check pending. No cloud sync or cross-browser save transfer is implied.


### Visual maze editing (2026-10-19)

Game progress user-accepted. Maze wall/floor painting, spawn/goal placement, stroke undo/redo, route validation and explicit level.json Apply implemented. Current scope is the compatible maze schema, not a generic scene editor. Live visual check pending.


### Combined small-game acceptance (2026-10-19)

Visual editor user-accepted. Star maze integration example combines modules, editable levels, assets, animation, controls, collision, pickups, goal and saved progress. Automated combined route/reopen/backup/export checks passed (245 tests, 2 optional skipped). User combined live acceptance pending before marking this bounded games milestone complete.


### Star placement correction (2026-10-19)

User passed combined check and requested visual star placement. Star-aware grid brush, JSON-driven pickups, legacy-project enable option, erase/undo and all-star reachability implemented; live star placement pending.


### Games milestone accepted (2026-10-19)

User passed combined toolkit and star placement. Current small-game scope accepted. Future autonomous project development/playtesting over days or weeks recorded separately; it is not implemented or automatically started. Continue V1.x; backgrounds and broader avatar presentation remain open.

- [x] Mana-designed clothing concepts and clothing-only PNG fitting/editable review workflow (implemented October 2026; quality remains review-dependent).

- [x] Saved Images thumbnail gallery with search, date sorting, detail and enlarge (implemented2026-10-20; live check pending).
- [x] Chat picture requests through local backends; inline progress/result, explicit Save and conversation persistence implemented (inline live check pending).

- [x] Avatar-referenced self portraits and outfit concept entry from Wardrobe (implemented2026-10-20; live resemblance/quality pending).
- [x] Editable layered transparent PNG wearable generation and reviewed installation
- [ ] General rigged/animated avatar-asset export beyond the current PNG layer workflow

- [x] Clothing-only transparent PNG generation with avatar-fit/alignment and reviewed installation; preserve character layers (implemented; automatic cleanup remains off).

- [x] Disk-backed gallery with thumbnail index, automatic preserved migration and no8MB/100-picture gallery cap (implemented2026-10-21; live migration acceptance pending).

## Implemented — Wardrobe inventory workspace (2026-10-22)

User brought the deferred redesign forward. Wardrobe is now a full-page inventory with item thumbnail grids for outfits, hair, skin and accessories, a current-look preview, search and availability/equipped/locked filters. Equipping, optional accessory toggles, saved looks, unlocks and daily/seasonal outfit pools remain supported. Atelier remains a separate linked Design → Make → Edit → Save workspace. This does not add automatic installation of Atelier PNG exports; the inventory shows wearable items loaded from the avatar asset folders. See WARDROBE_INVENTORY.md.

### 2026-11-08 shared piano conversion requirement
User requests the accepted piano-specific transcription improvement across other cover features when wired. Integration scope: shared source-piano transcription for Create Cover piano arrangement, Cover Builder piano-source instrument replacement, and Edit Tracks piano-source conversion; preserve destination sound/bank/customizers, relative velocities and timing. Do not run piano model on guitar/vocal/mixed sources. Local CRNN model required, no silent Basic Pitch fallback for piano. Current accepted short fixtures are piano intro and Mousey vocal section; longer45s30-75s fixture in progress. Not installed or complete.


### 2026-11-08 shared piano path installed
User approved the intro, vocal excerpt and45svocal audition, then requested integration across cover tools. Create Cover backing style Piano trio uses Mega acoustic-piano extraction, local piano-specific CRNN (author checkpoint c3fa9730725bf4a762f1c14bc80cd5986eacda01b026f5a4a2525cd607876141), model note velocities, warm keys and sparse source-note bass. Soft percussion taps are optional/default off. Same Piano trio is default New accompaniment option in Edit Tracks; acoustic piano-source replacement in Builder/Edit Tracks uses shared CRNN for all banks, with existing destination/customizer paths retained. Acoustic piano extraction now uses accepted Mega target instead of nearly silent Banquet. Existing saved audio is not regenerated.
Trio1–60s, best on piano-led sources; no general/full-song jazz guarantee. Original backing remains default. Rock/Pop ACE previews remain unaccepted and unchanged. User's background sound cause is unconfirmed.
Validation: frontend/build/native check;394JS pass/2optional skips;5shared piano unit tests;2genre tests; existing direct-track Builder replacement regression passed. Production extraction/transcription reproduces accepted44-note intro pitches/onset/offset rounded. Real separate/LiveHQ/FluidR3 piano replacement render checks passed. Native debug build succeeded, packaged scripts verified. Artifacts/logs work/piano-shared-*. No active render/install job. App listening/UI acceptance after restart remains pending.

### 2026-11-08 original three-genre task resumed
User reports installed piano trio is not useful on guitar-led Country Roads and correctly says it does not fulfill Rock/Jazz/Pop request. Piano trio remains optional, not genre solution. Researched official ACE source/reference distinction and alternative JASCO (explicit chord/drum/melody controls but10soutputs, not installed) / control-transfer-diffusion (separate structure/style inputs; not installed). No model downloads. New bounded nativeACE standard-cover experiment uses same20sCountry Roads backing from1794090410615, source guidance1.0, no --ref-audio (earlier tests supplied source as timbre reference), seed42/baseQ8/50steps across three genre captions. This is a hypothesis with known standard-cover rewrite risk, not a proven fix. All3renders completed finite20s; lowfreq fractions Rock.14714/Jazz.06882/Pop.01737 are diagnostic only. Level-matched auditions: exports/singing/country-three-genres-20261108/{Original Country Roads backing,Rock backing test,Jazz backing test,Pop backing test}.wav. Sourcehashunchanged, requests/native logs/checks retained; production unchanged. User must assess both meaningful genre change and preserved original song/rhythm; no active jobs.


### 2026-11-08 immediate local FlowEdit research test
User rejects approval-gated dependencies; JASCO access/download plan canceled. No waiting on external approvals and no new model downloads. Built isolated research ace-flowedit.exe in work/native-flowedit using installed acestep.cpp headers/static core/GGML DLLs, without modifying C:/AI/acestep.cpp or Mana runtime. New paired velocity-difference editor starts from clean VAE source latents; source/target captions share context/noise.16steps t.75->.05, sequential branch forwards, guidance1, noFSQ. First batch adapter identity drifted.139; sequential but cancellation-prone input algebra drifted.0137. Reordered target=input_source+(edited-original) to avoid f32 cancellation; final real identity latent delta exactly0. Rock target relative latent delta.49319, below100Hz.01360, same12sduration. Source waveform correlation vs codec identity.96344, Rock.84171; aligned chroma cosine.93978. Metrics are diagnostic, not proof of audible melody or genre. New fixture Country Roads backing6-18s from1794090410615, sourcehashunchanged. exports/singing/flowedit-country-stable-20261108/{Original - 12s,Identity - 12s,Rock - 12s}.wav plus checks/native logs. Only Rock candidate generated after identity gate; Jazz/Pop await meaningful rock fidelity/style feedback. No production changes or active jobs. User notification only for ready test/required action.

- Community Garden first version: park north gate, persistent shared beds, seasonal natural growth, Aishi planting/care/harvesting, optional AI-selected park-break tasks, and factual sketchbook records. Future scope: crop inventory and gifts, larger organized gardening days.

- Garden harvest sharing: saved crop baskets with planter/collector provenance, accepted physical café deliveries and home lavender gifts, AI offers and replies, home display and factual shared memories. NPC offers happen when normal routines bring characters together; no offline handoffs or invented recipes.

- Garden café specials: tracked three-serving batches, AI preparation/order choices, Bram’s physical counter, Aishi table approach, live eating time, completed-meal reactions and factual shared dining memories. Original schedules remain authoritative; no offline cooking/eating or imagined ingredients.

- Nearby world observations: quiet AI comments about visible garden growth, home lavender and real available café specials, with camera/proximity checks, persistent repeat prevention, knowledge boundaries and no automatic core-memory writes.
