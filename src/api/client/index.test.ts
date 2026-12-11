import { afterEach, describe, expect, it, vi } from "vitest";
import { get } from "./index";
import { clearLocalAuth } from "@/lib/auth";
vi.mock("@/lib/auth", () => ({ clearLocalAuth: vi.fn() }));
afterEach(() => vi.clearAllMocks());
describe("API authorization failures", () => {
  it("keeps a valid session on forbidden resources", async () => {
    await expect(
      get("/pipelines/restricted", {
        adapter: async () => {
          throw Object.assign(new Error("Forbidden"), {
            response: {
              status: 403,
              data: { errMsg: "Missing pipeline:read" },
            },
          });
        },
      }),
    ).rejects.toMatchObject({ status: 403, message: "Missing pipeline:read" });
    expect(clearLocalAuth).not.toHaveBeenCalled();
  });
});

describe("binary API responses", () => {
  it("retains binary bytes and attachment headers", async () => {
    const { getBlob } = await import("./index");
    const blob = new Blob(['{"artifact":true}'], { type: "application/json" });
    const result = await getBlob("/projects/p/artifacts/a/download", {
      adapter: async (config) => ({
        config,
        status: 200,
        statusText: "OK",
        data: blob,
        headers: {
          "content-disposition": 'attachment; filename="report.json"',
        },
      }),
    });
    expect(result.data).toBe(blob);
    expect(result.headers["content-disposition"]).toContain("report.json");
    expect(result.config.withCredentials).toBe(true);
  });
  it("decodes binary error responses without clearing a valid session", async () => {
    const { getBlob } = await import("./index");
    const body = '{"errMsg":"Artifact expired"}';
    const blob = Object.assign(new Blob([body], { type: "application/json" }), {
      text: async () => body,
    });
    await expect(
      getBlob("/projects/p/artifacts/a/download", {
        adapter: async () => {
          throw Object.assign(new Error("Request failed"), {
            response: {
              status: 410,
              data: blob,
              headers: { "x-request-id": "artifact-request" },
            },
          });
        },
      }),
    ).rejects.toMatchObject({
      status: 410,
      message: "Artifact expired",
      requestId: "artifact-request",
    });
    expect(clearLocalAuth).not.toHaveBeenCalled();
  });
});

describe("sensitive API requests", () => {
  it("never logs or toasts raw envelope failures and preserves only safe error metadata", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { post } = await import("./index");
    let caught: unknown;
    try {
      await post(
        "/storage/configs",
        { config: "REQUEST-SECRET-CANARY" },
        {
          silence: true,
          sensitive: true,
          adapter: async (config) => ({
            config,
            status: 200,
            statusText: "OK",
            headers: {},
            data: {
              code: 400,
              errMsg: "RESPONSE-SECRET-CANARY",
              path: "PATH-SECRET-CANARY",
            },
          }),
        },
      );
    } catch (error) {
      caught = error;
    }
    expect(caught).toMatchObject({
      message: "Storage request failed",
      code: 400,
    });
    expect(JSON.stringify(caught)).not.toContain("CANARY");
    expect(caught).not.toHaveProperty("cause");
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
  it("drops transport causes containing request bodies while retaining 403 status", async () => {
    const { post } = await import("./index");
    let caught: unknown;
    try {
      await post(
        "/storage/configs",
        { config: "REQUEST-SECRET-CANARY" },
        {
          silence: true,
          sensitive: true,
          adapter: async (config) => {
            throw Object.assign(new Error("TRANSPORT-SECRET-CANARY"), {
              config,
              response: {
                config,
                status: 403,
                data: {
                  errMsg: "RESPONSE-SECRET-CANARY",
                  path: "PATH-SECRET-CANARY",
                },
              },
            });
          },
        },
      );
    } catch (error) {
      caught = error;
    }
    expect(caught).toMatchObject({
      message: "Storage request failed",
      status: 403,
    });
    expect(caught).not.toHaveProperty("cause");
    expect(JSON.stringify(caught)).not.toContain("CANARY");
    expect(clearLocalAuth).not.toHaveBeenCalled();
  });
});

describe("scoped API error redaction", () => {
  it.each(["envelope", "transport"] as const)(
    "suppresses untrusted %s diagnostics while keeping actionable status",
    async (mode) => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      let caught: unknown;
      try {
        await get("/organization/synthetic", {
          silence: true,
          redactErrors: true,
          adapter: async (config) => {
            const response = {
              config,
              status: mode === "transport" ? 403 : 200,
              statusText: "Forbidden",
              headers: { "x-request-id": "synthetic-trace" },
              data: {
                code: 403,
                errMsg: "RESPONSE-PRIVATE-CANARY",
                path: "PATH-PRIVATE-CANARY",
              },
            };
            if (mode === "transport")
              throw Object.assign(new Error("TRANSPORT-CANARY"), {
                config,
                response,
              });
            return response;
          },
        });
      } catch (error) {
        caught = error;
      }
      expect(caught).toMatchObject({
        message: "Scoped request failed",
        requestId: "synthetic-trace",
      });
      expect(JSON.stringify(caught)).not.toContain("CANARY");
      expect(caught).not.toHaveProperty("cause");
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    },
  );
});

describe("expired access tokens", () => {
  const ok = (detail: unknown, config: any) => ({
    data: { code: 200, msg: "ok", detail },
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  });

  afterEach(async () => {
    const { default: authStore } = await import("@/store/auth");
    authStore.clearTokens();
  });

  it("refreshes once and replays the request with the new token", async () => {
    const { default: authStore } = await import("@/store/auth");
    authStore.setTokens({ accessToken: "old", refreshToken: "refresh-1" });
    const seen: Array<{ url?: string; auth?: string; body?: string }> = [];
    const adapter = async (config: any) => {
      seen.push({
        url: config.url,
        auth: config.headers?.Authorization,
        body: config.data,
      });
      if (config.url === "/users/refresh") {
        return ok({ accessToken: "new", refreshToken: "refresh-2" }, config);
      }
      if (config.headers?.Authorization === "Bearer old") {
        return {
          data: { code: 4407, errMsg: "Token is expired", path: config.url },
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      }
      return ok({ value: 1 }, config);
    };
    await expect(get("/projects", { adapter })).resolves.toEqual({ value: 1 });
    expect(seen.map((s) => s.url)).toEqual([
      "/projects",
      "/users/refresh",
      "/projects",
    ]);
    expect(JSON.parse(seen[1].body ?? "{}")).toEqual({
      refreshToken: "refresh-1",
    });
    expect(seen[2].auth).toBe("Bearer new");
    expect(authStore.getState().refreshToken).toBe("refresh-2");
    expect(clearLocalAuth).not.toHaveBeenCalled();
  });

  it("clears the session when the refresh token is rejected", async () => {
    const { default: authStore } = await import("@/store/auth");
    authStore.setTokens({ accessToken: "old", refreshToken: "stale" });
    const adapter = async (config: any) => {
      if (config.url === "/users/refresh") {
        throw Object.assign(new Error("Unauthorized"), {
          config,
          response: {
            status: 401,
            data: { code: 4405, errMsg: "Invalid token", path: config.url },
            headers: {},
            config,
          },
        });
      }
      throw Object.assign(new Error("Unauthorized"), {
        config,
        response: {
          status: 401,
          data: { code: 4407, errMsg: "Token is expired", path: config.url },
          headers: {},
          config,
        },
      });
    };
    await expect(get("/projects", { adapter })).rejects.toMatchObject({
      status: 401,
    });
    await vi.waitFor(() => expect(clearLocalAuth).toHaveBeenCalled());
  });
});
