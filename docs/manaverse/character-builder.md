# Character builder

Open **More → Character builder** in Mana. The first project is modular Luna. Other residents, including the children, start as blank projects so adult artwork is not copied onto them.

The base body uses opaque underlayers. Luna's starter has a fitted camisole-and-shorts base; children's future body artwork should use a covered tank-and-shorts base. Clothing sits on top of those layers. Dress/one-piece, bottom, top, sleeves, shoes and hat slots can support future outfits, including appropriate beachwear, without regenerating the face or walk.

## Fit a character

Select a part in the list or on the canvas and drag it into place. Drag its lower-right corner handle to resize it; the picture-proportions checkbox controls whether both dimensions stay linked. Drag the dedicated grip beside a part to change stacking order, with undo support. Grip buttons also accept Up/Down arrow keys. Later rows draw in front. Drag the circle above the selected part to rotate around its center; hold Shift to snap to 15-degree steps. Part controls draw over the other artwork so they remain reachable. The list itself can be resized vertically. Drag the dividers between panels to adjust their widths (or focus a divider and use arrow keys). Preview size and Fit preview adjust only the view, so the full character can fit without changing saved part dimensions. Position, dimensions, angle, layer order and joint attachment are also editable in the inspector. Picture proportions stay locked by default. Joint markers can be dragged to move attached body and clothing parts together. Undo and redo retain the last thirty project edits. Use **Stand still** for neutral fitting or pause the animation on a frame to inspect it.

Transparent PNG/WebP parts can be imported, including separate blink artwork. Replacing a head clears its old blink image so another face cannot unexpectedly appear. **Base body only** hides the outfit and shows the covered foundation. Outfit copies share identity layers but retain their own clothing placements.

## Animate

Choose **Animate**, select a joint, move or rotate it, and choose **Save pose at this frame**. The sixteen-frame timeline marks saved poses. Each keyed joint interpolates independently, including across the loop boundary; rotation takes the shortest path. Unkeyed joints retain the chosen shared walk or still starting movement. Add clips, rename them, adjust frame duration, play/pause or step frame by frame. Reduced-motion preference disables automatic playback while manual stepping remains available.

## Clean up artwork

Select an imported or starter part and choose **Edit pixels / cleanup**. This opens the raster workspace with brush, eraser, fill, eyedropper, magic wand, rectangle and lasso selections. Brush size, hardness, opacity, tolerance and transparent-pixel locking are adjustable. Space or the middle mouse button pans; the wheel zooms.

Drag cleanup layer grips to reorder them; focused grips also accept Up/Down arrow keys. Use paint layers for corrections, alpha masks for reversible hiding, and the layer inspector for ordering, opacity, blending, rotation, scaling and flipping. Selection operations include adding, subtracting, intersecting, inverting and feathering. Cleanup controls remove faint pixels or isolated specks, adjust colors, and crop or resize the artwork. Crop and canvas changes preserve the part's registration on the assembled character. Merge down requires both layers to be visible and unlocked.

**Apply cleanup** saves the flattened part and its editable layers into the builder project. The original image and placement remain available through **Restore original part**. **Save draft & back** keeps unapplied work separately; reopening the same part recovers it. Export PNG produces transparent artwork, while Export layers retains the editable stack as JSON. Documents support up to twelve layers on a 2048 × 2048 canvas. Builder saving and backups retain applied layers.

Shortcuts: V move, B brush, E eraser, W wand, M rectangle, L lasso, G fill, I eyedropper, H hand; Ctrl+Z undo, Ctrl+Shift+Z redo, Ctrl+A select all, Ctrl+D deselect, Ctrl+C/X/V copy/cut/paste, brackets change brush size, and Delete clears selected pixels. The assembled preview lets you check a cleanup before applying it. These edits remain review artwork until the modular character is approved for the town.

Validation: `tests/part-pixel-editor.test.cjs` checks selection, alpha cleanup, registration and portable document validation. `scripts/inspect-part-pixel-editor.cjs` exercises real canvas painting, erasing, undo/redo, masks, crop/apply, PNG export, locked layers, draft recovery and responsive layouts in an isolated browser.

## Save projects

**Save projects** persists positions, uploaded artwork, outfits and animation clips. **Save & back to chat** waits for native saving before closing. Projects are included in normal app backups; older backups gain the default Luna project. Standalone project JSON export includes uploaded pictures, and import creates a separate copy rather than overwriting a project.

Builder projects remain review projects. Saving does not replace town residents or change their routines. The full modular pose set and age-specific body artwork still need review before promotion to the town.

Validation: `tests/character-builder.test.cjs` covers roundtrips, interpolation, independent keyed joints, safe part sources, covered-base metadata, blank new characters and backups. `scripts/inspect-character-builder.cjs` exercises the actual builder UI in an isolated browser profile, including pointer dragging, undo/redo, custom poses, saving/reopening, image import, project export/import and narrow layout. The native store test checks the builder section survives database save/reload.
