export const API_KEY_STORAGE_KEY = "gartenapp.mistral-api-key.v1";

export type ApiKeyStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function readStoredApiKey(storage: ApiKeyStorage) {
  return storage.getItem(API_KEY_STORAGE_KEY) ?? "";
}

export function writeStoredApiKey(storage: ApiKeyStorage, apiKey: string) {
  const trimmed = apiKey.trim();
  if (trimmed) {
    storage.setItem(API_KEY_STORAGE_KEY, trimmed);
  } else {
    storage.removeItem(API_KEY_STORAGE_KEY);
  }
}

export function clearStoredApiKey(storage: ApiKeyStorage) {
  storage.removeItem(API_KEY_STORAGE_KEY);
}
