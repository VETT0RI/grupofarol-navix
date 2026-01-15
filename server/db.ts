import { eq, and, desc, sql, inArray, notInArray, isNull, isNotNull, lt } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  users, InsertUser, User,
  influencers, InsertInfluencer, Influencer,
  influencerAssignments, InsertInfluencerAssignment,
  proposals, InsertProposal, Proposal,
  proposalInteractions, InsertProposalInteraction,
  responseTemplates, InsertResponseTemplate,
  emailConfigurations, InsertEmailConfiguration,
  emailMessages, InsertEmailMessage, EmailMessage,
  emailAttachments, InsertEmailAttachment, EmailAttachment,
  emailQueue, InsertEmailQueueItem, EmailQueueItem,
  emailNotes, InsertEmailNote, EmailNote
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============================================
// USER QUERIES
// ============================================

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(users).orderBy(desc(users.createdAt));
}

export async function updateUserRole(userId: number, role: "admin" | "diretor" | "colaborador") {
  const db = await getDb();
  if (!db) return;

  await db.update(users).set({ role }).where(eq(users.id, userId));
}

export async function updateUserStatus(userId: number, isActive: boolean) {
  const db = await getDb();
  if (!db) return;

  await db.update(users).set({ isActive }).where(eq(users.id, userId));
}

