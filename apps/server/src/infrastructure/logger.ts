/** The only place that writes to the terminal. */
export const logger = {
  info(message: string): void {
    process.stdout.write(`${message}\n`);
  },
  error(message: string, cause?: unknown): void {
    const detail = cause instanceof Error ? (cause.stack ?? cause.message) : String(cause ?? "");
    process.stderr.write(`${message} ${detail}\n`);
  },
};
