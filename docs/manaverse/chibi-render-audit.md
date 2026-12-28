# Chibi rendering audit — December 3, 2026

The audit uses the shipped CSS, sprite components, asset mappings and player hook in headless Chrome. It does not load or modify a user save. Desktop inspection could not start (`failed to write kernel assets: The system cannot find the path specified`), so this is a browser rendering audit rather than a completed walkthrough of the native app.

## Character sizes across maps

All 35 map layouts were checked at panel widths 480, 900 and 1440 and zoom settings 50%, 100% and 150%: 315 configurations and 10,080 actor-width measurements. The matrix includes normal and managed resident wrappers, Aishi, and Pet Bot. All use the shared scene scale. Eight poses were also checked on each map, including sleep, with no missing active pose files or pose-specific width changes.

Old sleeping CSS excluded characters from measured world sizing and separately resized Luna, Lyra and Mira. The shared sizing rule now covers sleeping actors and wins over these legacy rules. Sleeping retains its own bed position and orientation.

## Action poses and walking

Luna and Lyra's home renderer and the original park residents now use the same action lookup as managed residents. Luna reading with Aishi shows a book rather than her old writing lookup. Mana's park sketching shows her drawing rather than thinking. Mana's shared renderer also preserves sleep and play poses instead of falling back to idle.

The workforce renderer no longer translates activities through an extra global-time animation clock. It supplies the actual activity to the shared renderer, which owns the local walking/blinking cycle. Work props remain restricted to actual work plans.

All sixteen human walk strips were visually reviewed. Browser samples verify resident frame progression, walking tags and reduced-motion freezing. Office Coffee retains her eight-frame alternating walk. A separate browser fixture mounts the actual player hook, verifies Aishi's two atlas walk phases, checks unchanged width, and confirms cancellation returns to idle. New reading, thinking, sketching and signature drawings remain within 8% of each character's registered standing-art height, allowing normal pose/head motion without large scale jumps.

Reproduce with `node scripts/audit-chibi-render.cjs` and `node scripts/audit-player-sprite.cjs`. Reports and review images are written under `work/town-events/chibi-audit/`. These fixtures verify renderer behavior; furniture occlusion, every live interaction and every natural schedule transition still require native-app observation.
