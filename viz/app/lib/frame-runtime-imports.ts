export const FRAME_RUNTIME_IMPORT_NAMES = [
  "papaparse",
  "react",
  "recharts",
  "shadcn",
  "utils",
  "@viz/lib/utils",
  "lucide-react",
  "motion/react",
  "@uday/frame",
  "@uday/slideshow/v1",
  "@uday/slideshow/v2",
  "@uday/react-hooks",
] as const;

export type FrameRuntimeImportName =
  (typeof FRAME_RUNTIME_IMPORT_NAMES)[number];
