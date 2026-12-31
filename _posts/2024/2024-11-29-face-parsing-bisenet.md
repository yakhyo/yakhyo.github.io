---
layout: post
title: "Face Parsing with BiSeNet and SegFormer"
date: 2024-11-29 12:00:00 +0900
last_modified_at: 2026-12-30 12:00:00 +0900
comments: true
categories: computer-vision
tags: [semantic-segmentation, bisenet, segformer, face-parsing, real-time]
description: "Face parsing with BiSeNet and SegFormer: five models trained on CelebAMask-HQ, their size and accuracy, how to run them, and which one to choose."
image:
  path: https://raw.githubusercontent.com/yakhyo/face-parsing/86a034bcc954bbf97d06c06ad644dff159676417/assets/results/resnet34/woman_red_hair.jpg
  width: 1024
  height: 1024
  alt: "Portrait of a woman with long hair in a turtleneck, with a face parsing overlay coloring skin, hair, each eye and brow, nose, lips and sweater separately"
faq:
  - q: "How is face parsing different from face detection or landmarks?"
    a: "Detection gives a bounding box, and landmarks give a small set of sparse points. Face parsing gives a dense semantic mask that labels every pixel as skin, hair, eyes, eyebrows, nose, mouth, or background, which is what makes it useful for editing and makeup."
  - q: "Which face parsing model should I choose?"
    a: "SegFormer-B2 is the most accurate of the five. SegFormer-B1 comes close at half the size, and SegFormer-B0 is the smallest at 16 MB while still scoring above both ResNet models."
  - q: "What dataset are the models trained on?"
    a: "All five models are trained on CelebAMask-HQ, a face parsing dataset with 30,000 images and hand-drawn masks for each face part. Accuracy is measured on a different dataset, LaPa, which none of them saw in training."
  - q: "Can I run it without PyTorch?"
    a: "Yes. All five models are released as ONNX files, and the repository includes an ONNX inference script. PyTorch is only needed for training or changing a model."
---

