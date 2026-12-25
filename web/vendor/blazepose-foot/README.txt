blazepose-full.onnx
  BlazePose GHUM Full (pose_landmark_full.tflite dari paket npm @mediapipe/pose 0.5.1675469404). Lisensi Apache-2.0, (c) Google LLC.
  Lihat LICENSE-MEDIAPIPE-APACHE-2.0.txt. Sumber: https://github.com/google-ai-edge/mediapipe
  Diubah: dikonversi ke ONNX (tf2onnx 1.18, opset 17), hanya keluaran titik dan skor yang disimpan, bobot float16 (dihitung float32).
  Dipakai hanya untuk titik tumit dan ujung kaki; titik tubuh lain tetap dari YOLO26 Pose.