export async function getUserById(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createUser(data: {
  name: string;
  email: string;
  passwordHash: string;
  role?: "admin" | "diretor" | "colaborador";
  mustChangePassword?: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(users).values({
    name: data.name,
    email: data.email,
    passwordHash: data.passwordHash,
    role: data.role || 'colaborador',
    mustChangePassword: data.mustChangePassword ?? true,
    loginMethod: 'local',
    lastSignedIn: new Date(),
  });
  return result[0].insertId;
}

export async function updateUserPassword(userId: number, passwordHash: string, mustChangePassword: boolean) {
  const db = await getDb();
  if (!db) return;

  await db.update(users).set({ passwordHash, mustChangePassword }).where(eq(users.id, userId));
}

export async function updateUserLastSignedIn(userId: number) {
  const db = await getDb();
  if (!db) return;

  await db.update(users).set({ lastSignedIn: new Date() }).where(eq(users.id, userId));
}

export async function getActiveUsers() {
  const db = await getDb();
  if (!db) return [];

  return await db.select({
    id: users.id,
    name: users.name,
    email: users.email,
    role: users.role,
  }).from(users).where(eq(users.isActive, true)).orderBy(users.name);
}

// ============================================
// INFLUENCER QUERIES
// ============================================

export async function createInfluencer(data: InsertInfluencer) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(influencers).values(data);
  return result[0].insertId;
}

export async function updateInfluencer(id: number, data: Partial<InsertInfluencer>) {
  const db = await getDb();
  if (!db) return;

  await db.update(influencers).set(data).where(eq(influencers.id, id));
}

export async function getInfluencerById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(influencers).where(eq(influencers.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getInfluencerByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(influencers).where(eq(influencers.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getInfluencerByInboundEmail(inboundEmail: string, excludeId?: number) {
  const db = await getDb();
  if (!db) return undefined;

  let query = db.select().from(influencers).where(eq(influencers.inboundEmail, inboundEmail));
  
  const result = await query.limit(1);
  
  // Se temos um ID para excluir (caso de edição), verificar se o resultado é o mesmo influenciador
  if (result.length > 0 && excludeId && result[0].id === excludeId) {
    return undefined; // O email pertence ao próprio influenciador sendo editado
  }
  
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllInfluencers() {
  const db = await getDb();
  if (!db) return [];

  // Buscar todos os influenciadores
  const influencerList = await db
    .select()
    .from(influencers)
    .orderBy(desc(influencers.isActive), influencers.name);
  
  // Coletar IDs de responsáveis
  const comercialIds = influencerList
    .filter(i => i.comercialResponsavelId)
    .map(i => i.comercialResponsavelId as number);
  const agenteIds = influencerList
    .filter(i => i.agenteResponsavelId)
    .map(i => i.agenteResponsavelId as number);
  
  const allUserIds = Array.from(new Set([...comercialIds, ...agenteIds]));
  
  // Buscar usuários responsáveis
  let usersMap: Record<number, { id: number; name: string | null; email: string | null }> = {};
  if (allUserIds.length > 0) {
    const usersList = await db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(inArray(users.id, allUserIds));
    usersMap = Object.fromEntries(usersList.map(u => [u.id, u]));
  }
  
  // Transformar resultado para incluir objetos de responsáveis
  return influencerList.map(r => ({
    id: r.id,
    name: r.name,
    email: r.email,
    instagramHandle: r.instagramHandle,
    youtubeChannel: r.youtubeChannel,
    tiktokHandle: r.tiktokHandle,
    followersInstagram: r.followersInstagram,
    followersYoutube: r.followersYoutube,
    followersTiktok: r.followersTiktok,
    category: r.category,
    margensFarol: r.margensFarol,
    margensFarolCustom: r.margensFarolCustom,
    notes: r.notes,
    isActive: r.isActive,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    inboundEmail: r.inboundEmail,
    comercialResponsavelId: r.comercialResponsavelId,
    agenteResponsavelId: r.agenteResponsavelId,
    comercialResponsavel: r.comercialResponsavelId ? usersMap[r.comercialResponsavelId] || null : null,
    agenteResponsavel: r.agenteResponsavelId ? usersMap[r.agenteResponsavelId] || null : null,
  }));
}

export async function getInfluencersByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];

  const assignments = await db
    .select({ influencerId: influencerAssignments.influencerId })
    .from(influencerAssignments)
    .where(eq(influencerAssignments.userId, userId));

  if (assignments.length === 0) return [];

  const influencerIds = assignments.map(a => a.influencerId);
  const influencerList = await db
    .select()
    .from(influencers)
    .where(inArray(influencers.id, influencerIds))
    .orderBy(desc(influencers.isActive), influencers.name);
  
  // Coletar IDs de responsáveis
  const comercialIds = influencerList
    .filter(i => i.comercialResponsavelId)
    .map(i => i.comercialResponsavelId as number);
  const agenteIds = influencerList
    .filter(i => i.agenteResponsavelId)
    .map(i => i.agenteResponsavelId as number);
  
  const allUserIds = Array.from(new Set([...comercialIds, ...agenteIds]));
  
  // Buscar usuários responsáveis
  let usersMap: Record<number, { id: number; name: string | null; email: string | null }> = {};
  if (allUserIds.length > 0) {
    const usersList = await db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(inArray(users.id, allUserIds));
    usersMap = Object.fromEntries(usersList.map(u => [u.id, u]));
  }
  
  return influencerList.map(r => ({
    id: r.id,
    name: r.name,
    email: r.email,
    instagramHandle: r.instagramHandle,
    youtubeChannel: r.youtubeChannel,
    tiktokHandle: r.tiktokHandle,
    followersInstagram: r.followersInstagram,
    followersYoutube: r.followersYoutube,
    followersTiktok: r.followersTiktok,
    category: r.category,
    margensFarol: r.margensFarol,
    margensFarolCustom: r.margensFarolCustom,
    notes: r.notes,
    isActive: r.isActive,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    inboundEmail: r.inboundEmail,
    comercialResponsavelId: r.comercialResponsavelId,
    agenteResponsavelId: r.agenteResponsavelId,
    comercialResponsavel: r.comercialResponsavelId ? usersMap[r.comercialResponsavelId] || null : null,
    agenteResponsavel: r.agenteResponsavelId ? usersMap[r.agenteResponsavelId] || null : null,
  }));
}

export async function deleteInfluencer(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Primeiro, remover todas as atribuições do influenciador
  await db.delete(influencerAssignments).where(eq(influencerAssignments.influencerId, id));
  
  // Remover configurações de email
  await db.delete(emailConfigurations).where(eq(emailConfigurations.influencerId, id));
  
  // Finalmente, remover o influenciador
  await db.delete(influencers).where(eq(influencers.id, id));
}

// ============================================
// INFLUENCER ASSIGNMENT QUERIES
// ============================================

export async function assignInfluencerToUser(influencerId: number, userId: number, isPrimary: boolean = true) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(influencerAssignments).values({ influencerId, userId, isPrimary });
}

export async function removeInfluencerAssignment(influencerId: number, userId: number) {
  const db = await getDb();
  if (!db) return;

  await db.delete(influencerAssignments).where(
    and(
      eq(influencerAssignments.influencerId, influencerId),
      eq(influencerAssignments.userId, userId)
    )
  );
}

export async function getInfluencerAssignments(influencerId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select({
      assignment: influencerAssignments,
      user: users
    })
    .from(influencerAssignments)
    .innerJoin(users, eq(influencerAssignments.userId, users.id))
    .where(eq(influencerAssignments.influencerId, influencerId));
}

export async function getUserAssignedInfluencerIds(userId: number): Promise<number[]> {
  const db = await getDb();
  if (!db) return [];

  const assignments = await db
    .select({ influencerId: influencerAssignments.influencerId })
    .from(influencerAssignments)
    .where(eq(influencerAssignments.userId, userId));

  return assignments.map(a => a.influencerId);
}

// ============================================
// PROPOSAL QUERIES
// ============================================

export async function createProposal(data: InsertProposal) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Obter o próximo número de proposta
  const nextNumber = await getNextProposalNumber();
  
  const result = await db.insert(proposals).values({
    ...data,
    proposalNumber: nextNumber
  });
  return result[0].insertId;
}

// Obter o próximo número sequencial de proposta
export async function getNextProposalNumber(): Promise<number> {
  const db = await getDb();
  if (!db) return 1;

  const result = await db
    .select({ maxNumber: sql<number>`COALESCE(MAX(${proposals.proposalNumber}), 0)` })
    .from(proposals);

  return (result[0]?.maxNumber || 0) + 1;
}

export async function updateProposal(id: number, data: Partial<InsertProposal>) {
  const db = await getDb();
  if (!db) return;

  await db.update(proposals).set(data).where(eq(proposals.id, id));
}

export async function getProposalById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(proposals).where(eq(proposals.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllProposals() {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(proposals)
    .orderBy(desc(proposals.receivedAt));
}

export async function getProposalsByInfluencerId(influencerId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(proposals)
    .where(eq(proposals.influencerId, influencerId))
    .orderBy(desc(proposals.receivedAt));
}

export async function getProposalsByInfluencerIds(influencerIds: number[]) {
  const db = await getDb();
  if (!db) return [];
  if (influencerIds.length === 0) return [];

  return await db
    .select()
    .from(proposals)
    .where(inArray(proposals.influencerId, influencerIds))
    .orderBy(desc(proposals.receivedAt));
}

export async function getProposalsByStatus(status: string) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(proposals)
    .where(eq(proposals.status, status as any))
    .orderBy(desc(proposals.receivedAt));
}

export async function getProposalStats() {
  const db = await getDb();
  if (!db) return null;

  const stats = await db
    .select({
      status: proposals.status,
      count: sql<number>`count(*)`.as('count')
    })
    .from(proposals)
    .groupBy(proposals.status);

  return stats;
}

export async function getProposalBySenderAndInfluencer(senderEmail: string, influencerId: number) {
  const db = await getDb();
  if (!db) return undefined;

  // Buscar proposta mais recente do mesmo remetente para o mesmo influenciador
  // que não esteja fechada ou recusada
  const result = await db
    .select()
    .from(proposals)
    .where(
      and(
        eq(proposals.senderEmail, senderEmail),
        eq(proposals.influencerId, influencerId),
        notInArray(proposals.status, ['fechada', 'recusada'])
      )
    )
    .orderBy(desc(proposals.receivedAt))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============================================
// PROPOSAL INTERACTION QUERIES
// ============================================

export async function createProposalInteraction(data: InsertProposalInteraction) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(proposalInteractions).values(data);
}

export async function getProposalInteractions(proposalId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select({
      interaction: proposalInteractions,
      user: users
    })
    .from(proposalInteractions)
    .leftJoin(users, eq(proposalInteractions.userId, users.id))
    .where(eq(proposalInteractions.proposalId, proposalId))
    .orderBy(desc(proposalInteractions.createdAt));
}

// ============================================
// RESPONSE TEMPLATE QUERIES
// ============================================

export async function createResponseTemplate(data: InsertResponseTemplate) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(responseTemplates).values(data);
  return result[0].insertId;
}

export async function updateResponseTemplate(id: number, data: Partial<InsertResponseTemplate>) {
  const db = await getDb();
  if (!db) return;

  await db.update(responseTemplates).set(data).where(eq(responseTemplates.id, id));
}

export async function deleteResponseTemplate(id: number) {
  const db = await getDb();
  if (!db) return;

  await db.update(responseTemplates).set({ isActive: false }).where(eq(responseTemplates.id, id));
}

export async function getAllResponseTemplates() {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(responseTemplates)
    .where(eq(responseTemplates.isActive, true))
    .orderBy(responseTemplates.name);
}

export async function getResponseTemplateById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(responseTemplates).where(eq(responseTemplates.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============================================
// EMAIL CONFIGURATION QUERIES
// ============================================

export async function createEmailConfiguration(data: InsertEmailConfiguration) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(emailConfigurations).values(data);
}

export async function updateEmailConfiguration(influencerId: number, data: Partial<InsertEmailConfiguration>) {
  const db = await getDb();
  if (!db) return;

  await db.update(emailConfigurations).set(data).where(eq(emailConfigurations.influencerId, influencerId));
}

export async function getEmailConfigurationByInfluencer(influencerId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(emailConfigurations)
    .where(eq(emailConfigurations.influencerId, influencerId))
    .limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getInfluencerByEmailConfig(inboundEmail: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select({ influencer: influencers })
    .from(emailConfigurations)
    .innerJoin(influencers, eq(emailConfigurations.influencerId, influencers.id))
    .where(eq(emailConfigurations.inboundEmail, inboundEmail))
    .limit(1);

  return result.length > 0 ? result[0].influencer : undefined;
}

export async function getAllEmailConfigurations() {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select({
      config: emailConfigurations,
      influencer: influencers
    })
    .from(emailConfigurations)
    .innerJoin(influencers, eq(emailConfigurations.influencerId, influencers.id))
    .where(eq(emailConfigurations.isActive, true));
}

// ============================================
// EMAIL MESSAGES QUERIES
// ============================================

export async function createEmailMessage(data: InsertEmailMessage) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(emailMessages).values(data);
  return result[0].insertId;
}

export async function getEmailMessagesByProposal(proposalId: number) {
  const db = await getDb();
  if (!db) return [];

  const messages = await db
    .select({
      message: emailMessages,
      sentByUser: users
    })
    .from(emailMessages)
    .leftJoin(users, eq(emailMessages.sentByUserId, users.id))
    .where(eq(emailMessages.proposalId, proposalId))
    .orderBy(desc(emailMessages.sentAt)); // Mais recentes primeiro
  
  // Buscar anexos para cada mensagem
  const messagesWithAttachments = await Promise.all(
    messages.map(async (m) => {
      const attachments = await db
        .select()
        .from(emailAttachments)
        .where(eq(emailAttachments.emailMessageId, m.message.id));
      return {
        ...m,
        attachments
      };
    })
  );
  
  return messagesWithAttachments;
}

export async function getLastEmailMessageByProposal(proposalId: number) {
  const db = await getDb();
  if (!db) return null;

  const results = await db
    .select()
    .from(emailMessages)
    .where(eq(emailMessages.proposalId, proposalId))
    .orderBy(desc(emailMessages.sentAt))
    .limit(1);

  return results[0] || null;
}

// Buscar proposta pelo messageId de um email (para threading)
export async function getProposalByMessageId(messageId: string): Promise<Proposal | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  // Buscar o email com esse messageId e retornar a proposta associada
  const result = await db
    .select({ proposal: proposals })
    .from(emailMessages)
    .innerJoin(proposals, eq(emailMessages.proposalId, proposals.id))
    .where(eq(emailMessages.messageId, messageId))
    .limit(1);

  return result.length > 0 ? result[0].proposal : undefined;
}

// Buscar proposta pelo subject original e remetente (fallback para threading)
export async function getProposalBySubjectAndSender(
  originalSubject: string, 
  senderEmail: string, 
  influencerId: number
): Promise<Proposal | undefined> {
  const db = await getDb();
  if (!db) return undefined;

  // Buscar proposta com mesmo assunto (ou similar) do mesmo remetente para o mesmo influenciador
  // Isso é um fallback quando os headers de threading não estão presentes
  const result = await db
    .select()
    .from(proposals)
    .where(
      and(
        eq(proposals.senderEmail, senderEmail),
        eq(proposals.influencerId, influencerId),
        eq(proposals.subject, originalSubject),
        isNull(proposals.deletedAt)
      )
    )
    .orderBy(desc(proposals.receivedAt))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Buscar emails que não são propostas (recusados com classificação não comercial)
export async function getOtherEmails(): Promise<Proposal[]> {
  const db = await getDb();
  if (!db) return [];

  // Buscar propostas recusadas que não são propostas comerciais ou parcerias
  // Excluir emails que foram soft deleted
  const result = await db
    .select()
    .from(proposals)
    .where(
      and(
        eq(proposals.status, 'recusada'),
        inArray(proposals.classification, ['spam', 'fa', 'teste', 'outros']),
        isNull(proposals.deletedAt)
      )
    )
    .orderBy(desc(proposals.receivedAt));

  return result;
}

// Soft delete de proposta/email
export async function softDeleteProposal(proposalId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db
    .update(proposals)
    .set({ deletedAt: new Date() })
    .where(eq(proposals.id, proposalId));
}

// Excluir permanentemente emails recusados com mais de X dias
export async function deleteOldArchivedEmails(daysOld: number): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);

  // Buscar emails recusados antigos que não são propostas comerciais
  const oldEmails = await db
    .select({ id: proposals.id })
    .from(proposals)
    .where(
      and(
        eq(proposals.status, 'recusada'),
        inArray(proposals.classification, ['spam', 'fa', 'teste', 'outros']),
        lt(proposals.receivedAt, cutoffDate),
        isNull(proposals.deletedAt)
      )
    );

  if (oldEmails.length === 0) return 0;

  // Soft delete em lote
  const ids = oldEmails.map(e => e.id);
  await db
    .update(proposals)
    .set({ deletedAt: new Date() })
    .where(inArray(proposals.id, ids));

  return ids.length;
}

// Buscar proposta excluída por ID
export async function getDeletedProposalById(proposalId: number): Promise<Proposal | null> {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(proposals)
    .where(
      and(
        eq(proposals.id, proposalId),
        isNotNull(proposals.deletedAt)
      )
    )
    .limit(1);

  return result[0] || null;
}

// Restaurar proposta excluída
export async function restoreProposal(proposalId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db
    .update(proposals)
    .set({ deletedAt: null })
    .where(eq(proposals.id, proposalId));
}

// Listar emails excluídos (lixeira)
export async function getDeletedEmails(influencerIds?: number[]): Promise<Array<{
  id: number;
  influencerId: number;
  senderEmail: string;
  senderName: string | null;
  subject: string | null;
  bodyText: string | null;
  bodyHtml: string | null;
  receivedAt: Date;
  status: string;
  classification: string | null;
  brandName: string | null;
  aiSummary: string | null;
  notProposalReason: string | null;
  deletedAt: Date | null;
  influencerName: string;
}>> {
  const db = await getDb();
  if (!db) return [];

  const conditions = [isNotNull(proposals.deletedAt)];
  
  if (influencerIds && influencerIds.length > 0) {
    conditions.push(inArray(proposals.influencerId, influencerIds));
  }

  const result = await db
    .select({
      id: proposals.id,
      influencerId: proposals.influencerId,
      senderEmail: proposals.senderEmail,
      senderName: proposals.senderName,
      subject: proposals.subject,
      bodyText: proposals.bodyText,
      bodyHtml: proposals.bodyHtml,
      receivedAt: proposals.receivedAt,
      status: proposals.status,
      classification: proposals.classification,
      brandName: proposals.brandName,
      aiSummary: proposals.aiSummary,
      notProposalReason: proposals.notProposalReason,
      deletedAt: proposals.deletedAt,
      influencerName: influencers.name,
    })
    .from(proposals)
    .innerJoin(influencers, eq(proposals.influencerId, influencers.id))
    .where(and(...conditions))
    .orderBy(desc(proposals.deletedAt));

  return result;
}

// ============================================
// NOTIFICATION HELPERS
// ============================================

// Contar propostas com status "nova" ou "nova_resposta" (não excluídas)
export async function countNewProposals(influencerIds?: number[]): Promise<{ newCount: number; newResponseCount: number }> {
  const db = await getDb();
  if (!db) return { newCount: 0, newResponseCount: 0 };

  const conditions = [
    isNull(proposals.deletedAt),
    inArray(proposals.classification, ['proposta_comercial', 'parceria'])
  ];
  
  if (influencerIds && influencerIds.length > 0) {
    conditions.push(inArray(proposals.influencerId, influencerIds));
  }

  const result = await db
    .select({
      status: proposals.status,
      count: sql<number>`count(*)`.as('count')
    })
    .from(proposals)
    .where(and(...conditions))
    .groupBy(proposals.status);

  const newCount = result.find(r => r.status === 'nova')?.count || 0;
  const newResponseCount = result.find(r => r.status === 'nova_resposta')?.count || 0;

  return { newCount, newResponseCount };
}

// Obter IDs das propostas novas para comparação (detectar novas chegadas)
export async function getNewProposalIds(influencerIds?: number[]): Promise<number[]> {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    isNull(proposals.deletedAt),
    inArray(proposals.classification, ['proposta_comercial', 'parceria']),
    inArray(proposals.status, ['nova', 'nova_resposta'])
  ];
  
  if (influencerIds && influencerIds.length > 0) {
    conditions.push(inArray(proposals.influencerId, influencerIds));
  }

  const result = await db
    .select({ id: proposals.id })
    .from(proposals)
    .where(and(...conditions))
    .orderBy(desc(proposals.receivedAt));

  return result.map(r => r.id);
}


