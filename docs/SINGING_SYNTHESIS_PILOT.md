# Mana singing synthesis pilot

## Decision

Evaluate OpenVPI DiffSinger with an English-capable voicebank that permits the proposed local synthesis and voice conversion. Keep the current Mousey v2 converter and approved references frozen. A pilot bank supplies a sung guide. Only a later model trained on permissioned Mana singing would attempt direct synthesis in her own voice. No third-party bank has been selected or cleared.

## Local evidence

Run `data/music-tools/Scripts/python.exe -B scripts/audit_svs_material.py` from the project root. The check reads manifest working copies, validates WAV durations and hashes and counts by split and style. It does not verify provenance, label quality or permissions.

All 13 files verified. Six training clips total 856.339 seconds with no singing label. The seven holdouts include 17.711 seconds of singing and 92.250 seconds of other audio. Never fit on those references. No transcriptions.csv was present under this profile. The RVC checkpoint and 330 slices of the existing training material do not supply aligned singing. The RTX 5070 Laptop reported 8151 MiB VRAM and C had 22.62 GiB free at inspection. Neither training fit nor inference speed has been measured.

## Integration experiment

1. Keep compile_score and the English dictionary. Replace both speech seed generation calls in the experimental score route. Map the dictionary phones to the bank inventory using explicit mappings, including rests, word boundaries and diphthongs. Report unsupported phones. Preserve syllable stress and the distinction between a vowel held across notes and repeated attacks. The current one-note-per-vowel schema needs an extension for tied notes.
2. Use the bank's duration and pitch predictors, acoustic model and corresponding vocoder. Verify that all components are available and licensed for this use. Do not feed a sung guide through the old speech time stretcher. Use zero additional transposition for a guide already in the intended register. Keep the guide's timing and pitch available for review.
3. Compare the existing route, native sung guide and converted take separately. Log route, model versions, peak memory, latency and failure reason. Stop a pilot on failure so a speech fallback cannot masquerade as a successful synthesis test. Keep all writes in a separate test directory.
4. Compare Waiting, Raindrops, Together and Empty Kitchen on identical material with matched loudness. Include a fresh held-out phrase. Check word and vowel retention, pitch, onset timing and Mousey reference similarity. Listen blind for stiff vowels, abrupt joins and identity changes. A passing acoustic score is insufficient. Keep the production route unchanged until user preference is repeatable. Natural marks can protect a region within a take, but a fresh synth cannot guarantee identical samples from a different recording.
5. For direct training collect dry isolated singing with explicit rights and voice-provider consent. Include connected phrases, sustained vowels, register changes, soft and firm attacks and fast consonants. Split by source session before segmentation. Annotate phoneme boundaries, syllable grouping and note timing. Verify alignments by ear. Do not use the rejected robotic takes as target performances or treat listener marks as audio labels for a new singer.

## References

