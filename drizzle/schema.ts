import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, json } from "drizzle-orm/mysql-core";

// ============================================
// USERS TABLE - Extended with roles and local auth
// ============================================
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).unique(), // Mantido para compatibilidade, mas opcional agora
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  passwordHash: varchar("passwordHash", { length: 255 }), // Hash da senha (bcrypt)
  mustChangePassword: boolean("mustChangePassword").default(true).notNull(), // Deve trocar senha no primeiro acesso
  loginMethod: varchar("loginMethod", { length: 64 }).default("local"), // local ou oauth
  role: mysqlEnum("role", ["admin", "diretor", "colaborador"]).default("colaborador").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ============================================
// INFLUENCERS TABLE
// ============================================
export const influencers = mysqlTable("influencers", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 320 }).notNull().unique(), // Email público do influenciador
  inboundEmail: varchar("inboundEmail", { length: 320 }).unique(), // Email para recebimento de propostas (@i.grupofarol.com)
  instagramHandle: varchar("instagramHandle", { length: 100 }),
  youtubeChannel: varchar("youtubeChannel", { length: 255 }),
  tiktokHandle: varchar("tiktokHandle", { length: 100 }),
  followersInstagram: int("followersInstagram").default(0),
  followersYoutube: int("followersYoutube").default(0),
  followersTiktok: int("followersTiktok").default(0),
  category: varchar("category", { length: 100 }), // Ex: Lifestyle, Tech, Beauty
  margensFarol: varchar("margensFarol", { length: 100 }), // Margens Farol (80/20 Flat, 70/30 Flat, etc)
  margensFarolCustom: varchar("margensFarolCustom", { length: 255 }), // Campo customizado quando "Outra" for selecionada
  notes: text("notes"),
  // Responsáveis pelo influenciador (opcionais)
  comercialResponsavelId: int("comercialResponsavelId"), // ID do usuário comercial responsável
  agenteResponsavelId: int("agenteResponsavelId"), // ID do usuário agente responsável
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Influencer = typeof influencers.$inferSelect;
export type InsertInfluencer = typeof influencers.$inferInsert;

