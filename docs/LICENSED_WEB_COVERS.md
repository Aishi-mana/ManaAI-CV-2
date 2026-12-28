# Mana’s licensed web covers

Open **More → Songbook** and find the Friday web cover controls. **Find and cover a licensed song now** searches the catalog, asks Mana’s local chat model to choose an unused recording, imports it, and runs her selected singing voice with the original backing. The result goes into Music Studio. Running it now does not reserve Friday or change either schedule.

For recurring covers, enable **Weekly web cover or new suggestion** and **Import a CC BY song when the Friday queue is empty**. Existing profiles keep their current schedule and must opt in to the new import option. Leave Mana open, idle and model-ready after Friday noon in the journal time zone. The scheduler checks once a minute. Queued local recordings for reviewed ideas have priority. Turning off licensed imports restores the source-page suggestion workflow.

- General source-page discovery uses local SearXNG. See [web search setup](WEB_SEARCH.md). A page cannot authorize an audio download.
- Licensed search sends a fixed public artist/catalog query to Internet Archive. The selected item ID and file request go to the archive. No chat, lyrics, library contents or model-generated URLs are sent. This path works without Docker.
- The initial [catalog](../src-tauri/src/licensed_singles.json) covers 15 Josh Woodward vocal singles from the Jamendo collection. The importer rechecks album identity, creator, title, original track, Jamendo source, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) declaration and the reviewed MP3’s SHA-256 before local conversion. A changed file or license stops the import. Preserve artist, work, source URL, license link and the description of the vocal adaptation when sharing. The app does not publish audio.
- The scheduler can retry a failed discovery once after 30 minutes within the same week. It does not retry a cancelled job, a conversion or an import automatically. Stop prevents the next stage from starting. An in-flight archive request may finish and leave a local import.
- Music Studio skips previously covered catalog URLs still in the library or weekly history. Exhaustion is reported without silently using an unrelated page or repeating a song. Manual source-page discovery remains available for other artists.

## Anime and English vocal covers

