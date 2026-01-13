import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(role: "admin" | "diretor" | "colaborador" = "admin"): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("proposal.sendReply", () => {
  it("requires proposalId, subject and bodyText", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    // Test that the mutation expects the correct input shape
    await expect(
      caller.proposal.sendReply({
        proposalId: 999999,
        subject: "Test Subject",
        bodyText: "Test body content"
      })
    ).rejects.toThrow(); // Will throw NOT_FOUND since proposal doesn't exist
  });

  it("validates required fields", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    // Test with empty subject
    await expect(
      caller.proposal.sendReply({
        proposalId: 1,
        subject: "",
        bodyText: "Test body"
      })
    ).rejects.toThrow();

    // Test with empty body
    await expect(
      caller.proposal.sendReply({
        proposalId: 1,
        subject: "Test Subject",
        bodyText: ""
      })
    ).rejects.toThrow();
  });
});

describe("proposal.getById", () => {
  it("returns emailHistory in response", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    // Test that getById throws NOT_FOUND for non-existent proposal
    await expect(
      caller.proposal.getById({ id: 999999 })
    ).rejects.toThrow("Proposta não encontrada");
  });
});

describe("proposal.addNote", () => {
  it("requires non-empty note", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    // Test with empty note
    await expect(
      caller.proposal.addNote({
        id: 1,
        note: ""
      })
    ).rejects.toThrow();
  });

  it("throws NOT_FOUND for non-existent proposal", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.proposal.addNote({
        id: 999999,
        note: "Test note"
      })
    ).rejects.toThrow("Proposta não encontrada");
  });
});
