# Shaders that work here and fail on somebody's phone

Files: all GLSL in `src/game/real/` (`materials.ts`, `surfaces.ts`, `air.ts`, `sea/`, `surf/`, `pool/`, `grotto/`, `town/`, `rooms/`, `games/`, `cast/`, `hero-*.ts`, `shaders/`) and Maple Harbor's own (`src/editions/en/game/real/`). Notes: `status/phones-2.md`, `computers.md`, `tools/real/shader_list.mjs`, `shaders.mjs`.

Get every program the two games really build, both tiers, as text (`shaders.mjs` or your own hook on `gl.shaderSource`), and go through them by program and by eye:

1. **Undefined on phones**: `pow` of a negative number, `sqrt` below 0, `log(0)`, `normalize` of a vector that can be 0, `smoothstep` with equal or swapped edges, `atan(0, 0)`, `mod` by 0, division by what can be 0, `clamp` with swapped limits, values read before they were set, `out` parameters not set on every path.
2. **Mip levels**: a texture read in a branch that depends on the pixel, after `discard`, in a loop that ends early, or with coordinates that jump (`fract`, `mod`, `atan`) without gradients of its own: speckles and lines on phones. Use `textureGrad` or read before the branch.
3. **Precision**: `mediump` (16 bits on phones: 0.001 of 1, 1 of 1000) for metres, seconds, depths, pixel numbers, noise coordinates. Clocks that grow: what is `sin(t * 40.)` or `fract(sin(dot()) * 43758.)` after two hours in 32 bits, what does noise look like far from the middle of town?
4. **Limits**: textures per program (16), vectors handed from vertex to pixel (15 of four numbers), uniforms per program (224 vectors for pixels), length of the text, loops that depend on values, samplers in arrays with a changing index.
5. **NaN and more than white**: one bad pixel spreads through blur and glow over the whole picture. Where can one come from, is there a guard before the blur?
6. **Compile them all** with another translator than this machine's (glslang from npm, or ANGLE's for Metal and Vulkan if you get one): errors and warnings.

Each repair must leave the picture as it was: compare the numbers of old and new for a grid of inputs in a small program, or two pictures.
