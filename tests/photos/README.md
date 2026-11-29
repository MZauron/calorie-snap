# Test photos (T12)

Optional: the owner started with Sonnet without this comparison (Q8, 2026-11-29). To compare the models later, use about 20
meal photos. The photos, `photos.csv` and the results stay on this laptop: git ignores everything
in this folder except this file.

1. Put the photos here (JPEG, PNG or HEIC, straight from a phone). Avoid faces, documents and screens.
   A good mix: 5 home-cooked plates, 4 restaurant or takeout meals, 3 packaged foods, 3 breakfasts, 2 snacks, 2 drinks, and
   1 photo with no food in it (0 kcal).
2. Make `photos.csv` next to them, one line per photo: the file, what it is (no commas), and your own kcal estimate from the
   label, a recipe or a kitchen scale.

   ```
   file,name,kcal
   IMG_0001.HEIC,Two slices of margherita pizza,520
   IMG_0002.jpg,Empty table,0
   ```

3. `npm run compare:photos` checks the list and makes no calls. `npm run compare:photos -- --run` makes the paid calls, one per
   photo and model, with the key in `.env.local` (`scripts/set-anthropic-key.sh`).

Each photo first goes through the same shrinking as in the app (1568 px JPEG), which also drops its location and other details.
The results table goes to `results.md`: fill in "Name right?". Check it before sharing it: it has your meal descriptions and kcal.

## What the photos are

To fill in when the photos are chosen (general descriptions only).
