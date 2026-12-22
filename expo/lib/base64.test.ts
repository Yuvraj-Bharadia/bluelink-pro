import { expect, test } from "bun:test";

import { toBase64 } from "./base64";

test("toBase64 matches the standard encoding for every padding length", () => {
  for (const text of ["", "f", "fo", "foo", "foob", "fooba", "foobar"]) {
    expect(toBase64(new TextEncoder().encode(text))).toBe(Buffer.from(text).toString("base64"));
  }
  const bytes = Uint8Array.from({ length: 256 }, (_, i) => i);
  expect(toBase64(bytes)).toBe(Buffer.from(bytes).toString("base64"));
});