Choose **English anime-opening covers** in Songbook to prioritize English versions in approved folders and queues. With licensed imports enabled and the queue empty, the first available online selection is the traditional English song Scarborough Fair, also heard in WorldEnd. The source is [Makemi’s rendition](https://commons.wikimedia.org/wiki/File:Scarborough_Fair.ogg). Mana checks its attribution, license link and pinned Ogg digest before importing it. Release adaptations of this recording under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) with the source credit and vocal conversion identified. Once this source is in the library or weekly history, Friday returns to searching for ideas to review. Existing English versions provide their own sung words. No translation is generated.

## Let Mana explore English anime openings

**More → Songbook → Let Mana explore English anime openings** enables the existing Friday web schedule and targets The Day (My Hero Academia), Guren no Yumiya (Attack on Titan) and ADAMAS (Sword Art Online). The separate **Keep searching until Mana sings one** action starts immediately without reserving a weekly slot. An empty Friday opening search also continues. **Stop ongoing search** cancels the pending search. Use Stop during a running attempt. The weekly schedule is independent. Disable opening mode to clear pending opening searches and return to regular web covers. Disabling the targeted option returns to the previous web mode. Disable the weekly web schedule to stop Friday runs.

The app checks after local noon on Friday while Mana is visible, idle for five minutes, the model is ready, the main workspace is clear and Music Studio has space. Preapproved queued songs keep priority. Keep this build running with the main chat idle and Songbook closed. The first five waits are 5, 10, 20, 40 and 60 minutes, then hourly until a credited render is saved or you stop the search. The clock starts at the beginning of each attempt. A busy app waits. Pending searches resume after reopening this build. A failed render also leaves the search pending. The original three titles are checked initially and every 24 rounds.

Mana checks Internet Archive and Wikimedia Commons. She also looks up Commons recordings indexed by Openverse and checks the original file page. General web queries rotate through unrestricted search and site filters for SoundCloud, Bandcamp, Internet Archive and Commons. Streaming titles are discovery leads only. If one is unavailable she uses the other. If both fail she reports a search error. When no fresh recording qualifies, her local model suggests up to five series. Local SearXNG searches the general web and YouTube titles for English covers of their openings. Only series names and music search terms go to search engines. The model can choose up to three song and series pairs from matching titles. A title is a lead and may misidentify a song. Only the two recording catalogs can supply audio. One eligible recording can be selected per run. Nothing is posted.

Open **Mana’s recent choices** to read her reasons and vote **More like this** or **Less like this**. The last 36 suggestions and votes persist locally. The model receives the history each run. Mana skips the last eight series suggestions, less-rated shows and songs in recent attempts or cover history. This changes future choices without changing model weights. Empty results can also reflect search engine throttling.

The importer currently recognizes a narrow subset of declarations. It requires the item title to name the series, song and English cover, a CC BY 4.0 tag, a written claim of authority over the composition, English lyrics and recording, and an explicit grant covering all three. It accepts a limited set of phrasings in the Archive rights field or plain text Commons image description. Other licenses, unclear terms, alternate wording and recordings on other services may be missed. A declaration cannot prove that the uploader controls the rights. This is a metadata filter, not independent legal clearance.

The importer rechecks the listing, original MP3 name, size, rights declaration and checksum before conversion. The file must be one to ten minutes long and at most 24 MB. Source details and a SHA-256 digest are stored in credits.json alongside the imported WAV. The archive entry, artist and license link are retained in Studio. Existing streaming pages serve as listening links only.

## Singing register

Choose Mousey v2 as the singing profile. The converter samples up to seven eight-second sections of the isolated vocal using RMVPE. The 329 Hz target is based on the approved Memory Replaced performance. A low vocal can rise an octave and a very high one can fall an octave. A range check protects unusually low or high notes. Sparse guides retain their octave. One change applies to the entire track, preserving note relationships, tempo, and the backing key. Existing renders, explicit semitone requests, other voice profiles and chat speech are unaffected. See voiceProfile.register in a new singing job’s result.json for the measured range and decision.

## Verification

Run `node --test tests/*cover*.test.cjs tests/songbook.test.cjs` and `cargo test --manifest-path src-tauri/Cargo.toml --lib licensed_music`. Add `-- --include-ignored --nocapture` for a real archive lookup and one WAV import under exports/singing. The live importer test does not change the library or run a singing job.

## Mousey v2 vocal comparison

Automatic Mousey v2 lead conversions compare up to two five-second vocal phrases against four fixed references from Memory Replaced, Trails, Persona and Scarborough Fair. The local CAMPPlus encoder measures speaker similarity. RMVPE checks sung frames against the guide after the approved octave adjustment. These are approximate signals. The similarity value is a cosine score, not a probability. The comparison does not judge pronunciation, emotion, backing bleed or every note in the track.

Mana tries the usual settings and three alternatives. Gentle softens small pitch fluctuations and protects consonants. Clear reduces that protection. Steady follows the guide dynamics more closely with light pitch smoothing. All preserve the chosen register. A challenger must improve the score while keeping pitch and voicing close to the original. Mana rechecks the sampled phrases in the full vocal. A failed correction can cost one additional full render. When the check remains uncertain, listen before using the take.

Music Studio displays the outcome on new covers. See voiceProfile.review in the job result.json for the measurements. Only complete non-preview jobs with strong scores and clear separation from the guide singer update data/custom-voice/mousey-v2-rvc-trial-v1/singing-best-v1.json. Strong whole-song covers saved in Music Studio can also influence future Studio and automated covers. Saving a manual preview retains the register, preset and score in the project. Unsaved drafts and excerpts are excluded. Under Song details & artwork, choose **Prefer this delivery** to favor one eligible take per range. Click again to clear. Favorites can win close comparisons only after the new performance passes the voice and pitch checks. Existing covers without comparison data remain unchanged.

After the full render, Mana measures the vocal’s loudness every 50 ms against the isolated guide. She follows gradual changes with up to 3 dB of gain adjustment and leaves the backing untouched. The adjustment must reduce average loudness error by at least 0.12 dB. A second comparison checks that the sampled voice and melody still match. This preserves the guide’s emphasis and swells. The lyric interpretation step follows this check.

The fixed local approved-singing-v1.json and the trained voice weights never change during learning. The default settings remain available if reference signatures or the encoder are missing. Explicit pitch requests, other voices and speech bypass this comparison.

## Lyric interpretation

New Mousey v2 lead covers from Create Cover or the local and web cover scheduler can use Mana’s local chat model. If a saved vocal or mix has matching timed lyrics, the planner uses them. Otherwise Local Whisper transcribes the imported WAV before separation. Its default English model can struggle with loud backing, other languages, overlapping singers or repeated hooks. The transcript is used locally for planning. Only the bounded performance directions go to the renderer.

Mana groups short phrases and reads up to 16 passages together with neighboring context, up to 120 passages in a track. She chooses a mood and a gesture for each. Swell builds intensity, release softens the ending, accent emphasizes the entrance and hold keeps a steady emphasis. Neutral passages retain the guide. The renderer applies smooth vocal gain and high-frequency adjustments. Timing, melody, trained voice and accompaniment remain fixed. It checks the same sample windows again and drops the changes if they compromise the measured voice or pitch. The model can misinterpret words or intent.

Look under **How Mana chose to sing** on a new preview or in the saved song details to see the times and accepted choices. If transcription or interpretation is unavailable the usual delivery remains available. Explicit pitch overrides, chat speech, original song generation and Cover Builder do not use this planner. 

## Full-song quality check

For new whole-song Mousey v2 lead covers with automatic register selection, open **Full-song quality check** on the preview or saved project. The original inputs remain untouched. Short previews, other voices, harmony jobs and explicit pitch overrides do not run this additional pass.

- Mana checks consecutive eight-second windows, merging short tails. Windows with too little singing for a voice comparison are marked sparse in the job report. Each measurable passage is compared with the fixed references and the guide singer, with pitch and missing voiced frames checked separately.
- Local English Whisper recognizes the separated guide and converted vocal. The monitor compares dictionary pronunciations of recognized words, using spelling for unknown words. It checks the local passage again before changing it. Uncertain recognition can flag a passage for listening. The guide is the target, so a mistake already present in it may be repeated. English recognition is unreliable for other languages.
- A flagged vocal gets up to two alternate renders with surrounding context and smooth joins. Only improvements that pass the pitch, voicing and similarity checks are retained. Partial repairs and unresolved differences remain visible. A flagged job cannot supply a new preferred setting while issues are pending.
- On original separated backing, the monitor tests each channel for a positive, synchronized copy of the guide across multiple frequency bands. It subtracts only an estimated matching component when the measured residue falls and peaks stay in range. This does not catch every delayed, harmonized or reverberant vocal. A shared musical signal could still produce a false positive.
- The local job result stores measurements and times under voiceProfile.quality. Recognized comparison words are temporary. Extra inference and retries can extend rendering time significantly.

## Breath and vibrato

Mousey v2 covers that receive a local lyric interpretation can now include phrasing decisions. The chat model chooses a breath before, within or after a passage, or skips it. It also requests no added vibrato, light, warm or full vibrato. The performance check looks for actual space to carry out each choice. Missing or unclear lyrics keep the existing delivery.

The breath is synthesized filtered airflow with a shaped onset and release. It can occupy 170–340 ms inside a quiet gap in both the guide and the converted lead. It requires an unvoiced interval followed by a sung onset and keeps neighboring breaths apart. No silence is inserted. Vibrato uses smooth fractional sample offsets only on sustained notes with a stable center. Depth is reduced by the measured vibrato already present. The attack, note center, track duration and accompaniment are preserved. The added depth is capped at 29 cents, and a request for no vibrato leaves any existing vibrato alone.

The phrasing stage runs after passage repairs. Each altered region must pass a comparison against the original Mousey v2 reference signatures and the guide melody. A final sampled check can revert the changes. In Music Studio, **How Mana chose to sing** shows the accepted inhale times and maximum added vibrato depth for each altered passage. Optional breath and vibrato cues have no effect on existing audio, speech or other profiles.

## Learning phrasing across songs

Open a saved cover in Music Studio, expand **Song details & artwork** and open **How Mana chose to sing**. Use **More like this** or **Less like this** on a timed passage. Click the same choice again to clear it. **Mana’s singing preferences** shows the strongest positive and negative examples for each mood. Existing songs with no passage data stay unrated.

The next time the local model interprets lyrics in Create Cover or an automatic lead cover, it gets a short summary of choices for similar moods. Settings are suggestions. The model still interprets the new song, and the render checks can reject a change. A breath or vibrato request that was skipped is excluded from the summary. No audio, past lyrics, titles or source paths go into the style summary.

Each distinct source counts once per pattern and feedback type. A favorite or matching patterns from two strong whole-song takes can influence delivery without a rating. Explicit listener feedback carries more weight. Equal positive and negative votes cancel. The summary is rebuilt from the saved library, so removing a project removes its evidence. Ratings do not alter existing audio, train model weights or change the approved vocal references.

### Timed English pronunciation checks

During full Mousey v2 review, Mana uses local Whisper word times and compares ContentVec audio features against the isolated guide every 20 ms. A mismatch in the transcript alone does not trigger a word edit. Homophones can match through the local pronunciation dictionary when available. Word checks run on passages that pass the voice check. Other passages use the existing voice repair process.

Mana tries clear and gentle conversions with the same singer and pitch shift. She blends only the flagged interval into the take, then checks content distance, note accuracy, passage identity and local transcription. The quality notes show the number compared and timestamps for repairs or items needing review. A pending warning can remain when transcription is inconclusive.

This compares how the guide and Mana sing each word. It cannot correct a mistake shared with the guide or guarantee individual phonemes. Ambiguous multiword segments, words under 120 ms or over two seconds, and very quiet audio can be skipped. Existing recordings and reference weights stay unchanged.

### Independent English phoneme check

Whole Mousey v2 reviews can compare the converted vocal with CMUdict independently of the guide audio. When a delivery plan has saved lyric lines, the original excerpt text accompanies the plan in the local job. An isolated word difference can override the transcription if the surrounding words agree. Otherwise the dictionary uses the locally recognized spelling. A mistaken transcript without written lyrics can still point to the wrong word.

The optional local recognizer is [vitouphy/wav2vec2-xls-r-300m-timit-phoneme](https://huggingface.co/vitouphy/wav2vec2-xls-r-300m-timit-phoneme/tree/efb7ae9b88f13db0d42eac8cedbba19739e2a278) (Apache 2.0, speech training). Keep config.json, model.safetensors and the model card in data/english-phones-v1 under the shared data root. CMUdict comes from the existing GPT-SoVITS text installation. Inference runs offline. The executable depends on these local resources.

The checker aligns detected sounds with dictionary targets. It tries isolated substitutions within vowel categories or among F, S, SH and TH, using another occurrence from the same converted passage. It verifies the new sound, surrounding sounds, voice score and pitch before accepting the blend. Quality notes show the aligned count and timed candidates. Unresolved candidates block learning from the take. Weak alignments, missing sounds, ambiguous dictionary entries and unsupported substitutions can go undetected. Counts represent aligned sounds and isolated candidates, not complete lyric coverage.

### Missing consonants

The independent check also looks for a single absent F, S, SH or TH between two clearly recognized sounds. It requires a 60–200 ms quiet interval and first looks for a matching consonant in the same passage. Mana extracts the noisy portion of that sound to avoid borrowing a neighboring vowel, blends it into the gap, and checks recognition, pitch and voice similarity again. Audio outside the gap stays unchanged by this step. Unsuccessful attempts appear as missing sounds for review.

The check depends on the intended spelling being available from lyrics or transcription. For clusters, see the fast phrase check below. When there is no quiet gap, the timing check below may apply.

### Voiced gap restoration

The same whole-song pass can fill isolated 60-200 ms gaps for English vowels and L, M, N, NG, R, V, W, Y, Z and voiced TH (DH). It checks for silence even when the recognizer guesses a voiced sound from context. The target note follows the guide with the selected register shift, or two similar pitches on either side if the guide is missing the note. Without sufficient pitch evidence the gap stays unchanged.

Mana looks for the same sound elsewhere in the converted passage. A matching repetition can be blended directly. Other close notes can be retuned by overlapping short sections synchronized to the pitch period. The checker listens again for the expected sound and its neighbors and checks pitch, timing and voice identity before committing the splice. Quality notes show detected repair attempts and remaining review items. The count does not include undetected omissions. Single voiced stops and affricates and long missing notes remain unsupported.

### Making room between sung vowels

When the dictionary alignment shows one missing supported sound between two confidently recognized vowels, Mana can shorten their inner portions. This requires continuous audio, compatible pitch on each side and similar waveform cycles for smooth joins. The timing check reserves 60 or 80 ms, blends in a sound from the same take and leaves the surrounding vowel anchors and total duration fixed. It does not move the backing track.

The proposed audio must pass checks for the target sound, neighboring phones, nearby pitch and vocal identity. An unsuccessful attempt keeps the original audio. Quality notes show the affected region and proposed duration. Fast runs, steep pitch changes, consonant clusters and unreliable lyric alignment may prevent an edit. Automatic scores cannot guarantee natural phrasing.

### Fast phrases and consonant clusters

During whole-song English review, Mana compares groups of one to four consonants between confidently recognized vowels. If some sounds are missing and the surviving consonants are in order, she looks for an intact repetition with the same surrounding vowels in her converted passage. A repetition can be up to 35% longer than the available time. She can insert a missing attack, trim the vowel edges, blend the middle of a group, or shorten low-change sections while protecting stop releases.

The full group must be recognized after the edit. Vowel timestamps must remain within one 20 ms frame, with checks for pitch, voice identity, neighboring sounds and similarity to the guide. The backing track and total duration stay fixed. Quality notes identify attempted fast phrase edits. Failed candidates leave the take unchanged and count toward pending review.

This pass handles missing sounds. It does not reschedule entire verses. It skips uncertain words, changed consonant order, and unreliable vowel anchors. The phoneme model was trained on speech, so review fast sung passages by ear.

### Generating a missing sound without a matching repetition

When local repairs fail, whole-song English Mousey v2 review can generate a short sound from phonetic symbols. Windows PowerShell and System.Speech use an installed US English voice to pronounce the pattern at three speeds. Only fixed IPA tokens are passed to the speech engine. The temporary guide is converted locally through Mousey v2 before any audio is considered for the song. Generated candidates are cached only within the review and can add processing time.

The checker requires the intended sound in the converted candidate. After fitting it to the note or consonant group, Mana checks the resulting phrase for neighboring sounds, timing, pitch and voice consistency. Quality notes mark accepted generated repairs. If synthesis is unavailable, a note cannot be inferred, or verification fails, the original interval stays intact and the candidate is flagged for review. Unrecognized omissions can still be missed. The feature does not retrain the voice or change existing recordings.

### Singing alignment and guide-backed repairs

During whole-song Mousey v2 review, Mana matches English dictionary sounds in order to confident acoustic peaks in the guide. A sound can move within 1.25 seconds of its word midpoint. Repeated vowels can have different lengths. The model is still the local English speech recognizer. The alignment and pitch checks are specific to singing.

A second check compares guide and converted vocal levels in 10 ms blocks. It looks for short, abrupt losses of 50–400 ms inside active passages. It can work without a transcript when the guide still contains the sound. Mana re-sings the passage with Mousey v2, then blends only the loss and short joins. Sustained notes use waveform phase matching and pitch checks. The independent check can retain a held vowel when filling silence slightly lowers the passage voice score only if voicing improves, both joins have consistent spectral envelopes, and the identity and pitch checks pass. Quality notes identify guide-backed repairs and unresolved gaps.

Uncertain alignment, losses across passage boundaries and sounds missing from both recordings may remain unresolved. A newly recognized sound does not establish the spelling of an unfamiliar name. The guide pass adds local CPU time. Existing songs are unchanged.

### Unfamiliar names and spelling variants

The whole-song English Mousey v2 checker can use the original written words carried by a saved lyric delivery plan. It aligns them to the transcript using neighboring words and section times. One name can span up to three transcript words. A first or last word requires two matching neighbors on the available side. Automatically transcribed lyrics alone are insufficient evidence for overriding a name.

For a spelling missing from CMUdict, the checker consults data/english-phones-v1/names-v1.json (19,929 entries converted from the local GPT-SoVITS name dictionary). If there is no entry, it can use spelling-v1.npz from g2p_en 2.1.0 to compare a spelling with nearby dictionary words. The checkpoint license is in g2p-en-LICENSE.txt. A spelling prediction needs a matching dictionary pronunciation or a matching prediction for a close spelling with a single supported dictionary reading. These optional data files live in the shared local data folder.

Quality notes count name and spelling matches and flag unresolved anchored words by time. Unresolved entries prevent the take from being treated as an approved learning example. A match supplies a target for existing sound checks. It does not guarantee that the singer uses that pronunciation. The checker can try a newly generated fricative if a same-take replacement fails. Uncertain phrases and unsupported sound changes may remain unchanged. This is an English pronunciation aid and cannot determine a person's preferred pronunciation from spelling alone.

### Written names missed by the English transcript

With timed pronunciationText, the local phone review can locate a name even when the transcript omits it. It looks for one position in the current review window with matching ordered sounds, a vowel and a neighboring lyric sound. It considers supported unfamiliar spellings and capitalized dictionary words inside a line. Initial capitalization alone is insufficient for a dictionary word.

Only strongly corroborated fricative substitutions in both recordings qualify for this extra repair pass. For SH in place of S, Mana can emphasize existing high-frequency noise in her own take before trying donors or synthesis. Every proposed edit must pass the sound, neighbor, voice and pitch checks. The report records matches under sungNames and attempted corrections under phoneEvents. Ambiguous locations and unsupported spellings can still be missed. A match alone does not certify the intended pronunciation.

### Repeated syllables and Japanese readings

A timed English line with an isolated hiragana or katakana name can supply approximate English phone targets. Kana long marks use the recorded note duration. Kanji, mixed spellings, gemination and some combinations are unsupported. No new Japanese acoustic model is included.

For one substituted consonant-vowel pair in a longer name, both the guide and take must support the error. Mana checks the adjacent sounds and reuses a matching repetition from the same review window. A voiced transition can be retuned while preserving its attack. The report marks these events with syllable and retuned. A clean donor is required.

When a changed vowel lowers the speaker score, a retuned repair can also qualify against the unretuned donor in the same lyric. This needs matching waveform context on both sides (300 ms each, normalized correlation at least .95), a similarity loss no greater than .015 against the damaged take, similarity of at least .60, a .25 lead over the guide, and better pitch and quality without lower identity against the unretuned version. These events carry matchedRepetition.

The controlled Rosemary test used a duplicated excerpt and a deliberately substituted syllable in both tracks. Kana coverage was tested using text and simulated phone detections. Native Japanese singing remains unvalidated.

### Generated consonant-vowel replacements

When the repeated-syllable check has no acceptable donor, Mousey v2 can synthesize a new consonant-vowel pair. This uses local Windows English speech for articulation, verifies the seed sounds, fits the timing, then conditions voice conversion on the melody of the passage. Only the converted syllable can enter the take. The temporary pitch override is restored even when rendering fails.

The replacement still requires a corroborated name error, reliable surrounding sounds and a usable pitch target. The completed passage must pass phone, boundary, pitch and voice checks. Accepted events have syllable and generated set to true and method set to melody. Missing speech support or a rejected candidate leaves the passage for review. The singing model and profile are unchanged.

A controlled eight-second Scarborough Fair test used a single line, a timed spelling of Rosemary and an inserted P AA error in both guide and take. The generated R IY passed in a 560 ms region. The clean control was unchanged. This is one English example, not a benchmark for other languages or lyrics.

### Transitions around generated syllables

Mana aligns the waveform and adjusts the level separately at each voiced edge. The inward sample shift tapers to zero over at most 110 ms. A short unvoiced attack uses a 5 ms fade without time shifting. All changes remain inside the repair interval. If an adaptive transition clips or fails a pronunciation, pitch or identity check, the earlier fixed fade can still qualify through the same checks.

A controlled comparison used the identical generated R IY waveform for both joins, with the previous damaged and intact Rosemary takes. The largest adjacent 5 ms RMS level changes over 20 ms outside and 60 ms inside each boundary fell from 7.86 to 4.20 dB at entry and from 3.93 to 1.69 dB at exit. These are local measurements on one example. The pitch bend within the syllable is still present. Fast attacks and opposite-phase sustained vowels have synthetic tests. Japanese singing has not been validated with a native recording.

### Pitch recovery in generated syllables

When both the guide and take lose voicing for 20–60 ms, Mana checks for a short pitch dip or rise that returns to a similar steady note. She tries a contour halfway in cents between the measured inflection and a smooth transition. The original melody is retried if that candidate fails. Continuous vibrato and slides without a shared gap are unchanged.

A single English Rosemary test reused the saved speech seed and regenerated the sung audio. The initial dip reached about 403 Hz versus 375 Hz with the previous transition build. The clean control remained identical. A deliberate scoop after a gap can resemble a tracking error. Other songs and Japanese delivery still need listening checks.

### Matching generated vowel tone to the current take

For a generated consonant-vowel repair, Mana looks within four seconds in the same review window for up to three confident instances of that vowel in her own vocal, within six semitones of the target. She estimates relative energy across six broad frequency bands and applies up to 3 dB of correction per band with tapered edges. This changes the vowel spectrum without resampling or changing the pitch target. The initial consonant is excluded. The quality report flags accepted matches with vowelMatched.

Weak, unrelated or unavailable examples leave the original synthesis path available. Both crossfades must independently pass the existing recognition, timing, pitch and voice checks before use. The controlled English Rosemary example used a saved speech seed to regenerate R IY. The six-band distance to the nearby IY decreased from 8.65 to 6.52 over the measured 100 ms. This is a local spectral comparison, not a perceptual score. The clean control stayed unchanged. Full formant reconstruction and multilingual listening tests remain open.

### Phrase-aware vowel matching

When a generated syllable needs tonal adjustment, Mana ranks nearby matching vowels by confidence eligibility, pitch, proximity, voiced level, periodicity and energy from 2.5 to 9 kHz. Short voiced windows on either side supply context. The damaged region is excluded. Periodicity approximates how noisy the voice is. When timed delivery plans are available, mismatched non-neutral moods are excluded and the same phrase and gesture are preferred. The matcher reduces EQ strength for less similar contexts and favors broad brightness adjustments over copying narrow spectral peaks. Accepted repairs include toneContext with referenceSeconds and strength. Unmatched synthesis remains available if the edited version fails review.

The four-song English survey measures spectral distance. On 248 altered-vowel trials the number made worse fell from 12 to 10. On 290 additional trials it remained 15. The secondary set was checked during development, so these are regression results, not blind evaluation. On 23 generated R IY units all 19 adjustments improved spectral distance and four were skipped. Median improvement among adjusted units went from 10.2% to 7.6%. Mood handling was tested separately with constructed plans. Subjective naturalness and multilingual delivery require further listening.

### Local listening review of generated syllables

Mana compares up to four joins per generated articulation before the phone, pitch, voice and guide checks. A small local ensemble scores short audio neighborhoods for defects. The comparison also favors the loudness contour of the sung guide and gives a small preference to the existing tone-matched options. The first ranked candidate passing all existing checks wins. Another articulation may be tried if all its joins fail. The original audio stays in place if none pass. The listening section of phoneEvents reports compared and rejected counts, originalRisk and the selected option. Option numbering restarts per articulation. Scores are relative defect signals, not calibrated probabilities.

The model uses 48 decision trees trained on unmodified Mousey v2 excerpts and copies with inserted clicks, dropouts, clipping or rapid level modulation. Training used Memory Replaced at two registers and The Whereabouts of Light. Run scripts/train_singing_listener.py with the local music-tools interpreter to regenerate the JSON model. The deployed listener needs NumPy and the JSON weights. No recordings or votes are sent externally.

On 320 source excerpts split evenly between Persona and Scarborough, 1,240 of 1,280 synthetic defects scored higher than their paired originals. The rejection rule (score at least 0.8 or increase above 0.18) flagged 215 of 320 clicks, 303 dropouts, 296 clipped examples and 81 flutter examples. One unmodified excerpt crossed the absolute threshold. These checks use related excerpts, artificial defects and automatically selected vocal regions. They do not establish listener preference, native pronunciation or emotional interpretation. The rule applies to candidate repairs only.

In the Rosemary replay the detector evaluated four alternatives and selected the same tone-matched fixed fade as the previous build. The controlled defect scored 0.947 and the selected repair 0.263. The intact control was sample-identical. No human preference training is included.

### Learning from rated singing passages

New, successfully reviewed Mousey v2 passages can carry a three-number tone profile measured from the final dry vocal. The numbers summarize relative presence, high-frequency energy and dynamic range. A profile alone supplies no vote. In the singing drawer, expand How Mana chose to sing and use the more or less button on a passage marked Tone profile ready. Clicking the same button again removes the vote from future planning.

Both automatic and manual delivery planning can carry at most 16 rated examples of the same mood into local repair selection, with one example per source. Matching gestures have more weight. An example supplies only a numeric profile, direction and gesture match. The full audio and song identity are unnecessary for this comparison. Votes are read from saved projects on each new plan, with no separate preference database. Older passage ratings still guide phrasing. They cannot personalize audio selection until a passage has an acoustic profile.

The repair listener measures each candidate and nudges the score by at most 0.04. A more vote favors similar acoustic qualities and a less vote discourages them. Strongly differing performances have little influence. All defect, pronunciation, pitch and identity safeguards remain in effect. The quality notes mention when ratings contributed. This fits a listener's taste only to the extent their ratings reflect those three features. Emotional meaning still comes from the delivery plan. The listener does not infer human feelings from sound.

Validation used synthetic ratings and an isolated Rosemary replay. A close synthetic choice changed and a high-risk favorite was rejected. The rated song replay selected the same second option with a preference adjustment of about -0.033. The clean control stayed sample-identical. No personal votes were created by the test.
### Japanese and mixed-language singing review

The full-song review uses the installed GPTSoVits Python environment, the cached multilingual faster-whisper small model and Open JTalk dictionary. These local dependencies are not bundled in the executable. Without the worker, lyric windows marked Japanese stay protected for review. Automatic audio language detection requires the worker.

The recognizer routes passages to English or Japanese checks. A Japanese window bypasses English word and phone edits. Kana readings are grouped into morae, including long vowels, small kana and geminate stops. The Japanese path compares guide and converted readings and only attempts a whole-passage re-render with corroboration from complete written Japanese lyrics, confident language detection and sufficient matched context. Mixed or partial written lines do not authorize replacement. A new take must improve reading agreement and pass voice and pitch limits. This is passage-level comparison, not forced alignment or phoneme synthesis. A wrong guide is not independently rewritten.

The local test used original text, synthetic speech, a note-conditioned Mousey v2 sample and an isolated conversion test with deliberately changed lyrics. The conversion test improved from 0.500 to 0.0638 mismatch and preserved the intact take. A separate two-window English/Japanese test selected the Japanese window alone. No native anime performance was used. Results are recognizer estimates. Japanese accent, naturalness, short code switches and unintended readings of ambiguous kanji require independent listening.

### Japanese timing review

When the Japanese guide reading agrees exactly with a complete written line, the local worker intersects Whisper word timestamps with Open JTalk readings. It trims silent edges and divides each shared block into approximate mora intervals. This estimates timing from words and energy, not a native phone alignment. An incomplete or inconsistent grid cannot authorize a timing edit.

Mana checks for severe 50–320 ms vocal dips with clear surrounding energy and a continuing guide. The review protects small tsu closures. It first attempts to recover an attenuated periodic waveform by gain alone, then tries phase-aligned or crossfaded local Mousey re-renders. Acceptance checks include the guide note, local artifact score, passage voice signature and Japanese reading. Level-only repairs with improved voicing and stable pitch can tolerate up to .01 loss in speaker and overall scores, with a reading mismatch up to .10. Failed edits remain pending. Quality notes show the estimated mora and affected time.

Controlled test with original Japanese text and synthetic audio, 24 estimated morae. An injected 40 dB dip from 0.94 to 1.01 seconds in the long vowel of kyou was restored within 0.10 dB of the intact take. Only the affected samples changed. The clean control was identical. This tests partial signal loss, not a missing phoneme, general duration correction, pitch accent or native song naturalness.

### Japanese small っ timing

With a confirmed Japanese guide and aligned reading, Mana checks for a short, quiet closure before selected k, t and p sounds. When a periodic vowel spills into that interval but the quiet tail and release remain clear, Mana fades the excess sound inside the closure. She checks the voice, pitch and recognized reading again before accepting the edit. The review shows the measured interval and estimated overrun. Ambiguous anchors, noisy consonants, missing releases and fricative geminates are excluded. Vowel dropout repairs take priority in the same passage.

### Japanese phrase pitch

On confidently aligned lines, Open JTalk identifies phrase openings and internal accent drops. Mana compares the relative pitch of adjacent voiced morae with the guide in the selected key. The melody can override the expected spoken accent. Short, unstable and unvoiced pairs are skipped. For large deviations Mana tries replacement vocals for the affected morae with phase-aligned crossfades. A repair requires improved local pitch, stable neighboring accent measurements, a passing voice check and no increase in recognized reading mismatch. Unresolved cases remain flagged for review. These checks depend on the guide and estimated boundaries and cannot establish native pronunciation independently.

### Word-level expression

For full-song covers the lyric director can select one unique English or Japanese word per non-neutral passage based on meaning and context. It can also abstain. An exact, unambiguous timestamp from the guide is required. Japanese lines additionally need a confirmed reading and timing grid. Split words and uncertain matches may be skipped.

Mana gently emphasizes or softens the longest continuous voiced portion by up to 1.5 dB. Sustain supports the fading portion of an existing voiced sound of at least 280 ms by up to 1.6 dB without extending the note. The edit is subject to the local and final voice checks used for breath and vibrato. Only an accepted edit carries wordShape in the passage report. Previews retain passage-level expression.

### Emotional vocal timbre

After lyric shaping, the phrasing pass uses the selected mood and gesture to adjust body, presence and upper harmonics in voiced regions. It tapers the changes near voicing boundaries and compensates for level changes. This uses the existing vocal spectrum and does not generate breath noise or change the duration. Matching listener votes can favor a reduced adjustment or veto it. A failed passage check retries existing breath, vibrato and word gestures without the new tone change. Accepted changes include timbreStrength in the passage report and remain subject to the final voice check.

### Pitch-dependent register blending

For interpreted, non-neutral passages, Mana follows the converted vocal pitch when it agrees with the transposed guide. She smooths the pitch contour within voiced runs and adjusts the relative strength of the fundamental around the existing 329 Hz singing target. High notes receive a lighter balance in tender passages than in defiant ones. This simulates changes in register through harmonic balance. It does not model vocal fold mechanics or generate a separate falsetto voice. A blend must pass the passage identity margin and voice checks. Failed blends fall back to earlier phrasing options. The passage report records registerBlend with the adjusted frame count and gain range.

### Melodic ornaments

For interpreted passages Mana can try one small scoop, falling release or two-direction pitch turn on a stable held note. The mood and gesture guide the choice. The note must match the transposed guide. Strong vibrato, unstable audio, calm or hold passages and nearby ornaments suppress additions. Changes span 360–500 ms and peak at about 28–40 cents. Each trial preserves sample count and checks local pitch, voice identity and quality against the original and the accepted phrasing. Rejected trials retain earlier phrasing. The ornament report includes timing, kind and intended depth. This does not add new notes or generate multi-note runs.

### Short melodic runs

In full-song Mousey v2 automatic-register covers with a separated instrumental, a hopeful or joyful swell on a long steady vowel can prompt a run. Mana estimates the key and beat spacing, checks for a stable local triad and requires a whole-step scale neighbour on both sides of the held chord tone. She can follow the preceding melody upward or downward first, visit the opposite neighbour and return. The edit uses the middle half of one beat. Failed trials fall back to the simpler ornament. No free-form solos or key changes are inferred.

The passage ornament contains the planned MIDI notes, chord pitch classes, timing and estimated key (0 is C). Local and final checks use the preplanned contour only inside the run. The report also retains againstOriginalMelody for comparison. These scores evaluate excerpts and are not listening judgments.

### Learning from saved improvisations

In a saved cover, expand “How Mana chose to sing” to see accepted flourishes and their timestamps. Rate the flourish separately from the passage. Click the same choice again to clear it. Saved project history supplies these preferences to manual and automatic lyric planning. Deleting a saved project removes its evidence. Earlier projects without recorded ornament details still contribute their existing passage feedback.

Learning is local and uses matching mood and gesture combinations. Each source contributes at most once per ornament type, with a direct vote preferred over automatic evidence. Up to 32 examples per passage are used, prioritizing votes. Two distinct checked full-song covers with strong results can establish a preference without a vote. A strong result preserves the prior quality score, voice similarity within 0.001 and off-note fraction within 0.002. Listener preferences outweigh that evidence. Tied votes for one kind leave it at default.

More can favor a turn over a run, influence a run's starting direction, or slightly increase an existing small gesture. Less suppresses that type in matching passages. A different valid flourish may still be tried. Timing, harmony, pitch and identity checks always apply. No voice model is retrained and no saved audio is rewritten.

### Whole-song artistic direction

When the local lyric planner has four or more grouped passages, Mana first makes one outline for the supplied song or excerpt. It includes time cues, shortened lyrics and references to earlier identical passages. The model chooses section boundaries and intensity from 1 (restrained) to 5 (strong). The planner interpolates changes within each section. A single passage with differing start and end values uses their midpoint. Every batch of up to 16 passages receives its part of the outline, neighboring sections, the peak intensity and the intended ending. The model can choose a quiet final chorus. These are inferred lyric sections and may differ from the musical arrangement.

The renderer adjusts dynamics by up to 1.4 dB and brightness by up to 0.42 dB in addition to the existing mood and gesture. Existing loud and quiet contrasts reduce the added change. Unplanned rests and neutral passages receive no added expression. If the voice check rejects these extra adjustments, Mana retries the underlying local gestures. An invalid, truncated or unavailable outline falls back to ordinary passage planning. Saved covers display the accepted section and planned intensity in “How Mana chose to sing”. Existing audio is never regenerated by loading a saved project.

### Following the instrumental

Full-song automatic-register Mousey v2 covers with a separated backing analyze stereo band energy and changing pitch classes in 100 ms frames. Sustained dynamics and impending entrances shape the vocal by at most 1 dB. A four-second musical pattern recurring near another passage can reinforce a louder reprise when the lyric plan calls for higher intensity. Restrained passages and planned outros never receive an extra boost. Without a lyric plan the analysis uses eight-second windows at reduced strength. A failed voice check keeps the earlier take.

Quality notes list accepted timing and gain ranges. The labels describe estimated changes in the backing. A repeated musical pattern is not proof of a chorus, and sparse or full describes relative instrumental energy. Flat or misaligned backing is skipped. The original audio files are unchanged.

### Independent backing vocals

Full-song Mousey v2 automatic-register covers with a separated, audible backing can add independently rendered backing takes. Full-song auditions include the layers, while short excerpts and dry vocals remain solo. Studio and Songbook keep the center vocal file dry of these layers. The rendered mix contains accepted parts and the job folder also contains Mana-backing-vocals.wav when a layer passes. A new manual remix from only the solo vocal and instrumental omits the extra stem.

The planner uses section, intensity, mood, arrangement changes and review flags. It leaves intimate phrases, quiet endings and melodic runs solo. It can double a build, harmonize a refrain, or try both in a strong chorus. Harmony requires a supported local triad in the inferred key, steady lead notes and enough pitch confidence. Doubles get a small independent pitch contour and timing offset. Mana renders the supporting parts from her corrected vocal with the same trained voice. She checks the pitch and identity of each take, tapers the audible notes and checks the combined voice at two possible levels. If uncertain she drops the layer. Quality notes list accepted passage ranges. The planner does not invent separate words, and timing and chord recognition remain estimates.

### Whole-song regression checks

The passage checker discounts isolated pitch detections lasting at most 150 ms in near silence. Sustained quiet notes and connected tails are retained. Where the voice is concentrated in a small portion of a window, the same guide-defined listening interval is used for both voice signatures. Pitch coverage still spans the entire window.

After optional phrasing passes the preview checks, Mana rechecks changed sung windows against the previous lead. Planned runs use their intended notes. A failed check triggers at most one retry with overlapping gestures omitted. If that retry fails, the already reviewed pre-phrasing lead remains. This is an additional offline pass and can increase rendering time.

For a read-only regression audit, run data/music-tools/Scripts/python.exe -B scripts/audit_singing.py with one or more full Mousey v2 export directories and --output followed by a new JSON path. Each export must contain result.json, guide-vocals.wav and vc_mousey-trained-v2.wav. The audit reads existing vocals and does not rerender, rate or train on them. Pitch and speaker checks cannot establish lyric accuracy or final mix quality.

### Automatic mixing and mastering

Full-song, original-arrangement Mousey v2 automatic-register covers with an audible backing fader use the master pass, including full-length auditions. It operates on the mix only. Dry lead, separated instrumental and accepted backing-vocal stems remain available separately. Short excerpts, muted backing and genre-specific stem remixes retain their previous signal paths. Rebuilding the mix from dry stems in the manual mixer does not reproduce the mastered file.

The pass estimates the vocal/instrument balance during overlapping activity, rides the lead, applies light compression and reduces competing midrange energy in the center of the backing while Mana sings. Support is attenuated when loud relative to the lead. Interpreted phrases can receive a short, low-level stereo room effect. Nearly isolated vocals skip the balance offset, instrumental EQ and room effect. The stereo master targets –14 integrated LUFS with a –1.2 dBTP estimated ceiling at 4× oversampling. Make-up gain is capped at 9 dB and peak reduction at 3 dB, so quieter results are expected for highly dynamic recordings. Missing loudness tooling or insufficient material falls back to the original mix. Quality notes include measured loudness, estimated peak and lead adjustment.

### Expressive sustained notes

Mousey v2 can audition a short change to the voiced excitation inside its generator. Tender and wistful phrases at low intensity can get a softer, airier final portion of a sustained vowel. Strong joyful and defiant phrases can get a firmer onset after the attack. A steady pitch matching the guide is required. Ornaments take precedence.

The audition follows the lead's level contour and must pass splice, tone, pitch and voice checks. Waveform periodicity must move in the intended direction. This is an acoustic proxy, not a perceptual guarantee. Rejected attempts leave the existing phrasing intact. Accepted passages record the style, time range and periodicity measurements under phonation. No voice weights are changed. This does not provide separately trained falsetto, belting, head voice or emotional breaks.

### Register transitions

On continuous slides spanning at least three semitones, Mana tracks the first two harmonics against her measured pitch. She can soften short changes in their balance while preserving the longer tone contour and frame energy. Weak harmonics, abrupt pitch jumps, unstable levels and disagreement with the guide block correction. The existing passage and final voice checks still apply. The registerBlend report counts frames with a material adjustment in bridgeFrames. This smooths the converted lead and does not synthesize a separate vocal register.

### Adaptive vocal power

For intense joyful, hopeful and defiant builds, choruses and bridges, the phrasing pass can emphasize existing second through fifth harmonics below 3 kHz. It limits the boost to 2.2 dB before frame energy matching, ramps up through builds and backs off for strong existing harmonics, bright frames and uncertain pitch. Selected ornaments take priority. A successful power adjustment replaces the separate excitation trial for that passage. Local and final voice checks still apply. Accepted passages record vocalPower with the frame count and maximum requested boost. This is tone shaping, without a separately trained belting register.

### Light high notes

A tender, wistful, calm or hopeful passage at intensity 3 or below can use a lighter tone above roughly 439 Hz. This includes passages with no specified intensity. Both the guide and lead must agree on the high pitch. The harmonic pass preserves the fundamental, eases down the second harmonic less than the higher ones, and matches frame energy. Accents, ornaments, weak fundamentals, noisy frames and already light vowels are left alone by this pass. An accepted change takes precedence over the separate airy audition for the passage. The lightHighNotes report gives the number of affected frames and the strongest requested harmonic attenuation. This approximates a lighter high register without training a distinct head voice or falsetto.

### Emotional vocal catches

An intense wistful, tender or tense swell or release can include a 240 ms pitch lift, brief volume dip and recovery on a steady vowel. The target must agree with the guide and have stable pitch and energy. The effect respects ornament feedback, skips flagged windows and waits at least 18 seconds after the last accepted catch. It simulates a catch using the converted voice. No separate voice-break register is trained.

### Expressive slides

For wistful, tender, hopeful and calm delivery, Mana can soften a quick transition between connected notes when no other ornament is planned. Accents, gaps, flagged review windows, strong vibrato additions and pitch disagreements block the edit. A 240 ms local timing adjustment follows the smoothed pitch contour. The edit must reduce the largest measured 10 ms pitch step by at least 8 percent, keep the first and last two frames within 15 cents of the previous delivery and pass the normal voice and melody checks. A slide reports its direction and maximum measured pitch change. Matching listener votes can suppress or encourage future slides.

### Expressive beat placement

For a steady backing pulse, the phrasing pass can move an isolated vocal group slightly early for energetic joyful or defiant singing, or late for gentle wistful, tender or calm singing. The first matched voiced frame anchors the placement. Quiet space on both sides lets the consonants move with the vowel. The pass tries a tempo-dependent shift of up to 20 ms, then smaller shifts if necessary, keeping the original timing if the voice or melody checks fail. It avoids flagged windows, added breaths and competing ornaments. Accepted passages record the original group bounds, onset, detected beat and signed shiftMs under rhythm. The beat grid is estimated and the effect can be subtle.

### Song-wide vocal dynamics

After lyric shaping and any backing response, Mana compares active vocal levels across at least three interpreted sections. She checks adjacent sections and earlier occurrences of the same section type against the planned intensity differences. Small corrections are limited to 1.35 dB per passage, with less adjustment for moderate intensity. Existing contrast, neutral passages, quiet gaps and headroom are protected. A returning chorus can be quieter than the first. The voice review compares representative previews and rolls back this stage separately if necessary. The review report records songDynamics for accepted changes or songDynamicsRejected for a failed trial.

### Learning vocal tone from past performances

When delivery is planned for Mousey v2, the studio looks for successful full-song covers with a similar section, intensity, mood and gesture. It counts each normalized source path once and excludes the current input. This cannot identify copies saved under unrelated paths. Only reviewed Mousey v2 performances scoring at least 0.45 qualify. Favorites rank ahead of other takes within the same genre group. At least two sources must agree, with majority support among up to twelve examples. The renderer gets the median tone measurements, source count and genre agreement, without file paths or lyrics in the tone reference.

Matching listener examples take priority. Same-genre references let Mana compare several strengths of her existing vocal color effect. Cross-genre evidence permits only a modest reduction. If measurements are too different, the usual phrasing is used. The voice and pitch checks still apply. This is computed from saved projects at planning time. No extra profile is stored and voice weights are unchanged. The planning change requires the updated frontend.

### Long-term self-evaluation and targeted rehearsal

Updated Studio and weekly cover projects retain a compact practiceReview for whole Mousey v2 songs with at least three measured windows. The summary weights pitch errors, missed voiced frames and voice similarity by guide voicing duration. It excludes sparse and unmeasurable windows and uses accepted post-phrasing measures when available. Imperfect performances can inform practice without qualifying for preferred presets. Older projects without measurements contribute no practice history.

For each register bucket the planner uses up to six recent distinct source paths, excluding the current input. A repeated concern in two of the latest three covers can trigger an extra five-second rehearsal during the next audition. With six covers, the voice review compares the latest three against the previous three. Song difficulty affects these measurements. A practice concern can break close preset ties only when the alternative improves the targeted measure and passes voice safeguards. A viable preferred take retains priority. The job runs during conversion and does not retrain the model or schedule background activity. The updated desktop frontend is required to retain and supply this history.

### Final English sound review

When Mana hears an IY vowel where the dictionary unambiguously expects EY, she can try reshaping the onset of her own sustained vowel while preserving the ending. The edit must pass recognition, neighboring sound and voice checks. After phrasing, a failed vowel recheck blocks the phrasing change.

On the isolated lead before mixing, Mana can also confirm a previously flagged missing voiced sound when the guide and phrased lead agree on the sound and both neighbors with strong confidence and matching timing in a healthy passage. A confirmed sound is counted separately from a repair. Unresolved warnings keep a take out of automatic learning. Recognition is an estimate, especially for sustained sung vowels.

### Sustained English vowels

For dictionary vowel substitutions spanning at least 160 ms, Mana compares the guide and lead in the passage and available 1.6 and 4 second excerpts. The passage and at least one excerpt must agree on the vowel pair with matching neighboring sounds and timing. Conflicting clear readings block the edit. Shared delivery suggests a possible stylistic pronunciation, but both singers could also share a mistake. Shared and uncertain vowels remain under review and cannot train the voice. Only a guide supporting the dictionary vowel permits an automatic attempt here. Short sounds and explicit name corrections retain their existing checks.

### Word-level delivery in English

During full review Mana checks her own transcript against the written passage and looks for a unique, confident sequence of dictionary sounds in the converted lead. She uses the dictionary primary stress, the phrase mood, nearby consonants and the position of the lyric to choose a soft onset, a stronger attack, a lift or a taper. These small changes reshape loudness within the voiced portion of the stressed vowel. They preserve the recorded pitch and timing and do not replace phonemes or synthesize new words.

Words without a clear match, words with alternate pronunciations, explicitly focused spans, and sounds near a flagged edit are skipped. The usual voice, pitch and passage checks still apply. The quality profile lists candidate spans under wordCues. Only accepted passage reports record wordExpression choices. These rules do not train the voice or infer a singer's intent.

### Syllable timing in English

For words aligned to the written lyrics and the converted lead, Mana checks the vowel and following continuous consonant inside each word. Primary stress, local pitch movement, available time, phrase ending and mood guide whether to hold a vowel or begin the consonant sooner. The transition moves by a few pitch cycles with crossfades inside both sounds, keeping the total length fixed. Focus spans, unstable pitch, nearby repairs, unclear boundaries and poor waveform matches block a change. Stop releases and new syllable synthesis are outside this step.

Accepted passage reports list articulation events. Positive vowelMs means a longer vowel, negative means an earlier consonant. After phrasing, the dry lead must still contain the adjacent vowel and consonant near their expected times as well as pass voice and pitch checks. These checks cannot establish subjective naturalness.

### Whole syllables from written lyrics

Full English review can audition a new Mousey v2 take for a unique written monosyllable of three or four dictionary sounds with a consonant on each side of the vowel. The trigger is a shared vowel deviation or a strong match to a negatively rated tone. Optional style trials are limited to one per passage window. Missing ratings do not imply dislike.

Local Windows Speech supplies a temporary pronunciation seed. Mana fits it to the available note and renders the complete syllable through her trained voice. Only the converted audio is eligible. The audition checks surrounding phones, pitch, speaker identity, artifact risk and available preferences. A style-only change also requires an improved listener score. Review records the outcome under lyricTrial. Unavailable synthesis or a failed audition keeps the original vocal. A failed style experiment creates no pronunciation warning. An existing unresolved mismatch stays under review. Accepted syllables are checked again if phrasing changes.

### Blending generated vowels

For generated syllables with an internal vowel, Mana can audition 120–160 ms of the generated vowel while leaving both consonants untouched. Candidates must fit inside the recognized vowel. Smoothed local level matching and phase-aligned crossfades reduce amplitude jumps. Silent or invalid samples are skipped. Whole-syllable and vowel-only options use the same pronunciation, pitch, voice, artifact and preference checks. The selected vowel interval is recorded in lyricTrial.listening.vowelBlend in seconds. Automatic scores cannot guarantee perceptual naturalness.

### Connected English delivery

Mana aligns the written phrase to her converted lead and groups consecutive words with recognizable vowel and consonant anchors. A group can include one multisyllable word or several words within a review window, up to six seconds. Stress, note height, existing vocal energy and the planned mood or gesture guide a continuous volume curve bounded to 1.45 dB in either direction. Gain returns to unity over unvoiced gaps. Focus spans, long pauses and uncertain matches prevent a group edit. The passage report records phraseShapes and the post-phrasing review checks each shaped vowel.

For an eligible style mismatch or a shared vowel deviation inside a longer word, Mana can also audition a generated consonant-vowel-consonant fragment. The complete word must match apart from the target vowel, with a unique target and neighboring consonants. Only a generated vowel blend may be accepted inside a multisyllable word. The rest of the word stays intact. Connected phrase shaping uses the existing vocal and does not regenerate a full lyric line.

### Sing a melody without a vocal recording

In Original Song, enable vocals, enter a brief description and put the following in the lyrics field. Keep the first line exactly as shown.

```
[Mana Score]
Silver stars are calling me | 62:350 64:300 67:550 66:300 69:500 67:300 64:790 | tender
I will sing my way back home | 64:270 66:270 69:520 71:290 69:540 66:300 62:860 | bright
```

Use one MIDI note and duration in milliseconds per dictionary syllable. The optional mood is warm, bright or tender. Each English line lasts 1.2–12 seconds and may contain notes from MIDI 50 to 79 lasting 140–1600 ms. Allow 240 ms between lines. Choose a preview duration long enough for all lines. Up to 16 lines are supported. The output is a solo vocal. The normal instrumental style and song generator are bypassed in score mode. Unmarked lyrics keep their usual behavior.

The singing worker also accepts phraseScore, a list of objects with lyrics, notes (pairs of MIDI number and duration in milliseconds) and optional mood. Supply output and data_root, with no source recording. Local Windows speech supplies temporary articulation. Mana aligns vowel peaks to note timing, stretches voiced regions, adds connected pitch transitions and vibrato, and compares two Mousey v2 renders with the approved singing references. The output report includes per-line acoustic checks and a separate transcript comparison. A word match does not certify every phoneme. Review the preview before use. No take is added to voice training by this mode.

### Let Mana compose the melody

In Original Song choose **Mana composes and sings**. Enter the scene or emotion as the song idea. Leave the lyric box empty for locally planned English words or supply your own lines. On an older interface with updated worker scripts, select **With guide singer** and put **[Mana Compose]** alone on the first line of the lyric box. Optional lyrics go below it. Use **New variation** to change the seed.

The local ACE planner supplies original words when the lyric box is blank. Mana scores multiple melodic contours using dictionary stress, the requested mood, emotion words, note intervals and a recurring motif. A change of feeling such as “quiet rain turns into hope” can shift the scale and register across lines. This is a rule-based musical interpretation. The generated words may depart from the requested story. Each job records the chosen notes in phraseScore and renders a solo Mousey v2 vocal with no reference singer. It does not create accompaniment or update voice training.

Use 2–20 syllables per line and up to 16 lines. Short previews may select fewer automatically planned lines. For your own lyrics choose a longer preview if the lines do not fit. The duration is an upper limit. Local English speech, the pronunciation dictionary and the trained singing prerequisites are required.

### Story, chorus and musical preferences

Mana Compose asks the local chat server to write a scene, a turning point and a returning hook. It sends the song idea for automatic lyrics or the song idea and lyric lines for supplied words. This uses the configured local chat port in the updated desktop source and defaults to 8080 on older builds. It does not send conversation history. An unavailable or unsuitable response falls back to the existing music planner or lyric cues. The fallback may lack the returning hook.

For supplied English lyrics, mark repeated sections with [Chorus], [Hook] or [Refrain] on a separate line. Include the words each time. Identical chorus lines reuse their notes and timing. The local model can direct each line as tender, warm or bright without rewriting the supplied words.

For each new composition the worker reads up to 80 previous original job reports under exports/singing. This can include previews. It only uses successful Mousey v2 performances with exact lyric transcripts and qualifying line-level pitch, vowel and speaker measurements. Identical lyrics count once. After two distinct qualifying songs for a mood, typical register and interval size gently influence candidate ranking. The score records melodicPreference on affected lines. This estimates vocal comfort, not the listener's taste. No voice weights, user ratings or separate preference database are updated.

### Artistic identity in Mana Compose

Mana rebuilds her style profile locally from up to 80 original performance reports, including previews. Distinct lyric sets count once. A report needs a matching transcription and at least one checked Mousey v2 line that meets the pitch, voice and vowel criteria. Exact repeats of a chorus do not add votes. Two qualifying performances can establish a tendency. The profile starts empty when evidence is missing.

The studio player offers **More like this** and **Less like this** for saved Mana Compose originals. Select the same choice again to clear it. An explicit song vote weighs three times as much as an unmarked song. A vote does not bypass the singing checks. The desktop also summarizes up to 40 rated cover arrangements and preferred deliveries. Votes apply to future compositions when the updated desktop interface passes them to the worker.

The composer considers the direction of the first two melodic moves, rhythmic contrast, preferred vocal setting, arrangement genre, recurring imagery and how the chorus addresses its listener. The lyric writer gets category hints only from this history. It also receives the current song idea, or the current lyrics for interpretation. Private chat logs and journals are not consulted. These are musical experiences, not invented personal memories. The voice preference only breaks close ties with equal or better vowel matches. A jazz influence can change phrasing but does not add backing instruments. The profile is reported in artisticIdentity. No model weights change.

### Shared moments in songwriting

In Original Song, choose “Mana composes and sings”, leave the lyrics blank and select “Let Mana choose a shared moment”. The option requires a suitable theme. With it off, your own prompt stays in control. Manual and weekly Songbook ideas can also draw on shared themes.

The app ranks shared memories, eligible shared episodes and completed two-sided activities. It considers importance, recall, recency, interests and recent Songbook subjects. The local writer can choose among up to three different themes. The selector passes predefined descriptions, possible emotions and fictional images. It keeps raw memory text, conversation turns and names out of those descriptions. This limits how specifically a lyric can describe an event. The writer can still interpret a theme loosely.

If the local writer cannot produce singable lines after a retry, shared-moment composition stops. Ordinary composition keeps its existing fallback. Singing uses the existing voice profile and quality checks.

### Vowel retakes for independent scores

After selecting a Mousey v2 performance, the score singer can try one extra take per uncertain line. It adjusts the stretch around unconfirmed vowels while keeping note lengths and pitch targets. This adds up to one voice render per line. The new take must pass voice and pitch checks, retain all previously confirmed vowels, add at least one more and transcribe to the exact words. Small measurement tolerances apply to voice similarity, pitch and voiced coverage.

If a fresh take does not improve the line, an earlier performance in this song can be reused under the same quality and transcription checks when lyrics, notes, durations and mood are identical. The cache lasts only for this song. A reused chorus can sound identical to its earlier appearance.

In scoreReview, initialMatched and matched show before and after counts. vowelRetry records an attempt, retakeAccepted records an accepted new performance and reusedLine identifies an earlier line used instead. uncertainSyllables lists one-based positions with insufficient dictionary vowel evidence. A reduced vowel or intentional pronunciation can also cause uncertainty. Whole-song transcription is reported separately.

### Context-aware vowel checks for English scores

For unmatched notes the selected performance gets a second recognition pass with a half-frame offset. The same model must hear consistent timing, vowel sounds and both neighboring consonants. A short explicitly unstressed AH/IH exchange or a sustained two-part glide in the expected order can be left alone. A small set of strong stressed-vowel mismatches is flagged for review. These are estimates of delivery and do not establish intent.

The scoreReview field vowelContext lists the syllable, word, expected and heard sounds and the reason for each decision. The matched count still measures exact hits only. The uncertainSyllables list excludes protected variants and includes possible substitutions. A retake may improve another syllable only while preserving protected variants or replacing them with exact hits, without introducing a newly flagged substitution. This does not change the saved voice, training examples or the separate cover workflow.

### Independent vowel repair in English scores

When uncertainty remains after ordinary retakes and repeat checks, the singer can build up to two local vowel replacements per line. The target comes from the pronunciation dictionary. The source vowel can disagree, provided its position is known and its immediate consonants match. Natural reductions and glides remain protected. The singer prioritizes suspected substitutions, then seed mismatches. Unsupported boundaries and ambiguous alignments are left for review.

The worker asks local Windows speech for a fixed phonetic sequence at different speeds. It verifies the generated sequence, blends its vowel into a copy of the seed, then sings through Mousey v2. It tries up to three phase-aligned blend widths in the original vocal. Each candidate must improve exact vowel coverage, confirm the intended vowel, preserve the other confirmed sounds, pass voice and melody checks and transcribe to the exact lyric line. If none pass, the approved audio stays in place. This adds up to two extra voice syntheses per eligible line.

The scoreReview field independentVowel records the one-based target syllable, intended sound and acceptance when a replacement seed was built. An accepted repair includes the blend interval in milliseconds from the beginning of the line, excluding crossfades. A null field means no replacement seed was built.

### Sustained vowel joins

On notes of at least 450 ms the score singer checks the stretched replacement guide and converted vocal for the target vowel. If both support it and the converted sound has clear consonants around it, their positions guide an additional blend before the three ordinary widths. Small inward adjustments seek compatible waveform phase inside the note. The final blend still needs a single confident target vowel, increased exact coverage, preserved delivery, the existing voice and melody checks and an exact line transcript. The independentVowel report can include sustainedWindowMs for the proposed interval and spanMs for the accepted interval.


### Multiple uncertain vowels and repeated lyrics

The singer distinguishes a primary-stressed AH from an unstressed schwa when requesting a new pronunciation. Before an R followed by a vowel, the synthesis prompt includes the next vowel to keep the R distinct. Only the target sound is transferred. Each additional repair is compared with both the last accepted take and the starting quality scores.

An unclear vowel before an R release may borrow a short center from a clear matching vowel at most two semitones away within the same line. Two recognition passes check the vowel and release. When a later line has identical lyrics, notes and mood, its clearer syllable may repair an earlier line. The singer tests the blend against the earlier line's own timing, melody and voice and checks the words again. These checks add processing time.

In scoreReview, independentVowels lists attempted independent replacements. independentVowel retains the first accepted entry or the last attempted one for compatibility. localVowel identifies a successful within-line transfer and repeatRepair identifies a later line used for an earlier syllable. All line and syllable numbers start at one. Unresolved sounds remain listed even when whole-song transcription matches.

### Nasal endings and repeated openings

For a held syllable with a clearly detected final M, N or NG, the score singer can move the nasal sound earlier while keeping the written start, end and pitch. It blends neighboring pitch cycles from the same performance. The singer checks the vowel and nasal in order, requires improved vowel coverage and an exact line transcription, and compares voice and pitch with the previous take and starting scores. The nasalRepair entry records the syllable, final consonant and fraction of the note at which the nasal target was placed.

When an identical phrase later has a clearer syllable, the repeat check can also try a later blend onset to preserve more of the first take's attack. Rejected attempts are held in memory only. This does not change the saved voice profile.

### Reviewing the saved score

After a score render, the worker reads the final WAV and verifies its sample rate, length, channel count, finite samples and peak. It checks the lyrics on the complete recording and checks each line at its actual position after fades and repeat repairs. If one pass finds no vowel on a note, a shifted pass and a second resampling must both identify the intended vowel confidently at the same time before it is counted. Conflicting vowel evidence stays subject to ordinary context checks. Nasal repairs also require the closing consonant.

The scoreReview entries preserve preExportMatched and preExportUncertain. The matched count, vowelContext and uncertainSyllables now describe the exported recording. confirmedOnReplay lists notes resolved by two additional passes. The exportVerified flag requires an exact whole-song transcript and no unresolved syllables. It is an automated pronunciation check, not a human listening evaluation.

Songs that fail this check or report uncertain syllables are excluded from melodic history and artistic preference learning. Existing files remain unchanged. Older results without these fields continue through the earlier quality checks.

### Emotional phrasing across independent scores

For three or more lines, the singer uses the supplied mood, section, lyric sentiment, stress, pitch, duration and surrounding lines to shape the volume of each syllable. A repeated line can emphasize a later word. A tender return can settle and a bright hook can swell. The final note eases away. Time between lines is redistributed across the song without changing the notes or total rest budget. This changes dynamics and pauses only. It does not retrain the voice or change the score.

The worker compares encoded WAVs in memory. It tries full expression and then gentler dynamics if needed. The selected expressive version must transcribe exactly, keep at least the baseline exact vowel count on each line and introduce no newly uncertain syllables. Otherwise it saves the original performance. Only the chosen WAV is written. deliveryStrength is 1, 0.5 or 0. Each accepted scoreReview delivery describes the line visit, one-based focus syllable, target gain contour in dB, release and following pause. The gain contour is scaled by strength and limited for headroom. Pre-existing pronunciation uncertainty still prevents verified learning.

### Emotional tone on voiced notes

For English scores, the singer uses the line mood, lyric sentiment, section, repeated visits and focus syllable to choose a subtle shift in vowel brightness. Tender lines generally soften, bright lines gain presence and reflective turns ease back. The processing follows periodic sound near the vowel center and preserves local energy. It does not synthesize breath, change written notes or retrain the voice.

After the dynamics pass, each tone candidate is compared with the unchanged line and the pinned Mousey v2 references. A weaker attempt or the plain line is used if similarity drops too far. The encoded vocal is reviewed again. A line that loses exact vowel coverage or adds an uncertainty is restored before the final check. If the combined words fail or the second check still loses coverage, the earlier WAV wins. Accepted lines have a scoreReview tone entry with presenceDb, originalSimilarity, similarity and agreement. These are acoustic checks. Listening remains necessary to judge the emotional result.

### Breathiness, firmness and voice catches on English scores

Mana uses section mood, changes in energy, repeated lines and note duration to choose at most one sustained vowel per line. Soft phrases can gain a little air, energetic phrases can gain harmonic edge, and sharp emotional turns can trigger a brief dip in pitch and level. Catches are spaced apart and avoid repaired vowels. These effects shape the rendered voice without retraining it.

Compare delivery.gesture with tone.gesture to see the plan and the retained edit. Voice similarity and pronunciation checks can reduce or discard edits. Listen to the result to judge naturalness.

### Inference-time expression for new English score performances

New score renders use the same emotional plan during Mousey v2 synthesis. A second full line is generated with voiced excitation shaped around a vowel. A catch also changes the decoder pitch input. The sourceGesture field records a retained trial. A null value means the standard take was kept. Both outcomes suppress the older export gesture. General phrase dynamics and tone shading still run. Existing clip-only exports without this field retain the previous behavior.

This controls the frozen decoder and does not train a new vocal technique. Check actual listening quality separately from automated identity, timing and lyric checks.

### Adaptive vocal texture

For English score singing, Mana plans separate breathiness and tension levels on selected sustained vowels. The planner uses lyric sentiment, mood changes, line repeats, pitch movement, duration and emphasis. The decoder shifts the balance from earlier firmness toward later aspiration within the voiced window. These are bounded synthesis controls, not physiological measurements. Catches retain their separate pitch and voicing controls.

The sourceGesture report records accepted levels and scale. If the first texture fails the normal pronunciation, pitch or speaker checks, Mana tries 60 percent strength once before keeping the plain take. This is a rule-based planner with no model training or persistent learning.

### Sustained vowel motion

English score singing now tries small changes within confirmed vowels on notes of at least 340 ms. Motion follows one continuous voiced region near the vowel center. Mood, focus, duration, pitch approach and repetition shape the curves. The pitch offset is capped at 14 cents around the existing pitch and vibrato. Pressure adjusts decoder excitation, while resonance uses periodicity-gated spectral shading before take review. These are acoustic approximations. The report field vowelMotionScale records full strength, a reduced retry or zero when the original take is kept.

### High-note resonance and syllable transitions

During English score export, the tone trial compares upper harmonics against adjacent partials and the lower vowel spectrum. It can attenuate prominent high partials by up to 3 dB. At syllable boundaries with continuous periodic voicing it also smooths local changes in loudness and brightness. The stage preserves timing and does not bridge silent gaps. The tone.smoothing report records peakCutDb and one-based joinsAfter indices for retained trials. This runs on rendered audio before the existing voice and encoded diction checks.

### Decoder control for high vowels and connected syllables

New English score renders plan controls at 10 ms intervals from voicing, pitch, note length, mood and recognized syllables. During the trial, a temporary hook blends adjacent content frames at the decoder input across voiced joins. Another limits upper-mid energy in hidden features before waveform projection. The hooks are removed even when a trial fails. No weights change.

New score reports include decoderArticulation with retained strength and frame counts, or null when no trial was retained. Presence of the field bypasses legacy high-note and join smoothing on export even after a rejected trial. General tone, vowel motion and phrase dynamics remain separate. Legacy clip exports without the field retain the earlier smoothing path.

### Automatic vowel texture review

English score lines are screened before export for sustained upper-band ringing and unusually steady pitch combined with steady level and brightness. These are acoustic clues and may also occur in intentional singing. The textureReview field lists flagged syllables and whether a targeted decoder trial was retained. The trial locally adjusts harmonic restraint or pitch and pressure, and must improve the measured cues while preserving measurable vowels, diction, pitch and speaker similarity. Unvoiced, brief and uncertain sounds are excluded. This does not rate overall naturalness or diagnose every synthetic artifact.

### Listening feedback on saved Studio scores

Open a saved Mana score in Studio Player, load its original Mana-score.wav, pause on a vowel and expand Vocal feedback. Choose Too robotic for overly rigid delivery, Too metallic for ringing or Sounds natural to protect it from targeted texture retries. Marking within 80 ms replaces a mark. Remove a mark to undo it. Each project holds up to 32 marks.

The next Studio score job rebuilds preferences from local marks and saved original result files. One mark can guide the same line and syllable in a similar register and duration. Other lyrics require a majority of at least two separate performances in the same mood with similar pitch, duration and vowel. Gaps, missing scores and other voice profiles are skipped. Marks tune acoustic screening and do not override pitch, diction or speaker checks. The textureReview.listener field lists applicable marks. Original recordings and weights remain unchanged. This feature applies to English Mana Compose and Mana Score performances in Studio.

### Vowel formation before voice conversion

English score rendering tries an alternate pronunciation guide before the existing fallback takes. It uses nearby consonant landmarks to constrain vowel stretching, anchors the vowel center to its beat and delays the closing movement of diphthongs according to mood. Short notes, low-confidence centers and liked syllables are excluded from retiming. The vowelFormation report field indicates whether this timing trial was selected. This uses the existing seed and frozen converter. The checks assess diction, pitch, texture and voice consistency and cannot establish listener preference.
