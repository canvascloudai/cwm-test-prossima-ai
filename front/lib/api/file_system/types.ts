// Compatibility shim: this module moved to `@app/types/file_system` upstream
// (the file_system types were hoisted out of lib/api so SPA-reachable code can
// import them without pulling server code). The fork's backend implementations
// and pod-state stack still import the historical path; re-export everything
// from the canonical module. New code should import `@app/types/file_system`.
export * from "@app/types/file_system";