// ============================================
// EMAIL ATTACHMENTS HELPERS
// ============================================

// Criar anexo
export async function createEmailAttachment(attachment: InsertEmailAttachment): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(emailAttachments).values(attachment);
  return result[0].insertId;
}

// Criar múltiplos anexos
export async function createEmailAttachments(attachments: InsertEmailAttachment[]): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  if (attachments.length === 0) return;
  await db.insert(emailAttachments).values(attachments);
}

// Buscar anexos de uma proposta
export async function getAttachmentsByProposal(proposalId: number): Promise<EmailAttachment[]> {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(emailAttachments)
    .where(eq(emailAttachments.proposalId, proposalId))
    .orderBy(desc(emailAttachments.createdAt));
}

// Buscar anexos de uma mensagem específica
export async function getAttachmentsByEmailMessage(emailMessageId: number): Promise<EmailAttachment[]> {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(emailAttachments)
    .where(eq(emailAttachments.emailMessageId, emailMessageId))
    .orderBy(emailAttachments.createdAt);
}

// Contar anexos de uma proposta
export async function countAttachmentsByProposal(proposalId: number): Promise<number> {
  const db = await getDb();
  if (!db) return 0;

  const result = await db
    .select({ count: sql<number>`count(*)`.as('count') })
    .from(emailAttachments)
    .where(eq(emailAttachments.proposalId, proposalId));

  return result[0]?.count || 0;
}

