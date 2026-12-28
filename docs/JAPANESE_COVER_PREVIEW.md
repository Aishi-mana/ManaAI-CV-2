# Mana Japanese covers

## Whole-song mode

Double-click **Japanese Full Cover.cmd** in the project folder and choose a local WAV, MP3, FLAC or OGG. You can also drop one song on the launcher. Keep the console open until it prints **Ready**. Processing can take several times the song duration. No subscription or internet access is needed.

Open the new **exports/singing/Japanese-full-…** folder. Play **Mana-guide-mix.wav** for the cover, **Mana-score.wav** for the isolated voice or **instrumental.wav** for the separated backing. The launcher leaves the original audio unchanged and does not modify your library.

The desktop source also includes **Music Studio → Create Cover → Sing full Japanese cover**. This button requires a desktop build containing the change. Choose **Mousey v2**, **Original instruments**, **Whole song**, **Separate voice & instruments** and **Lead only**. Listen before saving to the library.

The worker keeps the original timing and processes approximately 36 seconds at a time. It uses the existing local multilingual Whisper model and pitch tracker. CHiAKi sings recognized phrases, then Mousey v2 converts the result. If the reading or alignment is unusable, the worker converts the separated vocal directly through Mousey v2. Check **japanese-review.json** for each section's mode, detected text and fallback reason. Recognition can produce plausible but wrong words. Isolated backing vocals and harmonies may be lost during separation.

### Automatic Japanese lyric review

Whole-song mode compares the separated singer with the full mix using a second offline recognition pass. It checks a shorter opening if the two disagree. The second pass uses the local GPTSoVits Python environment and its cached faster-whisper small model. If the second pass is unavailable, the original transcription remains available and the section is marked for review.

Mana also compares the sound of returning lines against earlier sections of this song. An earlier reading can help only if the current audio matches closely and at least one current recognition pass heard that reading. Corrections you supply take priority. No readings from other songs are imported.

The completion message counts automatic edits and uncertain sections. The two counts can overlap when only part of a phrase was corrected. In **japanese-review.json**, compare **initialKana** with **kana** and check **evidence**. A **prefix only** edit preserves the original ending. **Uncertain** means the readings disagreed. **Single pass** means secondary evidence was unavailable. These checks can still miss a mistake when several passes hear the same wrong word.

### Correct individual sections

Copy **corrections.txt** from the output folder next to the original recording. For **Song.mp3**, name the copy **Song.ja-kana.txt**. Keep the time and vertical bar unchanged. Add phonetic kana after the bar only for sections that need correction. For example, **0.000|さくらさくら**. Leave the other lines blank after the bar. Use わ for the particle は and え for the particle へ. Save as UTF-8. Run the same source again to make a new full mix. If you change the source audio, remove the old correction file first because the times can change.

### Disk space

Each minute produces approximately 23 MiB of audio. The worker checks for the remaining output size plus 96 MiB of scratch space above the 20 GiB reserve. Other programs and Windows may still use space. The check runs again as the song progresses. Temporary stems are removed on completion or a normal error. If you forcibly terminate the worker, interrupted output folders may still contain temporary files.

## Short preview mode

This workspace tool runs locally on this PC without ChatGPT, a subscription, or an internet connection. Keep the project folder, its Python environment, installed voice models, FFmpeg and the files under data. It runs separately from the installed Mana app.

## Make a preview

1. Open the project folder and double-click **Japanese Cover.cmd**. Choose a local song you can use. Dropping one audio file onto the launcher also works.
2. Type the start time in seconds just before a clear Japanese vocal line. Press Enter for the beginning. The default excerpt is ten seconds.
3. Wait for **Ready**. The folder opens on completion. Each run gets its own folder under **exports/singing/Japanese-cover-…**. The source stays unchanged.
4. Play **Mana-cover.wav** for the mix or **Mana-score.wav** for the isolated vocal. The isolated file removes the intro and puts short gaps between phrases. The mix uses the detected start times.

The launcher separates the lead and backing, transcribes the lead in Japanese, estimates the notes, sings with CHiAKi and Mousey v2, then mixes the new vocal with the separated instrumental. Temporary stems are discarded after a normal run. Keep at least 20.52 GiB free on C before starting. Run one preview at a time.

## Fix wrong words

Open **reading.txt** in the preview folder. Check the sounds against the recording. For a file called **Song.mp3**, save the corrected phonetic kana as **Song.kana.txt** next to the original audio, in UTF-8. Run the same start time again. Move the sidecar away before testing another section. Use わ for the particle は and え for the particle へ. Use one continuous line unless there is a clear pause between phrases.

If the melody is off, try a start closer to the first word, or a shorter clip without overlapping voices. A shouted, whispered or very short syllable may have too little pitch to align. If no clear pitch is detected, the job can stop instead of producing a misleading cover. Preview files have no automatic guarantee of correct words, pitch or voice identity.

## Optional PowerShell commands from the project folder

For a six-second preview starting 35 seconds in, replace the example path with your recording.

```powershell
& .\data\music-tools\Scripts\python.exe -B -u .\scripts\japanese_cover_preview.py "C:\Music\Song.mp3" --start 35 --seconds 6
```

To repeat the local Sakura test with its known reading, run the following command. The source is a synthetic CHiAKi performance of a traditional song with a newly arranged accompaniment.

```powershell
& .\data\music-tools\Scripts\python.exe -B -u .\scripts\japanese_cover_preview.py .\exports\singing\Sakura-cover-reference\source.wav --start 0 --kana .\exports\singing\Sakura-cover-reference\reading.txt
```

For separate stems, use the isolated lead as input and add **--backing** followed by the aligned instrumental path. Both use the same start and length. Supported excerpt length is 1.2 to 12 seconds.
