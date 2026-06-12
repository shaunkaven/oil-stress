function apiPath(path: string): string {
  if (!path.startsWith("/api/")) {
    return path;
  }
  const base = import.meta.env.BASE_URL.endsWith("/") ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
  return `${base}${path.slice(1)}`;
}

export async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(apiPath(path), {
    headers: {
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}