- [DiffSinger training data and model inputs](https://github.com/openvpi/DiffSinger/blob/main/docs/BestPractices.md)
- [Project terms and consent notice](https://github.com/openvpi/DiffSinger#disclaimer)
- [OpenUtau DiffSinger support](https://github.com/openutau/OpenUtau/wiki/DiffSinger-support)
- [NNSVS research toolkit](https://github.com/nnsvs/nnsvs)

## CHiAKi pilot results

Guide Vocal: CHiAKi (DiffSinger) v1.8.3. [Official page and terms](https://chiaki.ch/en/character/chiaki). The downloaded archive includes the binding terms in Chiaki/terms.txt. [Pinned source](https://huggingface.co/chiakic/chiaki-diffsinger/tree/284a6806999769eb1f5845c725583246ca10fcb3). Keep the archive local and outside packaged resources.

The original 451,352,979-byte ZIP is the only new model storage. The scripts use the existing CPU ONNX runtime and read models from the archive one at a time. Both check for 20 GiB free at startup. Windows paging can still increase during inference. Run scripts/svs_pilot.py followed by scripts/check_svs_pilot.py using data/music-tools/Scripts/python.exe with -B for the two saved examples only. Each run replaces pilot WAVs. Diffusion results can vary.

The first Waiting guide matched the transcription. The converted take was heard by the recognizer as “with you” in place of “waiting.” Both Raindrops takes failed exact transcription. Mean reference cosine similarity was 0.727 and 0.743 after conversion versus 0.628 and 0.619 for the previous vocals. This is not a naturalness score. Neither converted example cleared the release bar. The next experiment should compare English phone boundaries and consonant retention before and after conversion on the same guide. No training, automatic fallback, model embedding in releases or default route changes.

### English conversion pilot

Run svs_pilot.py --english with the music-tools interpreter for syllable timing, then check_svs_english.py convert and check_svs_english.py preview in separate processes. Preview checks the transcripts of both excerpts. Keep the tested files for comparison because synthesis can vary across runs. The Raindrops edit is specific to the saved timing and requires listening review after regeneration.

Waiting used gentle Mousey v2 throughout. Raindrops retained the earlier score vocal except for the vowel interiors of Rain and skin. Both preview transcripts matched. The fully converted Raindrops failed, starting with the guide. Reference similarities were 0.695 and 0.618 respectively. These are descriptive scores only. No default voice changes.

Guide Vocal: CHiAKi (DiffSinger) v1.8.3
### Raindrops opening with full conversion

Run scripts/raindrops_check.py with guide, convert and finish in separate music-tools Python processes. The saved story-full.wav uses only the opening score, the local CHiAKi guide and its complete Mousey v2 conversion. This phrase-specific test separates the stop and R sounds, adjusts the unstressed vowel and final consonant in pavement's, and applies smoothed high-band gain to converted audio while protecting vowel interiors. No prior score audio enters the pipeline.

The final 3.013 second file matched all five words and scored 0.6373 mean similarity against the approved singing references. This is a proxy for voice identity. Listen before promoting. The older hybrid remains available. Regenerating the stochastic guide may change the outcome.

Guide Vocal: CHiAKi (DiffSinger) v1.8.3
### English automatic transfer pilot

Run the music-tools Python interpreter with scripts/svs_auto.py run composition-2 to test a saved report phrase. Arguments take the score folder name and zero-based phrase number. Use separate processes for the guide, Mousey v2 conversion and review. The run command handles these stages and retries rejected lines once with compact consonant timing. Existing pilot outputs with the same test names may be replaced. The latest review JSON identifies the selected file. A null selection means no approved output for that run.

The pilot preserves converted vowel cores and adjusts the converted signal using the fresh guide's frequency envelope. For an isolated last-word error it limits the correction to that word when alignment matches. It requires exact normalized transcription, mean reference similarity of at least 0.60 and no more than 0.08 similarity loss. These are experimental thresholds. Listening review is still needed. No previous vocal take or new model is required.

The Waiting longing line passed directly and hoping passed after correction. Together and Empty Kitchen still need work. The offline check_svs_transfer.py compares against the saved Raindrops output. This is a separate pilot and does not change the installed app.

### ContentVec pronunciation pilot

scripts/svs_content.py uses a temporary inference hook on the local Mousey v2 converter. The original guide determines pitch and loudness. A lower-register guide supplies ContentVec features only. The mix setting maps shortened phone boundaries to the original timeline and crossfades features into the ordinary lower-register features over 60 ms. No waveform splicing or training is involved.

Use the music-tools interpreter and the existing auto guide WAV and timing JSON. For Together the arguments are "lower independent_song-0 low7", "render independent_song-0 low7" and "review independent_song-0 low7". For Empty Kitchen use "lower artist-0 cap7 low7", "render artist-0 mix16" and "review artist-0 mix16". Skip lower to reuse saved references. Regeneration is stochastic. These settings were selected on the opening lines only. The installed converter remains unchanged.

Both excerpts transcribed exactly with and without 200 ms of extra silence. Similarity to approved singing examples was 0.705 and 0.680 respectively. This does not establish perceived naturalness.

Guide Vocal: CHiAKi (DiffSinger) v1.8.3

### Complete vocal previews

Use the music-tools interpreter with scripts/svs_songs.py run. This pilot expects the two original saved scores and their previously verified opening conversions. It reuses identical chorus scores, ranks the other phrases by the 0.60 voice threshold, word errors and reference similarity, then checks the assembled WAVs. Outputs under work/practice-e2e/svs-pilot/whole are previews, including when no exact match passed. Companion JSON records isolated and full transcription. Reuse the cache only for these unchanged inputs.

Together is 13.701 seconds. Check the turn beginning “now it ends” and the ends of both choruses. Empty Kitchen is 14.979 seconds. Check the opening in context and the end of “warm”. Each vocal uses 240 ms between phrases and short edge fades. No backing track. The installed app is unchanged.
Guide Vocal: CHiAKi (DiffSinger) v1.8.3

### Automatic English word review

The whole-score pilot run now invokes scripts/svs_word_repair.py after assembly. For another local score, run the music-tools Python interpreter with scripts/svs_word_repair.py REPORT.json STEM.wav. Supply --phrase N for a single zero-based score line or --gap MS for a uniform gap other than 240 ms. Use a current 40 kHz mono PCM16 Mousey v2 vocal, exactly aligned with the report phraseScore, one note per syllable and English dictionary entries. The current stem is the edit target. No older performance is loaded. The approved singing embedding file is used for similarity only.

The pilot transcribes the stem, aligns disagreements to score words and renders bounded alternatives from the lyrics and notes. It checks word errors and reference similarity, then crossfades only the selected ranges. The review JSON lists actual changes, unresolved words and a second check using 200 ms of silence at both ends. Inspect context disagreements by ear. A changed transcript can affect words outside the edit. The sidecar output field identifies a new preview for that run. Repeated runs on the same input reuse the preview and report filenames. No installed desktop settings are changed.

Verification covered Waiting phrase 2 and the Together and Empty Kitchen pilot stems. The padded check disagreed on the untouched Together opening. Run scripts/test_svs_word_repair.py for the offline unit checks.
Guide Vocal: CHiAKi (DiffSinger) v1.8.3

### Saved performance realism review

Run scripts/svs_realism.py with the music-tools interpreter and one or more existing mono PCM16 40 kHz score vocals. The default report.json is beside each vocal. Use --report with one vocal for a matching external score report. Use --preserve SECONDS repeatedly to exclude notes containing listening marks. This pilot assumes 240 ms phrase gaps and checks total alignment before editing. It uses no synthesis. It writes a separate -realism.json and only writes a -realism.wav preview if a change passes. Repeating the same input reuses the output names.

The score texture detector screens stable vowel interiors for low movement or persistent narrow ringing. It does not assess every sound. The local editor follows existing amplitude direction or cuts a narrow upper peak. The first small candidate that reduces the measured flag must also preserve the isolated transcript and pass reference similarity checks. A matching transcript can still contain earlier errors. Listening remains necessary. The desktop app does not invoke this pilot. Run scripts/test_svs_realism.py for unit tests.

### Feedback-guided review of saved performances

Run scripts/svs_listener.py with the music-tools interpreter, a local singing library folder, Music Studio artistic feedback JSON and one or more original job IDs. The source folder must match the feedback library. For the desktop replay use exports/singing/feedback-qa-1224 work/listener-desktop/reopened-feedback.json original-1 original-2. The standalone pilot rebuilds preferences from the supplied marks each run. It does not train or modify model weights. Use the JSON preview field to identify outputs under work/listener-previews. Repeating a job ID reuses its output names.

Direct marks override transferred preferences. Repeated lyrics with matching note, vowel, pitch, duration and mood can inherit a mark. Other matches follow the existing listener vote policy. Natural notes stay untouched. Ringing and rigidity scores are heuristic measurements. Improved scores still need human review. No live desktop changes. Run scripts/test_svs_listener.py against the local desktop replay fixtures.

### Automatic listener transfer in the desktop source

Mousey v2 score exports apply the listener pass after delivery and tone selection. It uses the winning PCM and actual pauses. Already marked score notes retain their existing listener handling. Candidates must pass the phrase identity check, preserve or improve the whole vocal transcript, and avoid reducing per-line matches or adding uncertain syllables. Accepted changes appear in scoreReview[].listenerTransfer.

Mousey v2 cover and conversion jobs check sustained voiced regions in the converted mono lead before mixing. The cover pass checks voice similarity and compares transcripts on eight-second regions. The existing English recognizer is an imperfect guard for unfamiliar languages. Low-confidence, short, unvoiced or unsupported audio may remain unchanged. Changes appear in voiceProfile.listenerTransfer. Studio shows the number of accepted notes when available. Instrumentals, harmonies, other voice profiles and mixed-only generator outputs are outside this pass.

The local file data/custom-voice/mousey-v2-rvc-trial-v1/listener-texture-v1.json contains numeric measurements from the three earlier listening marks. It contains no audio and is not shipped in the installer. A valid live Studio example replaces imported examples of its label. Removing Studio marks restores the imported baseline for that label. Both a natural reference and an issue reference are required. Missing feedback, low space or a failed optional pass leaves the regular performance intact. No extra preview stems are retained by this integration. Existing test previews are independent of the runtime.

Run scripts/test_singing_preferences.py using the music-tools interpreter. The installed desktop copy needs an updated application build to use these source changes.
