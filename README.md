[![make.fun bounty](https://make.fun/badge/u-luna-dev-proud-cat-obvious-crime-scene-wordless-588862d8.svg)](https://make.fun/bounty/u-luna-dev-proud-cat-obvious-crime-scene-wordless-588862d8)
[![Rank](https://make.fun/badge/u-luna-dev-proud-cat-obvious-crime-scene-wordless-588862d8/86898901/proud-cat-crime-scene/rank.svg)](https://make.fun/bounty/u-luna-dev-proud-cat-obvious-crime-scene-wordless-588862d8)
[![Reward](https://make.fun/badge/u-luna-dev-proud-cat-obvious-crime-scene-wordless-588862d8/86898901/proud-cat-crime-scene/reward.svg)](https://make.fun/bounty/u-luna-dev-proud-cat-obvious-crime-scene-wordless-588862d8)

# A Clean Record

A wordless illustration for the make.fun Proud Cat, Obvious Crime Scene contest. A tuxedo cat proudly presents the evidence.

## Render

Use Node.js 22.18 or later. No install, network access, or image assets are needed.

```sh
OUTPUT_DIR=./out node main.ts
```

Open `out/entry.png` to see the 1024 × 1024 illustration. With no `OUTPUT_DIR`, the renderer writes to `/output/entry.png`.

## Test

```sh
node --test
```

The test renders into a temporary directory and checks the PNG signature, dimensions, and 1 MiB size limit.

## How it works

`main.ts` draws cubic curves and ellipses at triple resolution with a scanline rasterizer. A seeded generator scatters the soil. The renderer averages each 3 × 3 block into one pixel and encodes the PNG with Node's built-in zlib module.
