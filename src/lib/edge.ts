const FN_URL = () => {
  const base = import.meta.env.VITE_SUPABASE_URL.replace(/\/$/, "");
  return `${base}/functions/v1`;
};

export async function invokeFunction<T>(
  name: string,
  body?: unknown,
  adminToken?: string
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  };
  if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
  const res = await fetch(`${FN_URL()}/${name}`, {
    method: "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error((json as { error?: string }).error ?? res.statusText);
  }
  return json as T;
}

export async function invokeExportCsv(adminToken: string): Promise<Blob> {
  const headers: Record<string, string> = {
    apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    Authorization: `Bearer ${adminToken}`,
  };
  const res = await fetch(`${FN_URL()}/export-submissions`, {
    method: "POST",
    headers,
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(t || res.statusText);
  }
  return await res.blob();
}
