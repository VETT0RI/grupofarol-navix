import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import * as db from "./db";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(role: "admin" | "diretor" | "colaborador" = "admin"): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user-123",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role,
    isActive: true,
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
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

describe("proposal.countNewProposals", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns count of new proposals for admin user", async () => {
    // Mock the db function
    vi.spyOn(db, "countNewProposals").mockResolvedValue({
      newCount: 5,
      newResponseCount: 2,
    });

    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.proposal.countNewProposals();

    expect(result).toEqual({
      newCount: 5,
      newResponseCount: 2,
    });
    expect(db.countNewProposals).toHaveBeenCalledWith(); // Admin sees all
  });

  it("returns count filtered by influencer for colaborador user", async () => {
    // Mock the db functions
    vi.spyOn(db, "getUserAssignedInfluencerIds").mockResolvedValue([1, 2, 3]);
    vi.spyOn(db, "countNewProposals").mockResolvedValue({
      newCount: 2,
      newResponseCount: 1,
    });

    const ctx = createAuthContext("colaborador");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.proposal.countNewProposals();

    expect(result).toEqual({
      newCount: 2,
      newResponseCount: 1,
    });
    expect(db.getUserAssignedInfluencerIds).toHaveBeenCalledWith(1);
    expect(db.countNewProposals).toHaveBeenCalledWith([1, 2, 3]);
  });

  it("returns zero counts when no new proposals exist", async () => {
    vi.spyOn(db, "countNewProposals").mockResolvedValue({
      newCount: 0,
      newResponseCount: 0,
    });

    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.proposal.countNewProposals();

    expect(result).toEqual({
      newCount: 0,
      newResponseCount: 0,
    });
  });
});

describe("proposal.getNewProposalIds", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns IDs of new proposals for admin user", async () => {
    vi.spyOn(db, "getNewProposalIds").mockResolvedValue([101, 102, 103]);

    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.proposal.getNewProposalIds();

    expect(result).toEqual([101, 102, 103]);
    expect(db.getNewProposalIds).toHaveBeenCalledWith();
  });

  it("returns IDs filtered by influencer for colaborador user", async () => {
    vi.spyOn(db, "getUserAssignedInfluencerIds").mockResolvedValue([1, 2]);
    vi.spyOn(db, "getNewProposalIds").mockResolvedValue([101, 102]);

    const ctx = createAuthContext("colaborador");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.proposal.getNewProposalIds();

    expect(result).toEqual([101, 102]);
    expect(db.getUserAssignedInfluencerIds).toHaveBeenCalledWith(1);
    expect(db.getNewProposalIds).toHaveBeenCalledWith([1, 2]);
  });

  it("returns empty array when no new proposals exist", async () => {
    vi.spyOn(db, "getNewProposalIds").mockResolvedValue([]);

    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);

    const result = await caller.proposal.getNewProposalIds();

    expect(result).toEqual([]);
  });
});
