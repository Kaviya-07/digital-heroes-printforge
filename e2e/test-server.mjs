import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const frontend = path.join(root, "frontend");
const vite = path.join(frontend, "node_modules", "vite", "bin", "vite.js");
const child = spawn(process.execPath, [vite, "--host", "127.0.0.1", "--port", "5174", "--strictPort", "--bypass-lock"], {
  cwd: frontend,
  stdio: "inherit",
  env: {
    ...process.env,
    VITE_API_URL: "http://127.0.0.1:9/api",
    VITE_SUPABASE_URL: "https://test-project.supabase.co",
    VITE_SUPABASE_ANON_KEY: "test-only-public-key",
  },
});

for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", code => { process.exitCode = code ?? 1; });
