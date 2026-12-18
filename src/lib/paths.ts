import path from "path";

/**
 * The single place that decides where Kite keeps its data: the SQLite database,
 * uploaded resumes and apply-bot screenshots. Set KITE_DATA_DIR to move it;
 * otherwise it is ./data under the working directory.
 */
export function dataDir(): string {
  return process.env.KITE_DATA_DIR || path.join(process.cwd(), "data");
}

export function uploadsDir(): string {
  return path.join(dataDir(), "uploads");
}

export function runsDir(): string {
  return path.join(dataDir(), "runs");
}
