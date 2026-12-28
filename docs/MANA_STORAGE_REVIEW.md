# Mana workspace storage review

After removing four executable snapshots, three reproducible conversions and the duplicate test payloads, the workspace measured about 86.2 GiB (92.5 GB) in logical file sizes. Hard links and filesystem compression can change physical use. Sizes below are rounded. Nested entries overlap. This is a workspace review. Installed app data elsewhere on Windows was left alone.

| Folder | GiB | What it contains and why it was kept |
| --- | ---: | --- |
| data | 35.49 | Local AI models, sound libraries and Python environments |
| data/applio-training | 13.25 | Mousey v2 conversion uses engine and offline-overlay in scripts/trained_voice.py. The separate runtime and 3.27 GB wheel support offline setup. |
| data/melodyflow-models | 4.64 | Older music experiments. References found in work scripts and project history. No direct path reference found in current scripts, src or src-tauri/src. The original downloads are preserved. The three generated GGUF files were reproduced offline and matched by SHA-256 before deletion. Before rerunning the old experiments, run data/music-tools/Scripts/python.exe -B work/prepare-melodyflow-models.py from the project root. This recreates about 2.38 GB. |
| data/instrument-samples | 3.46 | Instrument rendering in scripts/arrangement_replacement.py |
| data/AudioSep | 3.38 | Optional source separation in scripts/fine_separator.py |
| data/english-phones-v1 | 1.18 | Local pronunciation checks in scripts/singing_score.py |
| exports | 28.15 | Finished work, intermediate audio, backups and release materials |
| exports/singing | 17.79 | Songs, stems and work audio. Some original exports are also used by scripts/singing_identity.py. Keep complete projects together. |
| exports/images | 4.88 | Image exports |
| exports/native-acceptance-20261219 | 2.62 | Portable backup, separate JSON backup and a test restore. All 274 restored payloads matched the ZIP by SHA-256. Restored metadata differs. Keep the archive and metadata. Removed only the 274 duplicate payloads. Use the ZIP for a fresh restore. The isolated test folder is no longer a complete restore. |
| src-tauri | 10.20 | Desktop source and build outputs. The debug tree also contains 1.43 GiB of data. Avoid clearing the whole target directory. |
| work | 6.27 | Development and art sources, tests and audition materials. Town events account for about 4.63 GiB. |
| .git | 3.20 | Project history |
| public and dist | 2.39 | Frontend source assets and built distribution |

In the first cleanup, only mana.exe in the four exports folders named mana-listening-20261220, mana-phrasing-20261220, mana-singing-style-20261220 and mana-word-review-20261220 was removed. The latest release executable, pre-practice-desktop rollback, setup installer and offline PyTorch wheel were verified present. The four removed executables cannot be launched from those folders anymore.
