"""Which recordings the two main characters move by, and how each carries themselves (moves.py does the work)."""
import numpy as np
import mocap, moves
from moves import even, ground, turn_to, resample, slide
from mocap import BONES
def make(who, J, D):
    """name -> dict(q, m, n, sec, metres, on)"""
    J = {k: np.asarray(v) for k, v in J.items()}; man = who == "man"; C = {}
    f, sp = ("104_37", (27, 117)) if man else ("09_06", (22, 111)); q, m, sec, met, _ = mocap.clip(f"{D}/{f}.bvh", J, 60, span=sp); q, m = even(q, m); q = mocap.style(q, m, J, dict(pelvis=(9, 0, 0), hips=(1, 1, .8), chest=(12, 0, 0), chestmove=(.8, .95, .7), head=(2, 0, 0), headmove=(.4, .3, .3), shoulder=.8, arm=(18, 5), swing=(.92, .7, .6), elbow=-60, bend=.8) if man else dict(pelvis=(9, 0, 0), hips=(1, 1.1, 1.1), chest=(9, 0, 0), chestmove=(.8, 1.0, .7), head=(1, 0, 0), headmove=(.4, .3, .3), shoulder=.8, arm=(18, 6), swing=(1.0, .7, .6), elbow=-64, bend=.8))
    q, m, M, on, far = ground(q, m, J, met, slow=.37, sink=.025, apart=.08 if man else .055, stride=1.0 if man else 1.06); q, m, on = turn_to(q, m, on); q, m = resample(q, m, 30); C["run"] = dict(q=q, m=m, n=30, sec=sec, metres=M, on=on); print(who, "run", round(M, 2), on, far, slide(q, m, J, M, on), mocap.report(q, m, J))
    f = "07_01" if man else "02_01"; q, m, sec, met, _ = mocap.clip(f"{D}/{f}.bvh", J, 60); q, m = even(q, m)
    q = mocap.style(q, m, J, dict(pelvis=(3, 0, 0), hips=(.8, 1.0, .9), chest=(-2, 0, 0), chestmove=(.7, 1.45, .9), head=(1, 0, 0), headmove=(.4, .3, .4), shoulder=.7, arm=(3, 1), swing=(1.0, .7, .7), elbow=8, bend=.8) if man else dict(pelvis=(4, 0, 0), hips=(.8, 1.5, 2.0), chest=(-3, 0, 0), chestmove=(.6, 1.05, .6), head=(0, 0, 0), headmove=(.3, .25, .35), shoulder=.6, arm=(4, 2), swing=(.95, .7, .7), elbow=6, bend=.8))
    q, m, M, on, far = ground(q, m, J, met, apart=.125 if man else .07, out=9 if man else 4); q, m, on = turn_to(q, m, on); q, m = resample(q, m, 30); C["walk"] = dict(q=q, m=m, n=30, sec=sec, metres=M, on=on); print(who, "walk", round(M, 2), on, far, slide(q, m, J, M, on), mocap.report(q, m, J)); return C
