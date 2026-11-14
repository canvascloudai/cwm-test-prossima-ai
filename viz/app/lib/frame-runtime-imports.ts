export const FRAME_RUNTIME_IMPORT_NAMES = [
  "papaparse",
  "react",
  "recharts",
  "shadcn",
  "utils",
  "@viz/lib/utils",
  "lucide-react",
  "motion/react",
  "@Uday/frame",
  "@Uday/slideshow/v1",
  "@Uday/slideshow/v2",
  "@Uday/react-hooks",
] as const;

export type FrameRuntimeImportName =
  (typeof FRAME_RUNTIME_IMPORT_NAMES)[number];
