import { describe, expect, it } from "vitest";
import { resolveRequestOrigin } from "./request-origin";

const INTERNAL_URL = "http://0.0.0.0:3000/api/auth/callback?code=abc";

describe("resolveRequestOrigin", () => {
  it("プロキシのヘッダーがあれば公開側のオリジンを返す", () => {
    const headers = new Headers({
      "x-forwarded-host": "admin.example.com",
      "x-forwarded-proto": "https",
    });
    expect(resolveRequestOrigin(INTERNAL_URL, headers)).toBe(
      "https://admin.example.com"
    );
  });

  it("proto がなければ https とみなす", () => {
    const headers = new Headers({ "x-forwarded-host": "admin.example.com" });
    expect(resolveRequestOrigin(INTERNAL_URL, headers)).toBe(
      "https://admin.example.com"
    );
  });

  it("多段プロキシでは先頭の値を使う", () => {
    const headers = new Headers({
      "x-forwarded-host": "admin.example.com, internal",
      "x-forwarded-proto": "https, http",
    });
    expect(resolveRequestOrigin(INTERNAL_URL, headers)).toBe(
      "https://admin.example.com"
    );
  });

  it("ヘッダーがなければ request.url のオリジンを返す", () => {
    expect(
      resolveRequestOrigin(
        "http://localhost:3001/api/auth/callback",
        new Headers()
      )
    ).toBe("http://localhost:3001");
  });
});
