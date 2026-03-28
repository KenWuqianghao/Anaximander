import got, { type OptionsOfJSONResponseBody } from "got";

const userAgent =
  "Anaximander/0.1 (+https://github.com/anaximander; research CLI; respectful crawling)";

export function httpClient(timeoutMs = 25_000) {
  return got.extend({
    timeout: { request: timeoutMs },
    retry: { limit: 2, methods: ["GET", "HEAD"] },
    headers: {
      "user-agent": userAgent,
      accept: "application/json,text/html,*/*;q=0.8",
    },
  });
}

export async function fetchJson<T>(url: string, options?: OptionsOfJSONResponseBody): Promise<T> {
  const client = httpClient();
  return client.get(url, { ...options, responseType: "json" }).json<T>();
}
