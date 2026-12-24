#!/bin/bash
# setup.sh DIR: gets what landmarks.py needs into DIR (packages from PyPI only; the model comes out of MediaPipe's own package, Apache 2.0)
set -e; D=${1:-/tmp/face}; mkdir -p $D/py $D/w; pip install -q --break-system-packages --target $D/py ai-edge-litert numpy opencv-python-headless
pip download -q --no-deps --only-binary=:all: --python-version 312 --platform manylinux_2_17_x86_64 --platform manylinux2014_x86_64 -d $D/w "mediapipe==0.10.18"; cd $D/w; unzip -o -q *.whl "mediapipe/modules/face_landmark/*"; echo "export FACE=$D"