// ============================================
// EMAIL QUEUE HELPERS
// ============================================

// Adicionar email à fila
export async function queueEmail(data: {
  proposalId: number;
  toEmail: string;
  fromEmail: string;
  fromName?: string;
  subject: string;
  bodyText: string;
  bodyHtml?: string;
  inReplyTo?: string;
  references?: string;
  attachments?: Array<{ fileName: string; fileUrl: string; fileType: string; fileSize: number }>;
  queuedByUserId: number;
  delaySeconds?: number;
}): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const scheduledFor = new Date(Date.now() + (data.delaySeconds || 15) * 1000);

  const result = await db.insert(emailQueue).values({
    proposalId: data.proposalId,
    toEmail: data.toEmail,
    fromEmail: data.fromEmail,
    fromName: data.fromName,
    subject: data.subject,
    bodyText: data.bodyText,
    bodyHtml: data.bodyHtml,
    inReplyTo: data.inReplyTo,
    references: data.references,
    attachments: data.attachments ? JSON.stringify(data.attachments) : null,
    queuedByUserId: data.queuedByUserId,
    scheduledFor,
    status: 'pending'
  });

  return result[0].insertId;
}

// Cancelar email da fila
export async function cancelQueuedEmail(queueId: number, userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  // Verificar se o email ainda está pendente e pertence ao usuário
  const [item] = await db
    .select()
    .from(emailQueue)
    .where(and(
      eq(emailQueue.id, queueId),
      eq(emailQueue.status, 'pending')
    ))
    .limit(1);

  if (!item) return false;

  // Cancelar o email
  await db
    .update(emailQueue)
    .set({
      status: 'cancelled',
      cancelledAt: new Date()
    })
    .where(eq(emailQueue.id, queueId));

  return true;
}

