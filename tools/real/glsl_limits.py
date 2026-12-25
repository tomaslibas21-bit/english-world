# Link the WebGL2 texts saved by glsl.mjs and measure active fragment resources with glslang.
# python3 tools/real/glsl_limits.py DIR public/real/shaders*.bin   (GLSLANG defaults to glslangValidator)
import collections, concurrent.futures, gzip, hashlib, json, os, re, subprocess, sys, tempfile
from pathlib import Path

validator = os.environ.get("GLSLANG", "glslangValidator")
samplers = {0x8B5E, 0x8B5F, 0x8B60, 0x8B62, 0x8DC1, 0x8DC4, 0x8DC5, 0x8DCA, 0x8DD2}
columns = {0x8B5A: 2, 0x8B5B: 3, 0x8B5C: 4}


def pairs(source):
    if source.is_dir():
        for path in source.glob("*.frag"):
            yield path.with_suffix(".vert").read_text(), path.read_text()
    else:
        with gzip.open(source, "rt") as file:
            startup = json.load(file)
        lines = startup["L"].split("\n")

        def expand(seq):
            i, text = 0, []
            for skip, count in zip(seq[::2], seq[1::2]):
                i += skip
                text.extend(lines[i:i + count])
                i += count
            return "\n".join(text)

        for v, f, *_ in startup["P"]:
            yield expand(v), expand(f)


def variables(section):
    for name, kind, size in re.findall(r"^([^:\n]+): .*?type (\w+), size (\d+),", section, re.M):
        yield name, int(kind, 16), int(size)


def rows(inputs):
    # vec3 and vec4 start rows. Pairs of vec2 share one. Scalars fit into free lanes.
    widths = collections.Counter()
    for name, kind, count in inputs:
        if name.startswith("gl_"):
            continue
        widths[{0x8B50: 2, 0x8B51: 3, 0x8B52: 4}.get(kind, 1)] += count
    left = max(0, widths[1] - widths[3] - 2 * (widths[2] % 2))
    return widths[4] + widths[3] + (widths[2] + 1) // 2 + (left + 3) // 4


def check(pair):
    key, name, sources = pair
    with tempfile.TemporaryDirectory() as work:
        for ext, text in zip(["vert", "frag"], sources):
            Path(work, "p." + ext).write_text(text)

        def run(*args):
            return subprocess.run([validator, "-l", *args], cwd=work, text=True,
                                  stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        link = run("p.vert", "p.frag")
        diagnostics = [s for s in link.stdout.splitlines() if s.startswith(("ERROR:", "WARNING:"))]
        failed = bool(link.returncode)
        if failed and "#" in name:
            # Isolate a bad label from a bad program. Always count the original failure.
            for ext, text in zip(["vert", "frag"], sources):
                copy = re.sub(r"^#define SHADER_NAME .*", "#define SHADER_NAME test", text, flags=re.M)
                Path(work, "p." + ext).write_text(copy)
            link = run("p.vert", "p.frag")
            diagnostics.extend(s for s in link.stdout.splitlines() if s.startswith(("ERROR:", "WARNING:")))
        if link.returncode:
            return key, name, diagnostics or [link.stdout], failed, None
        # A combined reflection gives vertex inputs, not the vertex-to-pixel interface.
        result = run("-q", "--reflect-intermediate-io", "p.frag")
        if result.returncode or "Pipeline input reflection:" not in result.stdout:
            raise RuntimeError(result.stdout)
    uniforms = list(variables(result.stdout.split("Uniform block reflection:")[0]))
    varyings = list(variables(result.stdout.split("Pipeline input reflection:")[1].split("Pipeline output reflection:")[0]))
    flat = set(re.findall(r"\bflat\s+(?:varying|in)\s+\w+\s+(\w+)", sources[1]))
    interpolated = sum(rows(t for t in varyings if (t[0] in flat) == mode) for mode in [True, False])
    textures = sum(count for _, kind, count in uniforms if kind in samplers)
    # Conservative. Charge a whole vector even for scalars and sampler uniforms.
    vectors = sum(count * columns.get(kind, 1) for _, kind, count in uniforms)
    return key, name, diagnostics, failed, (textures, interpolated, vectors, len(sources[0]), len(sources[1]))


def unique(paths):
    seen = set()
    for path in paths:
        for v, f in pairs(Path(path)):
            key = hashlib.sha256((v + "\0" + f).encode()).hexdigest()[:20]
            if key not in seen:
                seen.add(key)
                match = re.search(r"#define SHADER_NAME ([^\n]*)", f)
                yield key, match[1] if match else "(raw)", (v, f)


def main():
    if len(sys.argv) < 2:
        sys.exit("Pass a glsl.mjs directory or a startup list")
    labels = ["fragment textures", "varying rows", "fragment uniform vectors", "vertex chars", "fragment chars"]
    maxima, errors, warnings, over, total = [(0, "", "")] * len(labels), 0, 0, 0, 0
    labels_only = 0
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        for key, name, diagnostics, failed, counts in pool.map(check, unique(sys.argv[1:])):
            total += 1
            if diagnostics:
                print(key, name, *diagnostics, sep="\n", flush=True)
                warnings += sum(s.startswith("WARNING:") for s in diagnostics)
            if failed:
                errors += 1
                if counts is not None:
                    labels_only += 1
            if counts is not None:
                for i, count in enumerate(counts):
                    maxima[i] = max(maxima[i], (count, name, key))
                if any(c > limit for c, limit in zip(counts, [16, 15, 224])):
                    print("over budget", key, name, counts)
                    over += 1
    for label, top in zip(labels, maxima):
        print(label, *top)
    if labels_only:
        print(labels_only, "of the failing pairs linked after changing only SHADER_NAME in temporary copies")
    print(total, "distinct pairs,", errors, "link failures,", warnings, "warnings,", over, "over budget")
    return int(bool(errors or over or not total))


if __name__ == "__main__":
    sys.exit(main())
