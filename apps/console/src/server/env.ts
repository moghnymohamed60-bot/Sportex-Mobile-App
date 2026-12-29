import 'server-only';

const url = (value: string) => value.replace(/\/$/, '');

/** Read when a request arrives, so that one build runs in every environment. */
export const env = {
  /** The API as this server reaches it. */
  get apiUrl() {
    return url(process.env.API_URL ?? 'http://localhost:3000');
  },
  /** The address in the browser. */
  get consoleUrl() {
    return url(process.env.CONSOLE_URL ?? 'http://localhost:3001');
  },
  /** Where the browser loads members' papers and news photos from. */
  get storageUrl() {
    return url(process.env.S3_PUBLIC_ENDPOINT ?? 'http://localhost:9000');
  },
};