// Obter email da fila por ID
export async function getQueuedEmail(queueId: number): Promise<EmailQueueItem | null> {
  const db = await getDb();
  if (!db) return null;

  const [item] = await db
    .select()
    .from(emailQueue)
    .where(eq(emailQueue.id, queueId))
    .limit(1);

  return item || null;
}

// Obter emails pendentes prontos para envio
export async function getPendingEmailsToSend(): Promise<EmailQueueItem[]> {
  const db = await getDb();
  if (!db) return [];

  const now = new Date();

  const items = await db
    .select()
    .from(emailQueue)
    .where(and(
      eq(emailQueue.status, 'pending'),
      lt(emailQueue.scheduledFor, now)
    ))
    .orderBy(emailQueue.scheduledFor);

  return items;
}

// Marcar email como enviado
export async function markEmailAsSent(queueId: number, messageId?: string): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db
    .update(emailQueue)
    .set({
      status: 'sent',
      sentAt: new Date()
    })
    .where(eq(emailQueue.id, queueId));
}

// Reivindicar email para processamento (evita duplicação)
// Usa UPDATE atômico para garantir que apenas uma instância processe o email
export async function claimEmailForProcessing(queueId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  // Atualiza o status para 'processing' apenas se ainda estiver 'pending'
  const result = await db
    .update(emailQueue)
    .set({ status: 'processing' })
    .where(and(
      eq(emailQueue.id, queueId),
      eq(emailQueue.status, 'pending')
    ));

  // Se affectedRows > 0, conseguimos reivindicar o email
  return (result[0] as any)?.affectedRows > 0;
}

