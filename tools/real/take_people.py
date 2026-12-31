#!/usr/bin/env python3
# Brings the people of this branch (figures, faces, hands, talks, films) into another copy of the game that has files of its own under the same names: Maple Harbor's (mh/live).
#   python3 tools/real/take_people.py OTHER_COPY [--dry] [--since=COMMIT]        (run from a copy of realistic-sample; OTHER_COPY: the folder of the other town's copy)
#   --since: the other town's state before newer changes of ours were picked into it one by one. They bring a file nearer to our newest version than to the one it was once taken from, and what lies between those two would
#   count as taken out on purpose there: which version a file comes from is therefore looked up by what it was at COMMIT.
# A file that is only an older copy of ours there is replaced. A file that has been changed there is merged: what we changed since the version they once took (found in our history: the one nearest to theirs) goes into
# theirs, their own changes stay; where both changed the same words it says so and leaves the marks in the file. Pictures and shapes are copied. Nothing is committed.
import subprocess, sys, os, re, difflib, tempfile, shutil
other, dry = os.path.abspath(sys.argv[1]), "--dry" in sys.argv; since = next((a[8:] for a in sys.argv if a.startswith("--since=")), None); here = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip(); os.chdir(here); R = "src/game/real/"
CODE = [R + f for f in """cast.ts cast hands.ts rigo.ts talkfilm.ts folk.ts folk rooms/talkers.ts rooms/inside.ts rooms/set.ts rooms/guests.ts rooms/block.ts town/people.ts town/neighbours.ts town/extras.ts talkcam.ts view.ts see.ts shaders/movers.ts shaders/steady.ts cinematic.ts stage.ts grotto/alux.ts hero-move.ts rooms/seat.ts""".split()]
DATA = ["public/real/cast", "public/real/folk", "public/real/talk", "public/real/rigo.bin", "public/real/folk.bin", "public/real/grotto-alux.bin"]
git = lambda *a: subprocess.run(["git", *a], capture_output=True).stdout
cat = subprocess.Popen(["git", "cat-file", "--batch"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
def show(what):
    """A file as it was then (one git for all of them: hundreds of single calls took minutes in a large repository); b"" if it wasn't there."""
    cat.stdin.write(what.encode() + b"\n"); cat.stdin.flush(); h = cat.stdout.readline().split()
    if h[-1] == b"missing": return b""
    b = cat.stdout.read(int(h[2])); cat.stdout.read(1); return b
def files(p): return [p] if os.path.isfile(p) else sorted(f for f in git("ls-files", p).decode().split("\n") if f)
def versions(f): return git("log", "--format=%h", "-n", "300", "HEAD", "--", f).decode().split()
def words(text):
    """The lines here are long, and two changes in one line are no clash: such places once more, word by word. -> the text, and how many are left."""
    left = 0; cut = lambda q: ("\n".join(re.findall(r"\w+|[^\S\n]+|\n|[^\w\s]", q)) + "\n").replace("\n\n\n", "\n\u2028\n")
    def one(m):
        nonlocal left
        with tempfile.TemporaryDirectory() as T:
            for n, q in zip("aob", m.groups()): open(f"{T}/{n}", "w").write(cut(q))
            r = subprocess.run(["git", "merge-file", "-p", "--diff3", f"{T}/a", f"{T}/o", f"{T}/b"], capture_output=True)
        if r.returncode: left += 1; return m.group(0)
        return r.stdout.decode()[:-1].replace("\n", "").replace("\u2028", "\n")
    return re.sub(r"<<<<<<< theirs\n(.*?)\|\|\|\|\|\|\| before\n(.*?)=======\n(.*?)>>>>>>> ours\n", one, text, flags=re.S), left
def back(theirs, base, what):
    """Pieces of ours that were taken out there although the talks as film need them: put back before the two are merged."""
    t = lambda q: re.findall(r"\w+|\s+|[^\w\s]", q); A, B = t(base), t(theirs); return "".join("".join(A[i1:i2]) if op == "delete" and re.search(what, "".join(A[i1:i2])) else "".join(B[j1:j2]) for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, A, B, autojunk=False).get_opcodes())
BACK = {R + "cinematic.ts": r"\breel\b|talkFilm"}
same = new = old = merged = 0; clash = []
for f in [f for c in CODE for f in files(c)]:
    t = os.path.join(other, f); ours = open(f, "rb").read()
    if not os.path.exists(t):
        new += 1; print("new     ", f)
        if not dry: os.makedirs(os.path.dirname(t), exist_ok=True); open(t, "wb").write(ours)
        continue
    theirs = open(t, "rb").read()
    if theirs == ours: same += 1; continue
    then = since and git("-C", other, "show", f"{since}:{f}") or theirs; V = []  # (our older versions, nearest first)
    for h in versions(f):
        b = show(f"{h}:{f}")
        if b == then: V = [(0, h, b)]; break
        if b: V.append((sum(1 for l in difflib.unified_diff(b.decode(errors="replace").split("\n"), then.decode(errors="replace").split("\n"), n=0) if l[:1] in "+-"), h, b))
    if not V: clash.append(f); print("unknown ", f); continue
    d, h, base = min(V, key=lambda v: v[0])
    if d == 0 and then == theirs:
        old += 1; print("replaced", f, f"(theirs was ours of {h})")
        if not dry: open(t, "wb").write(ours)
        continue
    if f in BACK: theirs = back(theirs.decode(), base.decode(), BACK[f]).encode()
    with tempfile.TemporaryDirectory() as T:
        for n, x in (("a", theirs), ("o", base), ("b", ours)): open(f"{T}/{n}", "wb").write(x)
        m = subprocess.run(["git", "merge-file", "-p", "--diff3", "-L", "theirs", "-L", "before", "-L", "ours", f"{T}/a", f"{T}/o", f"{T}/b"], capture_output=True)
    text, n = words(m.stdout.decode()) if m.returncode else (m.stdout.decode(), 0); merged += 1; print("merged  ", f, f"(nearest: {h}, {d} lines apart)", f"{n} PLACES TO DECIDE" if n else "")
    if n: clash.append(f)
    if not dry: open(t, "w").write(text)
# Greg sits towards the screen in the meeting (his film looked past the learner), and has no sun in his face there: in their own office, for it is another room than ours
GREG = [("export const office: RoomSpec = {", "/** Greg has turned his chair to the screen (the way it looks): towards Vanessa and the learner; with his chair straight at the table one talked to his side. */\nconst TO_SCREEN = -1.88;\nexport const office: RoomSpec = {"),
  ("stands: { brooks: [-7.45, -3.9] }, chairs:", "stands: { brooks: [-7.45, -3.9] }, faces: { greg: TO_SCREEN }, chairs:"), ("caneChair(k, -6.1, -3.95, P, {", "caneChair(k, -6.1, -3.95, TO_SCREEN, {"),
  ("    // ---- the rooms of glass\n", """    yield; R.wall("back", () => k.poly("hood", [4.42, 2.38, -0.45], [1, 0, 0], [0, 1, 0], Array.from({ length: 18 }, (_, i): [number, number] => { const a = (i / 18) * 2 * P, l = i % 2 ? 1 : 0.84; return [Math.cos(a) * 0.29 * l, Math.sin(a) * 0.33 * l]; }), [], { tint: [0.3, 0.3, 0.3], lm: 0.05, part: "tree" })); /* (a twig outside: the sun would stand right in Greg's face now that he sits towards the screen) */\n    // ---- the rooms of glass\n""")]
# Marco stood in the middle of a small table for two that only the look has: it goes, with what is laid on it (nobody sits there)
MARCO = [("[[-2, -1.0], [2, -1.0]].entries()", "[[-2, -1.0]].entries()")], [("[-2,-1],[2,-1]].entries()", "[-2,-1]].entries()")]
for f, L, done, what in ((R + "rooms/linea.ts", GREG, "TO_SCREEN", "Greg's chair"), (R + "rooms/trattoria.ts", MARCO[0], MARCO[0][0][1], "no table where Marco stands"), (R + "maple/r-trattoria.ts", MARCO[1], MARCO[1][0][1], "nothing laid on it")):
    t = os.path.join(other, f); q = open(t).read() if os.path.exists(t) else ""
    if not q or done in q: continue
    if not all(q.count(a) == 1 for a, _ in L): clash.append(f"{f} ({what})"); continue
    for a, b in L: q = q.replace(a, b)
    print("changed ", f, f"({what})")
    if not dry: open(t, "w").write(q)
k = 0
for f in [f for c in DATA for f in files(c)]:
    t = os.path.join(other, f)
    if not os.path.exists(t) or open(t, "rb").read() != open(f, "rb").read():
        k += 1
        if not dry: os.makedirs(os.path.dirname(t), exist_ok=True); shutil.copy(f, t)
print(f"{same} the same, {new} new, {old} replaced, {merged} merged; {k} pictures and shapes;", "to decide by hand: " + ", ".join(clash) if clash else "nothing to decide by hand")
