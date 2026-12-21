export async function apiRequest(
  url: string,
  method: "POST" | "PUT" | "DELETE",
  body: unknown,
) {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await response.json().catch(() => null)) as { error?: string } | null;

  if (!response.ok) {
    throw new Error(data?.error ?? "Die Aktion ist fehlgeschlagen.");
  }

  return data;
}
