#!/usr/bin/env python3
"""Cut the town games' course-phrase clips out of the course's own recordings, and upload them to R2.

  python3 clips.py cut <cuts.jsonl> <clips dir>              each source recording is fetched from R2 (wrangler),
                                                             its clips cut (24 kHz mono 48 kbps, like the game's
                                                             phrase clips), then the recording is deleted
  python3 clips.py upload <clips dir> <r2 folder> <cuts.jsonl> [jobs]   puts every listed clip not put yet
                                                             (ledger: <clips dir>.uploaded.json)

Needs ffmpeg and Wrangler logged in to the account with the bucket (WRANGLER: its path; default
~/fluent-steps/node_modules/.bin/wrangler). Nothing is deleted on R2; uploads only add files under the folder.
"""
import concurrent.futures, hashlib, json, os, subprocess, sys, threading, time, urllib.parse
from collections import OrderedDict

W = os.environ.get("WRANGLER", os.path.expanduser("~/fluent-steps/node_modules/.bin/wrangler"))
BUCKET = "fluent-steps-audio"


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def cut(cuts_file, out):
    os.makedirs(out, exist_ok=True)
    tmpdir = out.rstrip("/") + ".src"
    os.makedirs(tmpdir, exist_ok=True)
    groups = OrderedDict()
    for line in open(cuts_file):
        c = json.loads(line)
        groups.setdefault(c["src"], []).append(c)
    done = 0
    for n, (src, cs) in enumerate(groups.items(), 1):
        todo = [c for c in cs if not os.path.exists(os.path.join(out, c["clip"]))]
        if not todo:
            done += len(cs)
            continue
        key = urllib.parse.urlparse(src).path.lstrip("/")
        tmp = os.path.join(tmpdir, os.path.basename(key))
        for attempt in range(3):
            r = subprocess.run([W, "r2", "object", "get", f"{BUCKET}/{key}", "--remote", "--file", tmp],
                               capture_output=True, text=True)
            if r.returncode == 0 and os.path.exists(tmp) and os.path.getsize(tmp) > 1000:
                break
            time.sleep(3 * (attempt + 1))
        else:
            log("MISSING", key, r.stderr[-200:])
            continue
        for c in todo:
            dst = os.path.join(out, c["clip"])
            cmd = ["ffmpeg", "-v", "error", "-y", "-ss", str(c["start"]), "-to", str(c["end"]), "-i", tmp]
            if abs(c["tempo"] - 1) > 1e-6:
                cmd += ["-af", f"atempo={c['tempo']}"]
            cmd += ["-ar", "24000", "-ac", "1", "-b:a", "48k", dst + ".part.mp3"]
            if subprocess.run(cmd).returncode == 0:
                os.replace(dst + ".part.mp3", dst)
        os.remove(tmp)
        done += len(cs)
        log(f"{n}/{len(groups)} {os.path.basename(key)}: {len(todo)} cut, {done} clips so far")
    log("CUT DONE", sum(1 for f in os.listdir(out) if f.endswith(".mp3")), "clips in", out)


def upload(folder_dir, r2_folder, cuts_file=None, jobs=4):
    ledger_file = folder_dir.rstrip("/") + ".uploaded.json"
    ledger = json.load(open(ledger_file)) if os.path.exists(ledger_file) else {}
    lock = threading.Lock()
    files = sorted(f for f in os.listdir(folder_dir) if f.endswith(".mp3") and not f.endswith(".part.mp3"))
    if cuts_file:  # only the clips the decks use
        wanted = {json.loads(l)["clip"] for l in open(cuts_file)}
        files = [f for f in files if f in wanted]
    todo = []
    for f in files:
        md5 = hashlib.md5(open(os.path.join(folder_dir, f), "rb").read()).hexdigest()
        if ledger.get(f) != md5:
            todo.append((f, md5))
    log(f"{len(files)} clips, {len(todo)} to upload to {BUCKET}/{r2_folder}/")
    count = [0]

    def put(item):
        f, md5 = item
        for attempt in range(4):
            r = subprocess.run([W, "r2", "object", "put", f"{BUCKET}/{r2_folder}/{f}", "--file",
                                os.path.join(folder_dir, f), "--remote", "--content-type", "audio/mpeg"],
                               capture_output=True, text=True)
            if r.returncode == 0:
                with lock:
                    ledger[f] = md5
                    count[0] += 1
                    if count[0] % 100 == 0:
                        json.dump(ledger, open(ledger_file, "w"))
                        log(f"uploaded {count[0]}/{len(todo)}")
                return True
            time.sleep(2 ** attempt)
        log("FAILED", f, r.stderr[-200:])
        return False

    with concurrent.futures.ThreadPoolExecutor(jobs) as ex:
        results = list(ex.map(put, todo))
    json.dump(ledger, open(ledger_file, "w"))
    log("UPLOAD DONE", sum(results), "uploaded,", len(results) - sum(results), "failed")


if __name__ == "__main__":
    if sys.argv[1] == "cut":
        cut(sys.argv[2], sys.argv[3])
    elif sys.argv[1] == "upload":
        upload(sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else None,
               int(sys.argv[5]) if len(sys.argv) > 5 else 4)
