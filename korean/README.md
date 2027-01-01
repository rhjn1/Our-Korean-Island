# Korean

A backup of what's been learned in a private Korean app, and the words its
home screen widget shows. Saved once a day, when something has changed.

- `progress.json`: how well each word, pattern and hanja root is known, and the
  day it last came up. For songs, only the timings and how far along.
- `cards.json`: the words met so far, for the widget.
- `words.json`: the app's words with their meanings and example sentences.
- `letters.json`: the shapes of the 2,350 common hangul syllables, from Noto
  Serif KR (Copyright 2012 Google Inc., SIL Open Font License 1.1).
- `update.mjs` makes the first two from the app's saved ratings, and
  `words.mjs` makes `words.json` from the app's own files.
- `island.mjs` turns words practiced in Our Korean Island into the app's words,
  so that they count there too. What it makes isn't kept here.

This is public: no names, no lyrics, no recordings, no times of day.
