# Dynamic Media Image – DA panel

Properties panel for the `dynamic-media-image` block in Document Authoring (DA).

## What it does

- Shows the block's fields from its model in `/component-models.json` (id `dynamic-media-image`): Image, Alt Text, Enable Smart Crop, Preset, Border Settings (Extend, Border Color, only when Preset is "Border with Color"), Rotate, Flip, Crop, Advance Parameters, DM Playground.
- The Image field opens the AEM Assets selector with a **Repository** dropdown:
  - **delivery-…**: approved Dynamic Media assets. The selector browses the author repository with a locked *Asset Status: Approved* filter, checks the asset is approved with activation target *Delivery*, and stores `https://delivery-…/adobe/assets/<urn:aaid:aem:…>/as/<name>.<ext>`.
  - **author-…**: all assets. Stores the publish URL `https://publish-…/content/dam/…` (the asset must be published; the block only renders Dynamic Media URLs).
- Only active when the cursor is inside a `dynamic-media-image` block. Anywhere else it shows a notice and no picker.
- Saves into the block automatically (block replacement through the DA SDK).

Requires DA **New Authoring** (live document and block replacement). In the classic editor it shows a notice.

## Setup in DA

**Site config** (`https://da.live/config#/<org>/<site>/`):

`data` sheet (same keys `tools/content-assistant` uses):

| key | value |
|---|---|
| `aem.repositoryId` | `author-pXXXX-eYYYY.adobeaemcloud.com` |
| `imsorg` | IMS Organization ID that owns that AEM environment, e.g. `0123456789ABCDEF01234567@AdobeOrg` |

`library` sheet:

| title | path | experience |
|---|---|---|
| Blocks | `/docs/library/blocks.json` | |
| Dynamic Media Image | `/tools/plugins/dynamic-media-image/dynamic-media-image.html` | `fullsize-dialog` |

Do not title the panel "AEM Assets": DA reserves that name for its built-in picker.

**Blocks library** (to insert the block from Library → Blocks):

- `/docs/library/blocks` sheet with a row `name` = `Dynamic Media Image`, `path` = the page below.
- `/docs/library/blocks/dynamic-media-image` page containing an empty `dynamic-media-image` table with 10 rows: empty, `false`, empty × 7, `true`.

## Using it

1. Turn on **New Authoring** in DA.
2. Insert the block from **Library → Blocks → Dynamic Media Image**.
3. Click inside the block and open **Panels → Extensions → Dynamic Media Image**.
4. **Select asset**, pick an approved image, set the options. Changes save automatically.

Authors must be signed in to DA in the Adobe organisation that owns the AEM environment; otherwise the selector answers 403.

## Block rows

1. Image link (`href` = URL, `title` = alt text)
2. Enable Smart Crop · 3. Preset · 4. Extend · 5. Border Color · 6. Rotate · 7. Flip · 8. Crop · 9. Advance Parameters · 10. DM Playground
