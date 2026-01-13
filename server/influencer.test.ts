import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the database functions with correct names
vi.mock("./db", () => ({
  getDb: vi.fn(),
  getUserByOpenId: vi.fn(),
  upsertUser: vi.fn(),
  getAllUsers: vi.fn(() => Promise.resolve([])),
  updateUserRole: vi.fn(),
  updateUserStatus: vi.fn(),
  createInfluencer: vi.fn(),
  updateInfluencer: vi.fn(),
  getInfluencerById: vi.fn(),
  getInfluencerByEmail: vi.fn(),
  getAllInfluencers: vi.fn(() => Promise.resolve([])),
  getInfluencersByUserId: vi.fn(() => Promise.resolve([])),
  assignInfluencerToUser: vi.fn(),
  removeInfluencerAssignment: vi.fn(),
  getInfluencerAssignments: vi.fn(() => Promise.resolve([])),
  getUserAssignedInfluencerIds: vi.fn(() => Promise.resolve([])),
  createProposal: vi.fn(),
  updateProposal: vi.fn(),
  getProposalById: vi.fn(),
  getAllProposals: vi.fn(() => Promise.resolve([])),
  getProposalsByInfluencerIds: vi.fn(() => Promise.resolve([])),
  getProposalsByStatus: vi.fn(() => Promise.resolve([])),
  getProposalStats: vi.fn(() => Promise.resolve({ total: 0, byStatus: {}, byClassification: {} })),
  createProposalInteraction: vi.fn(),
  getProposalInteractions: vi.fn(() => Promise.resolve([])),
  createResponseTemplate: vi.fn(),
  updateResponseTemplate: vi.fn(),
  deleteResponseTemplate: vi.fn(),
  getAllResponseTemplates: vi.fn(() => Promise.resolve([])),
  getResponseTemplateById: vi.fn(),
  createEmailConfiguration: vi.fn(),
  updateEmailConfiguration: vi.fn(),
  getEmailConfigurationByInfluencer: vi.fn(),
  getInfluencerByInboundEmail: vi.fn(),
  getAllEmailConfigurations: vi.fn(() => Promise.resolve([])),
}));

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-user",
    email: "admin@example.com",
    name: "Admin User",
    loginMethod: "manus",
    role: "admin",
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

function createDiretorContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "diretor-user",
    email: "diretor@example.com",
    name: "Diretor User",
    loginMethod: "manus",
    role: "diretor",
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

function createColaboradorContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 3,
    openId: "colaborador-user",
    email: "colaborador@example.com",
    name: "Colaborador User",
    loginMethod: "manus",
    role: "colaborador",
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

function createUnauthenticatedContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

describe("influencer.list", () => {
  it("returns empty list when no influencers exist (admin)", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.influencer.list();

    expect(result).toEqual([]);
  });

  it("returns empty list for colaborador users", async () => {
    const ctx = createColaboradorContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.influencer.list();

    expect(result).toEqual([]);
  });

  it("throws error for unauthenticated users", async () => {
    const ctx = createUnauthenticatedContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.influencer.list()).rejects.toThrow();
  });
});

describe("proposal.list", () => {
  it("returns empty list when no proposals exist (admin)", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.proposal.list();

    expect(result).toEqual([]);
  });

  it("returns empty list for colaborador users", async () => {
    const ctx = createColaboradorContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.proposal.list();

    expect(result).toEqual([]);
  });

  it("throws error for unauthenticated users", async () => {
    const ctx = createUnauthenticatedContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.proposal.list()).rejects.toThrow();
  });
});

describe("template.list", () => {
  it("returns empty list when no templates exist", async () => {
    const ctx = createColaboradorContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.template.list();

    expect(result).toEqual([]);
  });

  it("throws error for unauthenticated users", async () => {
    const ctx = createUnauthenticatedContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.template.list()).rejects.toThrow();
  });
});

describe("user.list", () => {
  it("returns empty list when no users exist (admin)", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.user.list();

    expect(result).toEqual([]);
  });

  it("returns empty list for diretor users", async () => {
    const ctx = createDiretorContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.user.list();

    expect(result).toEqual([]);
  });

  it("throws error for colaborador users", async () => {
    const ctx = createColaboradorContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.user.list()).rejects.toThrow();
  });

  it("throws error for unauthenticated users", async () => {
    const ctx = createUnauthenticatedContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.user.list()).rejects.toThrow();
  });
});

describe("auth.me", () => {
  it("returns user data for authenticated admin", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.me();

    expect(result).toMatchObject({
      id: 1,
      openId: "admin-user",
      email: "admin@example.com",
      name: "Admin User",
      role: "admin",
    });
  });

  it("returns user data for authenticated colaborador", async () => {
    const ctx = createColaboradorContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.me();

    expect(result).toMatchObject({
      id: 3,
      openId: "colaborador-user",
      email: "colaborador@example.com",
      name: "Colaborador User",
      role: "colaborador",
    });
  });

  it("returns null for unauthenticated users", async () => {
    const ctx = createUnauthenticatedContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.me();

    expect(result).toBeNull();
  });
});

describe("auth.logout", () => {
  it("clears session cookie and returns success", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.logout();

    expect(result).toEqual({ success: true });
    expect(ctx.res.clearCookie).toHaveBeenCalled();
  });
});
