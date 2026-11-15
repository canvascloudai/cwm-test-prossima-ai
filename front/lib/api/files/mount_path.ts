// Compatibility shim: this module moved to `@app/types/mount_path` upstream
// (pure path helpers must be importable from SPA bundles without dragging in
// lib/api server code). The fork's backend implementations, pod-state stack,
// and relocation activities still import the historical path; re-export
// everything from the canonical module. New code should import
// `@app/types/mount_path`.
export * from "@app/types/mount_path";
