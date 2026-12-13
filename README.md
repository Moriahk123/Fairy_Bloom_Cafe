# Fairy Bloom Cafe

The active game is the browser-based 3D version.

## Project layout

- `index.html` loads the browser game.
- `game.js` contains game state, 3D scene setup, gameplay, and UI behavior.
- `style.css` contains the browser UI styles.
- `main.py` and `fairy_bloom_cafe.py` are standalone Pygame prototypes; they are not used by the browser game.

## Run locally

From the project directory, start a static server:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000` in a browser. The browser game imports Three.js from jsDelivr, so an internet connection is required.

Game progress is saved in browser local storage.
