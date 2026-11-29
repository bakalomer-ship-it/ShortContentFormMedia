#!/bin/bash
# One-time setup per container: TTS + models. Idempotent.
set -e
pip install -q kokoro-onnx soundfile numpy pillow 2>&1 | tail -1
M=${TTS_DIR:-$HOME/.cache/kokoro}; mkdir -p $M
[ -s $M/kokoro.onnx ] || curl -sSL -o $M/kokoro.onnx https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
[ -s $M/voices.bin ] || curl -sSL -o $M/voices.bin https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
echo "TTS ready in $M"
pip install -q rapidocr-onnxruntime  # OCR for qc.py opening/captions gates