// Obter status do email na fila
export async function getEmailQueueStatus(queueId: number): Promise<{ status: string; scheduledFor: Date; secondsRemaining: number } | null> {
  const db = await getDb();
  if (!db) return null;

  const [item] = await db
    .select({
      status: emailQueue.status,
      scheduledFor: emailQueue.scheduledFor
    })
    .from(emailQueue)
    .where(eq(emailQueue.id, queueId))
    .limit(1);

  if (!item) return null;

  const secondsRemaining = Math.max(0, Math.floor((item.scheduledFor.getTime() - Date.now()) / 1000));

  return {
    status: item.status,
    scheduledFor: item.scheduledFor,
    secondsRemaining
  };
}


// ============================================
// EMAIL NOTES QUERIES
// ============================================

// Criar nota para um email específico
export async function createEmailNote(note: InsertEmailNote): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const [result] = await db.insert(emailNotes).values(note);
  return (result as any).insertId;
}

// Obter notas de um email específico
export async function getEmailNotes(emailMessageId: number): Promise<(EmailNote & { user: User | null })[]> {
  const db = await getDb();
  if (!db) return [];

  const notes = await db
    .select()
    .from(emailNotes)
    .where(eq(emailNotes.emailMessageId, emailMessageId))
    .orderBy(desc(emailNotes.createdAt));

  // Buscar usuários para cada nota
  const userIds = Array.from(new Set(notes.map(n => n.userId)));
  const usersData = userIds.length > 0 
    ? await db.select().from(users).where(inArray(users.id, userIds))
    : [];
  
  const userMap = new Map(usersData.map(u => [u.id, u]));

  return notes.map(note => ({
    ...note,
    user: userMap.get(note.userId) || null
  }));
}

