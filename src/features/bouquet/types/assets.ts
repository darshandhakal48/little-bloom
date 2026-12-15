export interface BotanicalAssetRecord {
  id: string;
  name: string;
  role: string;
  localPath: string;
  creator: string;
  sourceUrl: string;
  mirrorUrl: string;
  license: "CC-BY 4.0" | "CC0 1.0";
  licenseUrl: string;
  attribution: string;
  optimizations: string;
}

const CC_BY_LICENSE = "CC-BY 4.0" as const;
const CC_BY_URL = "https://creativecommons.org/licenses/by/4.0/";

export const BOTANICAL_ASSETS: readonly BotanicalAssetRecord[] = [
  {
    id: "blush-garden-rose-hero",
    name: "Pink rose (2)",
    role: "Hero focal blush garden rose (photogrammetry scan)",
    localPath: "/models/flowers/blush-garden-rose-hero.glb",
    creator: "Emm",
    sourceUrl:
      "https://sketchfab.com/3d-models/pink-rose-2-9d28788b501f436b8c8fa1a62ffbb9b9",
    mirrorUrl:
      "https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-100/9d28788b501f436b8c8fa1a62ffbb9b9.glb",
    license: CC_BY_LICENSE,
    licenseUrl: CC_BY_URL,
    attribution: '"Pink rose (2)" by Emm (Sketchfab), licensed under CC-BY 4.0',
    optimizations:
      "Meshopt weld+simplify, 512px texture compression, dedup, prune, KHR_mesh_quantization",
  },
  {
    id: "garden-rose-stemmed",
    name: "Rose",
    role: "Blush, dusty-pink, and warm-ivory stemmed garden roses with leaves",
    localPath: "/models/flowers/garden-rose-stemmed.glb",
    creator: "Heliona",
    sourceUrl:
      "https://sketchfab.com/3d-models/rose-6281bf3703584323bb4d8326f1f1b59d",
    mirrorUrl:
      "https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-111/6281bf3703584323bb4d8326f1f1b59d.glb",
    license: CC_BY_LICENSE,
    licenseUrl: CC_BY_URL,
    attribution: '"Rose" by Heliona (Sketchfab), licensed under CC-BY 4.0',
    optimizations:
      "Meshopt weld+simplify, 512px texture compression, dedup, prune, KHR_mesh_quantization; isolated petal-only botanical regrade preserving stem, leaf, and thorn maps",
  },
  {
    id: "ivory-ranunculus-peony",
    name: "Peony",
    role: "Dense multi-layered warm-white double bloom (ranunculus/clooney peony role, CC-BY replacement)",
    localPath: "/models/flowers/ivory-ranunculus-peony.glb",
    creator: "Terrie Simmons-Ehrhardt",
    sourceUrl:
      "https://sketchfab.com/3d-models/peony-4a90c5fa3d824d1d87cd63bbae14ca59",
    mirrorUrl:
      "https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-100/4a90c5fa3d824d1d87cd63bbae14ca59.glb",
    license: CC_BY_LICENSE,
    licenseUrl: CC_BY_URL,
    attribution:
      '"Peony" by Terrie Simmons-Ehrhardt (Sketchfab), licensed under CC-BY 4.0',
    optimizations:
      "Meshopt weld+simplify, 512px texture compression, dedup, prune, KHR_mesh_quantization; hue-selective grading to warm ivory (#F5F0E8) preserving green calyx & stem",
  },
  {
    id: "soft-pink-tulip-head",
    name: "Red Tulip",
    role: "Photogrammetry tulip bloom cup with organic petal veining",
    localPath: "/models/flowers/soft-pink-tulip-head.glb",
    creator: "Lassi Kaukonen",
    sourceUrl:
      "https://sketchfab.com/3d-models/red-tulip-651e57a3728b4208b77d6d765260d018",
    mirrorUrl:
      "https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-060/651e57a3728b4208b77d6d765260d018.glb",
    license: CC_BY_LICENSE,
    licenseUrl: CC_BY_URL,
    attribution:
      '"Red Tulip" by Lassi Kaukonen (Sketchfab), licensed under CC-BY 4.0',
    optimizations:
      "Meshopt weld+simplify, 512px texture compression, dedup, prune, KHR_mesh_quantization; hue-selective grading to soft pastel pink (#F5C7CF)",
  },
  {
    id: "tulip-stemmed",
    name: "Tulip / tulipan flower",
    role: "Slender tulip stems and clasping botanical foliage donor",
    localPath: "/models/flowers/tulip-stemmed.glb",
    creator: "Innerscene",
    sourceUrl:
      "https://www.innerscene.com/tools/library/3d-parts/tulip-tulipan-flower-red-cc788a23",
    mirrorUrl:
      "https://www.innerscene.com/api/library/tulip-tulipan-flower-red-cc788a23/download",
    license: "CC0 1.0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    attribution:
      '"Tulip / tulipan flower" by Innerscene 3D Parts Library, CC0 1.0 Public Domain',
    optimizations:
      "512px texture compression, dedup, prune, KHR_mesh_quantization",
  },
  {
    id: "eucalyptus-sprig-a",
    name: "Flowers (eucalyptus1 subgraph)",
    role: "Restrained silver-dollar eucalyptus sprig A",
    localPath: "/models/flowers/eucalyptus-sprig-a.glb",
    creator: "rahumbarger27",
    sourceUrl:
      "https://sketchfab.com/3d-models/flowers-2aa7264393544dc98f7b2e74857e6952",
    mirrorUrl:
      "https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-151/2aa7264393544dc98f7b2e74857e6952.glb",
    license: CC_BY_LICENSE,
    licenseUrl: CC_BY_URL,
    attribution:
      '"Flowers" (eucalyptus subgraph) by rahumbarger27 (Sketchfab), licensed under CC-BY 4.0',
    optimizations:
      "Extracted eucalyptus1 subgraph only, removed bottle and unrelated blooms, converted SpecGloss to MetalRough PBR, flattened & joined into 2 meshes, 512px texture compression, quantized",
  },
  {
    id: "eucalyptus-sprig-b",
    name: "Flowers (eucalyptus2 subgraph)",
    role: "Restrained silver-dollar eucalyptus sprig B",
    localPath: "/models/flowers/eucalyptus-sprig-b.glb",
    creator: "rahumbarger27",
    sourceUrl:
      "https://sketchfab.com/3d-models/flowers-2aa7264393544dc98f7b2e74857e6952",
    mirrorUrl:
      "https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-151/2aa7264393544dc98f7b2e74857e6952.glb",
    license: CC_BY_LICENSE,
    licenseUrl: CC_BY_URL,
    attribution:
      '"Flowers" (eucalyptus subgraph) by rahumbarger27 (Sketchfab), licensed under CC-BY 4.0',
    optimizations:
      "Extracted eucalyptus2 subgraph only, removed bottle and unrelated blooms, converted SpecGloss to MetalRough PBR, flattened & joined into 2 meshes, 512px texture compression, quantized",
  },
];