// ============================================
// INFLUENCER ASSIGNMENTS - Links influencers to responsible users
// ============================================
export const influencerAssignments = mysqlTable("influencer_assignments", {
  id: int("id").autoincrement().primaryKey(),
  influencerId: int("influencerId").notNull(),
  userId: int("userId").notNull(), // Colaborador responsável
  isPrimary: boolean("isPrimary").default(true).notNull(), // Se é o responsável principal
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type InfluencerAssignment = typeof influencerAssignments.$inferSelect;
export type InsertInfluencerAssignment = typeof influencerAssignments.$inferInsert;

// ============================================
// PROPOSALS TABLE - Main proposals/emails received
// ============================================
export const proposals = mysqlTable("proposals", {
  id: int("id").autoincrement().primaryKey(),
  influencerId: int("influencerId").notNull(),
  
  // Número sequencial da proposta (ex: #001, #042)
  proposalNumber: int("proposalNumber").unique(),
  
  // Email data
  senderEmail: varchar("senderEmail", { length: 320 }).notNull(),
  senderName: varchar("senderName", { length: 255 }),
  subject: varchar("subject", { length: 500 }),
  bodyText: text("bodyText"),
  bodyHtml: text("bodyHtml"),
  attachments: json("attachments").$type<string[]>(), // URLs dos anexos
  
  // Classification
  classification: mysqlEnum("classification", [
    "proposta_comercial",
    "spam",
    "fa",
    "parceria",
    "teste",
    "outros"
  ]).default("proposta_comercial"),
  aiSummary: text("aiSummary"), // Resumo gerado pela IA
  aiConfidence: int("aiConfidence"), // Confiança da classificação (0-100)
  notProposalReason: text("notProposalReason"), // Motivo de não ser proposta (para emails de fãs, spam, etc.)
  
  // Extracted data by AI
  brandName: varchar("brandName", { length: 255 }),
  proposedValue: varchar("proposedValue", { length: 100 }),
  campaignType: varchar("campaignType", { length: 100 }),
  
  // Status Kanban (colunas principais)
  status: mysqlEnum("status", [
    "nova",
    "em_analise",
    "aguardando_resposta",
    "nova_resposta",
    "fechada",
    "recusada"
  ]).default("nova").notNull(),
  
  // Sub-status (badge adicional no card)
  subStatus: mysqlEnum("subStatus", [
    "em_negociacao"
  ]),
  
  // Assignment
  assignedToId: int("assignedToId"), // Colaborador atribuído
  
  // Metadata
  receivedAt: timestamp("receivedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  deletedAt: timestamp("deletedAt"), // Soft delete para emails excluídos
});

export type Proposal = typeof proposals.$inferSelect;
export type InsertProposal = typeof proposals.$inferInsert;

// ============================================
// PROPOSAL INTERACTIONS - History of all interactions
// ============================================
export const proposalInteractions = mysqlTable("proposal_interactions", {
  id: int("id").autoincrement().primaryKey(),
  proposalId: int("proposalId").notNull(),
  userId: int("userId"), // Quem fez a ação (null se automático)
  
  type: mysqlEnum("type", [
    "status_change",
    "email_sent",
    "email_received",
    "note_added",
    "assignment_change",
    "classification_change"
  ]).notNull(),
  
  description: text("description"),
  metadata: json("metadata").$type<Record<string, unknown>>(), // Dados adicionais (ex: de/para status)
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ProposalInteraction = typeof proposalInteractions.$inferSelect;
export type InsertProposalInteraction = typeof proposalInteractions.$inferInsert;

// ============================================
// RESPONSE TEMPLATES
// ============================================
export const responseTemplates = mysqlTable("response_templates", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  subject: varchar("subject", { length: 500 }).notNull(),
  bodyHtml: text("bodyHtml").notNull(),
  bodyText: text("bodyText"),
  
  // Variables available: {{nome_marca}}, {{nome_influenciador}}, {{valor}}, etc.
  variables: json("variables").$type<string[]>(), // Lista de variáveis disponíveis
  
  category: varchar("category", { length: 100 }), // Ex: Agradecimento, Recusa, Negociação
  isActive: boolean("isActive").default(true).notNull(),
  
  createdById: int("createdById"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ResponseTemplate = typeof responseTemplates.$inferSelect;
export type InsertResponseTemplate = typeof responseTemplates.$inferInsert;

// ============================================
// EMAIL CONFIGURATIONS - Per influencer email settings
// ============================================
export const emailConfigurations = mysqlTable("email_configurations", {
  id: int("id").autoincrement().primaryKey(),
  influencerId: int("influencerId").notNull().unique(),
  
  // Email address that receives proposals for this influencer
  inboundEmail: varchar("inboundEmail", { length: 320 }).notNull(),
  
  // SendGrid configuration
  isActive: boolean("isActive").default(true).notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type EmailConfiguration = typeof emailConfigurations.$inferSelect;
export type InsertEmailConfiguration = typeof emailConfigurations.$inferInsert;

// ============================================
// EMAIL MESSAGES - History of all email communications
// ============================================
export const emailMessages = mysqlTable("email_messages", {
  id: int("id").autoincrement().primaryKey(),
  proposalId: int("proposalId").notNull(),
  
  // Direction: inbound (received) or outbound (sent)
  direction: mysqlEnum("direction", ["inbound", "outbound"]).notNull(),
  
  // Email data
  fromEmail: varchar("fromEmail", { length: 320 }).notNull(),
  fromName: varchar("fromName", { length: 255 }),
  toEmail: varchar("toEmail", { length: 320 }).notNull(),
  subject: varchar("subject", { length: 500 }),
  bodyText: text("bodyText"),
  bodyHtml: text("bodyHtml"),
  
  // Email threading
  messageId: varchar("messageId", { length: 255 }), // Message-ID header for threading
  inReplyTo: varchar("inReplyTo", { length: 255 }), // In-Reply-To header
  references: text("references"), // References header (can be long)
  
  // Who sent (for outbound)
  sentByUserId: int("sentByUserId"),
  
  // Timestamps
  sentAt: timestamp("sentAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type EmailMessage = typeof emailMessages.$inferSelect;
export type InsertEmailMessage = typeof emailMessages.$inferInsert;

// ============================================
// EMAIL ATTACHMENTS - Attachments for emails
// ============================================
export const emailAttachments = mysqlTable("email_attachments", {
  id: int("id").autoincrement().primaryKey(),
  proposalId: int("proposalId").notNull(),
  emailMessageId: int("emailMessageId"), // Null for original proposal email
  
  // File data
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileType: varchar("fileType", { length: 100 }), // MIME type
  fileSize: int("fileSize"), // Size in bytes
  fileUrl: varchar("fileUrl", { length: 1000 }).notNull(), // S3 URL
  fileKey: varchar("fileKey", { length: 500 }).notNull(), // S3 key for reference
  
  // Direction: inbound (received) or outbound (sent)
  direction: mysqlEnum("direction", ["inbound", "outbound"]).notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type EmailAttachment = typeof emailAttachments.$inferSelect;
export type InsertEmailAttachment = typeof emailAttachments.$inferInsert;

// ============================================
// EMAIL QUEUE - Delayed email sending with cancel option
// ============================================
export const emailQueue = mysqlTable("email_queue", {
  id: int("id").autoincrement().primaryKey(),
  proposalId: int("proposalId").notNull(),
  
  // Email content
  toEmail: varchar("toEmail", { length: 320 }).notNull(),
  fromEmail: varchar("fromEmail", { length: 320 }).notNull(),
  fromName: varchar("fromName", { length: 255 }),
  subject: varchar("subject", { length: 500 }).notNull(),
  bodyText: text("bodyText").notNull(),
  bodyHtml: text("bodyHtml"),
  
  // Threading headers
  inReplyTo: varchar("inReplyTo", { length: 255 }),
  references: text("references"),
  
  // Attachments (JSON array of {fileName, fileUrl, fileType, fileSize})
  attachments: text("attachments"),
  
  // Queue status
  status: mysqlEnum("status", ["pending", "processing", "sent", "cancelled"]).default("pending").notNull(),
  
  // Scheduling
  scheduledFor: timestamp("scheduledFor").notNull(), // When to send
  sentAt: timestamp("sentAt"), // When actually sent
  cancelledAt: timestamp("cancelledAt"), // When cancelled
  
  // Who queued it
  queuedByUserId: int("queuedByUserId").notNull(),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type EmailQueueItem = typeof emailQueue.$inferSelect;
export type InsertEmailQueueItem = typeof emailQueue.$inferInsert;


// ============================================
// EMAIL NOTES - Notes attached to specific emails
// ============================================
export const emailNotes = mysqlTable("email_notes", {
  id: int("id").autoincrement().primaryKey(),
  emailMessageId: int("emailMessageId").notNull(), // Linked to specific email
  proposalId: int("proposalId").notNull(), // For easier querying
  userId: int("userId").notNull(), // Who created the note
  
  content: text("content").notNull(), // Note content with @mentions
  mentions: json("mentions").$type<number[]>(), // Array of mentioned user IDs
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type EmailNote = typeof emailNotes.$inferSelect;
export type InsertEmailNote = typeof emailNotes.$inferInsert;