// Obter todas as notas de uma proposta
export async function getProposalEmailNotes(proposalId: number): Promise<(EmailNote & { user: User | null })[]> {
  const db = await getDb();
  if (!db) return [];

  const notes = await db
    .select()
    .from(emailNotes)
    .where(eq(emailNotes.proposalId, proposalId))
    .orderBy(desc(emailNotes.createdAt));

  // Buscar usuários para cada nota
  const userIds = Array.from(new Set(notes.map(n => n.userId)));
  const usersData = userIds.length > 0 
    ? await db.select().from(users).where(inArray(users.id, userIds))
    : [];
  
  const userMap = new Map(usersData.map(u => [u.id, u]));

  return notes.map(note => ({
    ...note,
    user: userMap.get(note.userId) || null
  }));
}

// Atualizar nota
export async function updateEmailNote(noteId: number, content: string, mentions: number[]): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db
    .update(emailNotes)
    .set({ content, mentions })
    .where(eq(emailNotes.id, noteId));
}

// Deletar nota
export async function deleteEmailNote(noteId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db.delete(emailNotes).where(eq(emailNotes.id, noteId));
}

// Atualizar resumo de IA da proposta
export async function updateProposalAiSummary(proposalId: number, aiSummary: string): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db
    .update(proposals)
    .set({ aiSummary })
    .where(eq(proposals.id, proposalId));
}
