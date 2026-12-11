# Style reference images for the JANKS client CRM

These illustrations were extracted from the 2025 LightWay order-form templates the CEO provided. They are the pictures that must appear next to (or on) each style choice on the remade client page.

Layout:

- `suit/` — jacket, trousers and vest option drawings, vest style gallery, monogram font sheets
- `shirt/` — collar, cuff, pocket, placket, bottom, pleat, contrast and monogram-position drawings
- `coat/` — coat/tailcoat option drawings (many overlap the jacket set), plus recommended front styles 1–21 and back styles A–K
- `manifest.json` — maps every file to its source workbook, form cell, section and option label

Naming: `{cell}_{option-slug}.png` (or `.jpeg`). A few files are still named from the source media id where the form cell had no adjacent label; use `manifest.json` for those.

Shared artwork to reuse rather than duplicate:

- The blue “Special Design” placeholder (a boxed “Special Design” tile) is used wherever the option is “attach a picture”.
- Monogram font specimen sheets (fonts 1–8 in blue, 21–28 in green) sit beside the Font dropdown.
- 77 unique drawings are byte-identical between the suit and coat workbooks; prefer the `suit/` copy for shared jacket-like options and the `coat/` copy for coat-only styles.

Do not show any LightWay / Thelightway branding from the original templates on the JANKS admin UI. The drawings themselves are the style language to keep.
