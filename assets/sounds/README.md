# assets/sounds

This folder is intentionally empty.

Ambient sounds (rain, piano, fireplace, ocean) are synthesized live in the
browser with the Web Audio API — see `js/sound.js`. This keeps the app
fully self-contained with no missing or placeholder audio files.

If you'd like to use real recordings instead, drop `.mp3` or `.ogg` files
here and load them with `AudioContext.decodeAudioData()` inside
`SoundEngine.play()` in `js/sound.js`, replacing the relevant
`_playRain/_playOcean/_playFireplace/_playPiano` method.