Face parsing segments a face into semantic regions such as skin, hair, eyes, eyebrows, nose, mouth, and background. This project does it with two model families: BiSeNet with ResNet18 and ResNet34 backbones, and SegFormer in three sizes, B0, B1 and B2. The code is at [github.com/yakhyo/face-parsing](https://github.com/yakhyo/face-parsing), and the [live demo](https://huggingface.co/spaces/yakhyo/face-parsing) runs the SegFormer models on your own photo.

![Five portraits, one after another, each shown next to its SegFormer-B2 face parsing result](https://raw.githubusercontent.com/yakhyo/face-parsing/d94003b8c265ff04b12fb582930bcf5c97de443d/assets/results/slideshow_segformer_b2.avif){: width="800" height="450"}

> **Key takeaways**
> - Face parsing produces a dense semantic mask, not just a bounding box or sparse landmarks.
> - Five models are released, from SegFormer-B0 (16 MB) to SegFormer-B2 (111 MB).
> - SegFormer-B2 is the most accurate, and even the small B0 scores above both ResNet models.
> - All five come as PyTorch and ONNX weights, and the SegFormer models also load by name in Transformers.
{: .takeaways}

The models are trained for facial component segmentation rather than general scene segmentation. That makes them useful for virtual makeup, AR filters, face editing, matting workflows, and feature-level face analysis.

## Which Model to Choose

| Model | Parameters | ONNX size | LaPa F1 |
|-------|------------|-----------|---------|
| BiSeNet ResNet18 | 13.3M | 53 MB | 74.7 |
| BiSeNet ResNet34 | 23.4M | 94 MB | 75.0 |
| SegFormer-B0 | 3.7M | 16 MB | 75.9 |
| SegFormer-B1 | 13.7M | 56 MB | 77.1 |
| SegFormer-B2 | 27.4M | 111 MB | 77.8 |

LaPa is a face parsing dataset that none of the models was trained on, so it is a fair test. The score is the average F1 over brows, eyes, nose, lips and mouth on its 2,000 test images. It goes up to 100, and higher is better.

- Choose SegFormer-B2 when accuracy matters most.
- SegFormer-B1 is close behind at half the size.
- SegFormer-B0 is for when size matters. It is the smallest of the five and still scores above both ResNet models.

The two ResNet models remain available for projects already built on BiSeNet.

## How to Run It

The SegFormer models are on [Hugging Face](https://huggingface.co/collections/yakhyo/face-parsing-6b32025156fa5f01acc4ab43) and load by name, without cloning the repository:

```bash
pip install transformers torch torchvision pillow
```

```python
from transformers import pipeline

parser = pipeline("image-segmentation", model="yakhyo/face-parsing-segformer-b2")

for part in parser("photo.jpg"):
    part["mask"].save(f"{part['label']}.png")  # one black and white mask per face part
```

The models expect one large face, so crop the photo to the head and shoulders first.

From the repository, one command runs any of the five models on a single image or a whole folder. Download the weights from the [release page](https://github.com/yakhyo/face-parsing/releases/tag/weights) into `weights/` first:

```bash
python inference.py --model segformer_b2 --weight ./weights/segformer_b2.pt \
    --input ./assets/inputs --output ./results
```

`onnx_inference.py` does the same with the ONNX files. The repository also includes the training code, ONNX export, and the LaPa evaluation script.

## Training Data and License

All five models are trained on [CelebAMask-HQ](https://github.com/switchablenorms/CelebAMask-HQ), a face parsing dataset with 30,000 images. The SegFormer models start from NVIDIA's encoders pretrained on ImageNet.

The code is under the MIT license, but the weights are for non-commercial use only. CelebAMask-HQ is limited to non-commercial research, and NVIDIA's encoder weights are non-commercial too.

## Left and Right in the v2 Weights

The ResNet weights were updated to v2 in December 2026. The v1 weights were trained before a fix to the horizontal-flip augmentation and often labeled both brows, both eyes or both ears as the left one. v2 labels each side correctly and is otherwise unchanged. The SegFormer models never had this problem.

The animation below compares v1 and v2 of ResNet34 on five portraits. v1 gives both eyes, brows and ears the left color; v2 gives each side its own.

![BiSeNet ResNet34 face parsing, v1 and v2 side by side on five portraits](https://raw.githubusercontent.com/yakhyo/face-parsing/d94003b8c265ff04b12fb582930bcf5c97de443d/assets/results/compare.avif){: width="800" height="450" loading="lazy"}

## Why Face Parsing Matters

Face detection produces a bounding box and landmarks a handful of sparse points, while face parsing produces a dense semantic mask.

That mask can separate regions such as hair, skin, eyes, eyebrows, nose, lips, and background. This makes parsing useful for:

- virtual makeup and face filters
- face editing and compositing
- portrait preprocessing
- attribute and expression analysis
- region-specific masking before downstream models

For application code, both model families are also available through [UniFace]({% link _posts/2025/2025-11-11-uniface-all-in-one-face-analysis.md %}).

## FAQ

> **How is face parsing different from face detection or landmarks?**
>
> Detection gives a bounding box, and landmarks give a small set of sparse points. Face parsing gives a dense semantic mask that labels every pixel as skin, hair, eyes, eyebrows, nose, mouth, or background, which is what makes it useful for editing and makeup.
{: .faq}

> **Which face parsing model should I choose?**
>
> SegFormer-B2 is the most accurate of the five. SegFormer-B1 comes close at half the size, and SegFormer-B0 is the smallest at 16 MB while still scoring above both ResNet models.
{: .faq}

> **What dataset are the models trained on?**
>
> All five models are trained on CelebAMask-HQ, a face parsing dataset with 30,000 images and hand-drawn masks for each face part. Accuracy is measured on a different dataset, LaPa, which none of them saw in training.
{: .faq}

> **Can I run it without PyTorch?**
>
> Yes. All five models are released as ONNX files, and the repository includes an ONNX inference script. PyTorch is only needed for training or changing a model.
{: .faq}

## Related

- [Comparing BiSeNet and XSeg for Face Parsing]({% link _posts/2026/2026-09-07-bisenet-vs-xseg-face-parsing.md %}) — the BiSeNet models measured against XSeg, including how small a face can get.
- [RetinaFace: Single-Stage Face Detection in PyTorch]({% link _posts/2024/2024-10-28-high-performance-retinaface-detector.md %}) — the detection step that usually runs before parsing crops a face.
- [UniFace: A Unified Face Analysis Library for Python]({% link _posts/2025/2025-11-11-uniface-all-in-one-face-analysis.md %}) — bundles both parsers with detection, recognition, and matting.
