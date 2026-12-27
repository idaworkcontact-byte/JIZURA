# Third-party notices

## mp4-muxer 5.2.2 (bundled)

`vendor/mp4-muxer.min.js` is embedded in `index.html` and is used to write MP4 files.
Source: https://github.com/Vanilagy/mp4-muxer — licensed under the MIT License:

```
MIT License

Copyright (c) 2023 Vanilagy

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## MediaPipe Tasks Vision 0.10.21 with the selfie multiclass, pose landmarker (lite) and interactive segmenter (magic touch) models (in `vendor/mediapipe/`)

`vision_bundle.mjs`, `wasm/vision_wasm_internal.js`, `wasm/vision_wasm_internal.wasm` (npm package `@mediapipe/tasks-vision`)
`selfie_multiclass_256x256.tflite`, `pose_landmarker_lite.task` and `magic_touch.tflite` are loaded by the page when a person or an object is cut out of a photo or a video.
The only change made to them: the source map reference at the end of `vision_bundle.mjs` was removed.
Source: https://github.com/google-ai-edge/mediapipe — Copyright The MediaPipe Authors, licensed under the Apache License 2.0
(full text in `vendor/mediapipe/LICENSE`).

## BiRefNet lite and web-bg-removal 0.1.1 (in `vendor/birefnet/`)

`index.js`, `chunk-T36ETSJO.js` and `birefnet_inference-QIQIYMD2.js` come unchanged from the npm package `@katana-video/web-bg-removal`
(https://github.com/katana-video/web-bg-removal, MIT License, Copyright (c) 2026 Katana Video, Inc.; full text in `vendor/birefnet/LICENSE`).
`model.f16.bin` and `manifest.f16.json` are BiRefNet_lite (bb_swin_v1_tiny, epoch 232; https://github.com/ZhengPeng7/BiRefNet, MIT License,
Copyright (c) 2024 ZhengPeng), converted for that package from the ONNX file in the rembg v0.0.0 release: batch normalisation folded in,
channels padded to multiples of four, weights stored as 16-bit floats. `vendor/birefnet/WEIGHTS_LICENSE` names the source of the weights.

## Fonts (not bundled)

The web app loads the following typefaces at runtime from Google Fonts (https://fonts.google.com/); they are not
included in this repository. They are distributed by their authors under the SIL Open Font License 1.1:
Noto Sans JP, Noto Serif JP, Dela Gothic One, Zen Kaku Gothic New, Zen Old Mincho, Kaisei Tokumin,
M PLUS Rounded 1c, Mochiy Pop One, DotGothic16, Yuji Syuku, IBM Plex Mono, IBM Plex Sans JP.
