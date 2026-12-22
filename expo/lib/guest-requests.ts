import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Private link codes of bookings made without an account, kept on this phone so they show under Bookings
// and can be saved to an account later. Quick view has no secure store, so it falls back to web storage.
const KEY = "bluelink.guest-requests";
const MAX = 20;

async function read(): Promise<string | null> {
  return Platform.OS === "web" ? AsyncStorage.getItem(KEY) : SecureStore.getItemAsync(KEY);
}

async function write(tokens: string[]): Promise<void> {
  const value = JSON.stringify(tokens.slice(0, MAX));
  if (Platform.OS === "web") await AsyncStorage.setItem(KEY, value);
  else await SecureStore.setItemAsync(KEY, value);
}

export async function loadGuestTokens(): Promise<string[]> {
  try {
    const parsed: unknown = JSON.parse((await read()) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === "string") : [];
  } catch {
    return [];
  }
}

export async function rememberGuestToken(token: string): Promise<void> {
  const tokens = await loadGuestTokens();
  if (!tokens.includes(token)) await write([token, ...tokens]);
}

export async function forgetGuestTokens(tokens?: string[]): Promise<void> {
  if (!tokens) return write([]);
  const current = await loadGuestTokens();
  await write(current.filter((t) => !tokens.includes(t)));
}
