import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import * as db from "./db";
import { invokeLLM } from "./_core/llm";
import { sendEmail, isMailgunConfigured } from "./mailgun";
import { cleanEmailContent } from "./emailUtils";
import { 
  loginWithEmailPassword, 
  changePassword, 
  changePasswordFirstAccess,
  hashPassword,
  generateTemporaryPassword,
  createLocalSessionToken
} from "./localAuth";

// ============================================
// MIDDLEWARE FOR ROLE-BASED ACCESS
// ============================================

const adminOrDiretorProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin' && ctx.user.role !== 'diretor') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Acesso negado' });
  }
  return next({ ctx });
});

const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Apenas administradores podem realizar esta ação' });
  }
  return next({ ctx });
});

// ============================================
// AUTH ROUTER - Autenticação Local
// ============================================

const authRouter = router({
  // Login com email e senha
  login: publicProcedure
    .input(z.object({
      email: z.string().email(),
      password: z.string().min(1),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        const { user, token } = await loginWithEmailPassword(input.email, input.password);
        
        // Define o cookie de sessão
        ctx.res.cookie(COOKIE_NAME, token, getSessionCookieOptions(ctx.req));
        
        return {
          success: true,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            mustChangePassword: user.mustChangePassword,
          },
        };
      } catch (error: any) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: error.message || 'Email ou senha inválidos',
        });
      }
    }),

  // Logout
  logout: publicProcedure.mutation(async ({ ctx }) => {
    ctx.res.clearCookie(COOKIE_NAME, getSessionCookieOptions(ctx.req));
    return { success: true };
  }),

  // Verificar usuário atual
  me: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      return null;
    }
    return {
      id: ctx.user.id,
      name: ctx.user.name,
      email: ctx.user.email,
      role: ctx.user.role,
      mustChangePassword: ctx.user.mustChangePassword,
    };
  }),

  // Trocar senha (usuário logado)
  changePassword: protectedProcedure
    .input(z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(6),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        await changePassword(ctx.user.id, input.currentPassword, input.newPassword);
        return { success: true };
      } catch (error: any) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: error.message || 'Erro ao trocar senha',
        });
      }
    }),

  // Trocar senha no primeiro acesso
  changePasswordFirstAccess: publicProcedure
    .input(z.object({
      email: z.string().email(),
      temporaryPassword: z.string().min(1),
      newPassword: z.string().min(6),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        // Busca o usuário pelo email
        const user = await db.getUserByEmail(input.email);
        if (!user) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Usuário não encontrado' });
        }

        await changePasswordFirstAccess(user.id, input.temporaryPassword, input.newPassword);
        
        // Faz login automático após trocar a senha
        const token = await createLocalSessionToken(user);
        ctx.res.cookie(COOKIE_NAME, token, getSessionCookieOptions(ctx.req));
        
        return { 
          success: true,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            mustChangePassword: false,
          },
        };
      } catch (error: any) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: error.message || 'Erro ao trocar senha',
        });
      }
    }),
});

// ============================================
// USER ROUTER
// ============================================

const userRouter = router({
  list: adminOrDiretorProcedure.query(async () => {
    return await db.getAllUsers();
  }),

  // Lista usuários ativos para seleção (comercial/agente responsável)
  listActive: protectedProcedure.query(async () => {
    return await db.getActiveUsers();
  }),

  // Criar novo usuário (apenas admin)
  create: adminProcedure
    .input(z.object({
      name: z.string().min(1),
      email: z.string().email(),
      password: z.string().min(6),
      role: z.enum(["admin", "diretor", "colaborador"]).default("colaborador"),
    }))
    .mutation(async ({ input }) => {
      // Verifica se email já existe
      const existingUser = await db.getUserByEmail(input.email);
      if (existingUser) {
        throw new TRPCError({ code: 'CONFLICT', message: 'Já existe um usuário com este email' });
      }

      const passwordHash = await hashPassword(input.password);

      const userId = await db.createUser({
        name: input.name,
        email: input.email,
        passwordHash,
        role: input.role,
        mustChangePassword: true,
      });

      return { 
        success: true, 
        userId,
      };
    }),

  updateRole: adminProcedure
    .input(z.object({
      userId: z.number(),
      role: z.enum(["admin", "diretor", "colaborador"])
    }))
    .mutation(async ({ input }) => {
      await db.updateUserRole(input.userId, input.role);
      return { success: true };
    }),

  updateStatus: adminProcedure
    .input(z.object({
      userId: z.number(),
      isActive: z.boolean()
    }))
    .mutation(async ({ input }) => {
      await db.updateUserStatus(input.userId, input.isActive);
      return { success: true };
    }),

  // Resetar senha de usuário (apenas admin)
  resetPassword: adminProcedure
    .input(z.object({
      userId: z.number(),
    }))
    .mutation(async ({ input }) => {
      const user = await db.getUserById(input.userId);
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Usuário não encontrado' });
      }

      const tempPassword = generateTemporaryPassword();
      const passwordHash = await hashPassword(tempPassword);
      await db.updateUserPassword(input.userId, passwordHash, true);

      return { 
        success: true, 
        temporaryPassword: tempPassword,
      };
    }),
});

// ============================================
// INFLUENCER ROUTER
// ============================================

const influencerRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    // Admin e Diretor veem todos, colaborador vê apenas os seus
    if (ctx.user.role === 'admin' || ctx.user.role === 'diretor') {
      return await db.getAllInfluencers();
    }
    return await db.getInfluencersByUserId(ctx.user.id);
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      const influencer = await db.getInfluencerById(input.id);
      if (!influencer) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Influenciador não encontrado' });
      }

      // Verificar permissão
      if (ctx.user.role !== 'admin' && ctx.user.role !== 'diretor') {
        const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
        if (!userInfluencerIds.includes(influencer.id)) {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Acesso negado' });
        }
      }

      const assignments = await db.getInfluencerAssignments(input.id);
      return { ...influencer, assignments };
    }),

  create: adminOrDiretorProcedure
    .input(z.object({
      name: z.string().min(1),
      email: z.string().email(),
      inboundEmail: z.string().email().optional(),
      instagramHandle: z.string().optional(),
      youtubeChannel: z.string().optional(),
      tiktokHandle: z.string().optional(),
      followersInstagram: z.number().nullable().optional(),
      followersYoutube: z.number().nullable().optional(),
      followersTiktok: z.number().nullable().optional(),
      category: z.string().optional(),
      margensFarol: z.string().optional(),
      margensFarolCustom: z.string().optional(),
      notes: z.string().optional(),
      comercialResponsavelId: z.number().nullable().optional(),
      agenteResponsavelId: z.number().nullable().optional(),
    }))
    .mutation(async ({ input }) => {
      // Verificar se já existe um influenciador com este email pessoal
      const existingInfluencer = await db.getInfluencerByEmail(input.email);
      if (existingInfluencer) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `Já existe um influenciador cadastrado com o email ${input.email}`
        });
      }
      
      // Verificar se já existe um influenciador com este email de propostas
      if (input.inboundEmail) {
        const existingInbound = await db.getInfluencerByInboundEmail(input.inboundEmail);
        if (existingInbound) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: `Já existe um influenciador cadastrado com o email de propostas ${input.inboundEmail}`
          });
        }
      }
      
      const id = await db.createInfluencer(input);
      
      return { id };
    }),

  update: adminOrDiretorProcedure
    .input(z.object({
      id: z.number(),
      name: z.string().min(1).optional(),
      email: z.string().email().optional(),
      inboundEmail: z.string().email().optional(),
      instagramHandle: z.string().optional(),
      youtubeChannel: z.string().optional(),
      tiktokHandle: z.string().optional(),
      followersInstagram: z.number().nullable().optional(),
      followersYoutube: z.number().nullable().optional(),
      followersTiktok: z.number().nullable().optional(),
      category: z.string().optional(),
      margensFarol: z.string().optional(),
      margensFarolCustom: z.string().optional(),
      notes: z.string().optional(),
      isActive: z.boolean().optional(),
      comercialResponsavelId: z.number().nullable().optional(),
      agenteResponsavelId: z.number().nullable().optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      
      // Verificar se já existe outro influenciador com este email de propostas
      if (data.inboundEmail) {
        const existingInbound = await db.getInfluencerByInboundEmail(data.inboundEmail, id);
        if (existingInbound) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: `Já existe um influenciador cadastrado com o email de propostas ${data.inboundEmail}`
          });
        }
      }
      
      await db.updateInfluencer(id, data);
      
      return { success: true };
    }),

  assign: adminOrDiretorProcedure
    .input(z.object({
      influencerId: z.number(),
      userId: z.number(),
      isPrimary: z.boolean().optional()
    }))
    .mutation(async ({ input }) => {
      await db.assignInfluencerToUser(input.influencerId, input.userId, input.isPrimary ?? true);
      return { success: true };
    }),

  unassign: adminOrDiretorProcedure
    .input(z.object({
      influencerId: z.number(),
      userId: z.number()
    }))
    .mutation(async ({ input }) => {
      await db.removeInfluencerAssignment(input.influencerId, input.userId);
      return { success: true };
    }),

  toggleStatus: adminOrDiretorProcedure
    .input(z.object({
      id: z.number(),
      isActive: z.boolean()
    }))
    .mutation(async ({ input }) => {
      await db.updateInfluencer(input.id, { isActive: input.isActive });
      return { success: true };
    }),

  delete: adminOrDiretorProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      // Verificar se o influenciador existe
      const influencer = await db.getInfluencerById(input.id);
      if (!influencer) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Influenciador não encontrado' });
      }
      
      // Verificar se há propostas vinculadas
      const proposals = await db.getProposalsByInfluencerId(input.id);
      if (proposals.length > 0) {
        throw new TRPCError({ 
          code: 'PRECONDITION_FAILED', 
          message: `Não é possível excluir este influenciador pois existem ${proposals.length} proposta(s) vinculada(s). Considere suspender o influenciador.`
        });
      }
      
      await db.deleteInfluencer(input.id);
      return { success: true };
    }),
});

// ============================================
// PROPOSAL ROUTER
// ============================================

const proposalRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    // Admin e Diretor veem todas, colaborador vê apenas dos seus influenciadores
    if (ctx.user.role === 'admin' || ctx.user.role === 'diretor') {
      const proposals = await db.getAllProposals();
      // Enriquecer com dados do influenciador
      const enrichedProposals = await Promise.all(
        proposals.map(async (p) => {
          const influencer = await db.getInfluencerById(p.influencerId);
          return { ...p, influencer };
        })
      );
      return enrichedProposals;
    }

    const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
    const proposals = await db.getProposalsByInfluencerIds(userInfluencerIds);
    const enrichedProposals = await Promise.all(
      proposals.map(async (p) => {
        const influencer = await db.getInfluencerById(p.influencerId);
        return { ...p, influencer };
      })
    );
    return enrichedProposals;
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      const proposal = await db.getProposalById(input.id);
      if (!proposal) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Proposta não encontrada' });
      }

      // Verificar permissão
      if (ctx.user.role !== 'admin' && ctx.user.role !== 'diretor') {
        const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
        if (!userInfluencerIds.includes(proposal.influencerId)) {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Acesso negado' });
        }
      }

      const influencer = await db.getInfluencerById(proposal.influencerId);
      const interactions = await db.getProposalInteractions(input.id);
      const emailHistory = await db.getEmailMessagesByProposal(input.id);
      const attachments = await db.getAttachmentsByProposal(input.id);
      
      return { 
        ...proposal, 
        influencer,
        interactions: interactions.map(i => ({
          ...i.interaction,
          user: i.user
        })),
        emailHistory: emailHistory.map(e => ({
          ...e.message,
          sentByUser: e.sentByUser,
          attachments: e.attachments || []
        })),
        attachments
      };
    }),

  updateStatus: protectedProcedure
    .input(z.object({
      id: z.number(),
      status: z.enum(["nova", "em_analise", "aguardando_resposta", "nova_resposta", "fechada", "recusada"])
    }))
    .mutation(async ({ input, ctx }) => {
      const proposal = await db.getProposalById(input.id);
      if (!proposal) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Proposta não encontrada' });
      }

      // Verificar permissão
      if (ctx.user.role !== 'admin' && ctx.user.role !== 'diretor') {
        const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
        if (!userInfluencerIds.includes(proposal.influencerId)) {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Acesso negado' });
        }
      }

      const oldStatus = proposal.status;
      const updateData: { status: typeof input.status; subStatus?: "em_negociacao" | null } = { status: input.status };
      
      // Aplicar sub-status "em_negociacao" automaticamente quando sair de "nova"
      if (oldStatus === 'nova' && input.status !== 'nova' && input.status !== 'recusada') {
        updateData.subStatus = 'em_negociacao';
      }
      
      await db.updateProposal(input.id, updateData);

      // Registrar interação
      await db.createProposalInteraction({
        proposalId: input.id,
        userId: ctx.user.id,
        type: 'status_change',
        description: `Status alterado de "${oldStatus}" para "${input.status}"`,
        metadata: { from: oldStatus, to: input.status }
      });

      return { success: true };
    }),

  updateSubStatus: protectedProcedure
    .input(z.object({
      id: z.number(),
      subStatus: z.enum(["em_negociacao"]).nullable()
    }))
    .mutation(async ({ input, ctx }) => {
      const proposal = await db.getProposalById(input.id);
      if (!proposal) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Proposta não encontrada' });
      }

      // Verificar permissão
      if (ctx.user.role !== 'admin' && ctx.user.role !== 'diretor') {
        const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
        if (!userInfluencerIds.includes(proposal.influencerId)) {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Acesso negado' });
        }
      }

      await db.updateProposal(input.id, { subStatus: input.subStatus });

      return { success: true };
    }),

  addNote: protectedProcedure
    .input(z.object({
      id: z.number(),
      note: z.string().min(1)
    }))
    .mutation(async ({ input, ctx }) => {
      const proposal = await db.getProposalById(input.id);
      if (!proposal) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Proposta não encontrada' });
      }

      await db.createProposalInteraction({
        proposalId: input.id,
        userId: ctx.user.id,
        type: 'note_added',
        description: input.note
      });

      return { success: true };
    }),

  updateBrandName: protectedProcedure
    .input(z.object({
      id: z.number(),
      brandName: z.string().min(1)
    }))
    .mutation(async ({ input, ctx }) => {
      const proposal = await db.getProposalById(input.id);
      if (!proposal) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Proposta não encontrada' });
      }

      // Verificar permissão
      if (ctx.user.role !== 'admin' && ctx.user.role !== 'diretor') {
        const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
        if (!userInfluencerIds.includes(proposal.influencerId)) {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Acesso negado' });
        }
      }

      await db.updateProposal(input.id, { brandName: input.brandName });

      await db.createProposalInteraction({
        proposalId: input.id,
        userId: ctx.user.id,
        type: 'note_added',
        description: `Marca atualizada para "${input.brandName}"`
      });

      return { success: true };
    }),

  stats: adminOrDiretorProcedure.query(async () => {
    return await db.getProposalStats();
  }),

  sendReply: protectedProcedure
    .input(z.object({
      proposalId: z.number(),
      subject: z.string().min(1),
      bodyText: z.string().min(1),
      bodyHtml: z.string().optional(),
      attachments: z.array(z.object({
        fileName: z.string(),
        fileUrl: z.string(),
        fileType: z.string(),
        fileSize: z.number()
      })).optional()
    }))
    .mutation(async ({ input, ctx }) => {
      const proposal = await db.getProposalById(input.proposalId);
      if (!proposal) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Proposta não encontrada' });
      }

      // Verificar permissão
      if (ctx.user.role !== 'admin' && ctx.user.role !== 'diretor') {
        const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
        if (!userInfluencerIds.includes(proposal.influencerId)) {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Acesso negado' });
        }
      }

      // Obter configuração de email do influenciador
      const emailConfig = await db.getEmailConfigurationByInfluencer(proposal.influencerId);
      if (!emailConfig) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Influenciador não possui email configurado' });
      }

      // Buscar último email da thread para threading
      const lastEmail = await db.getLastEmailMessageByProposal(input.proposalId);
      const inReplyTo = lastEmail?.messageId || undefined;
      const references = lastEmail?.references 
        ? `${lastEmail.references} ${lastEmail.messageId}` 
        : lastEmail?.messageId || undefined;

      // Gerar um Message-ID para este email
      const domain = process.env.MAILGUN_DOMAIN || 'farol.local';
      const newMessageId = `<${Date.now()}.${Math.random().toString(36).substring(2)}@${domain}>`;

      // Registrar a mensagem enviada no histórico
      const emailMessageId = await db.createEmailMessage({
        proposalId: input.proposalId,
        direction: 'outbound',
        fromEmail: emailConfig.inboundEmail,
        fromName: ctx.user.name || 'Equipe',
        toEmail: proposal.senderEmail,
        subject: input.subject,
        bodyText: input.bodyText,
        bodyHtml: input.bodyHtml || input.bodyText,
        messageId: newMessageId,
        inReplyTo: inReplyTo,
        references: references,
        sentByUserId: ctx.user.id,
        sentAt: new Date()
      });
      
      // Salvar anexos se houver
      if (input.attachments && input.attachments.length > 0) {
        await db.createEmailAttachments(
          input.attachments.map(att => ({
            proposalId: input.proposalId,
            emailMessageId: emailMessageId,
            fileName: att.fileName,
            fileType: att.fileType,
            fileSize: att.fileSize,
            fileUrl: att.fileUrl,
            fileKey: att.fileUrl.split('/').pop() || att.fileName,
            direction: 'outbound' as const
          }))
        );
      }

      // Registrar interação
      await db.createProposalInteraction({
        proposalId: input.proposalId,
        userId: ctx.user.id,
        type: 'email_sent',
        description: `Email enviado para ${proposal.senderEmail}: "${input.subject}"`
      });

      // Mudar status automaticamente para 'aguardando_resposta'
      if (proposal.status !== 'fechada' && proposal.status !== 'recusada') {
        await db.updateProposal(input.proposalId, { status: 'aguardando_resposta' });
        await db.createProposalInteraction({
          proposalId: input.proposalId,
          userId: ctx.user.id,
          type: 'status_change',
          description: 'Status alterado automaticamente para "Aguardando resposta"',
          metadata: { from: proposal.status, to: 'aguardando_resposta', automatic: true }
        });
      }

      // Enviar email via Mailgun se configurado
      let emailSent = false;
      let emailError = '';
      
      if (isMailgunConfigured()) {
        const influencer = await db.getInfluencerById(proposal.influencerId);
        const fromName = influencer?.name || 'Equipe';
        
        // Preparar anexos para envio
        let mailgunAttachments: { filename: string; data: Buffer; contentType?: string }[] = [];
        if (input.attachments && input.attachments.length > 0) {
          // Baixar arquivos do S3 para enviar via Mailgun
          for (const att of input.attachments) {
            try {
              const response = await fetch(att.fileUrl);
              if (response.ok) {
                const arrayBuffer = await response.arrayBuffer();
                mailgunAttachments.push({
                  filename: att.fileName,
                  data: Buffer.from(arrayBuffer),
                  contentType: att.fileType
                });
              }
            } catch (err) {
              console.error('[sendReply] Erro ao baixar anexo:', att.fileName, err);
            }
          }
        }
        
        const result = await sendEmail({
          from: `${fromName} <${emailConfig.inboundEmail}>`,
          to: proposal.senderEmail,
          subject: input.subject,
          text: input.bodyText,
          html: input.bodyHtml || `<p>${input.bodyText.replace(/\n/g, '<br>')}</p>`,
          inReplyTo: inReplyTo,
          references: references,
          attachments: mailgunAttachments.length > 0 ? mailgunAttachments : undefined,
        });
        
        emailSent = result.success;
        if (!result.success) {
          emailError = result.error || 'Erro desconhecido';
          console.error('[sendReply] Erro ao enviar email:', emailError);
        }
      } else {
        console.warn('[sendReply] Mailgun não configurado. Email não enviado.');
      }

      if (emailSent) {
        return { success: true, message: 'Email enviado com sucesso!' };
      } else if (isMailgunConfigured()) {
        return { success: false, message: `Erro ao enviar email: ${emailError}. A mensagem foi registrada no histórico.` };
      } else {
        return { success: true, message: 'Resposta registrada. Configure o Mailgun para envio real de emails.' };
      }
    }),

  // Contar emails que não são propostas (para badge no menu)
  countOtherEmails: protectedProcedure.query(async ({ ctx }) => {
    const otherEmails = await db.getOtherEmails();
    
    // Filtrar por permissão do usuário
    if (ctx.user.role === 'admin' || ctx.user.role === 'diretor') {
      return { count: otherEmails.length };
    }
    
    const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
    const filtered = otherEmails.filter(e => userInfluencerIds.includes(e.influencerId));
    return { count: filtered.length };
  }),

  // Listar emails que não são propostas (arquivados com classificação não comercial)
  listOtherEmails: protectedProcedure.query(async ({ ctx }) => {
    // Buscar propostas arquivadas que não são propostas comerciais ou parcerias
    const otherEmails = await db.getOtherEmails();
    
    // Filtrar por permissão do usuário
    if (ctx.user.role === 'admin' || ctx.user.role === 'diretor') {
      return otherEmails;
    }
    
    const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
    return otherEmails.filter(e => userInfluencerIds.includes(e.influencerId));
  }),

  // Converter email em proposta (mudar status e classificação)
  convertToProposal: protectedProcedure
    .input(z.object({ proposalId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const proposal = await db.getProposalById(input.proposalId);
      if (!proposal) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Email não encontrado' });
      }

      // Verificar permissão
      if (ctx.user.role !== 'admin' && ctx.user.role !== 'diretor') {
        const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
        if (!userInfluencerIds.includes(proposal.influencerId)) {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Acesso negado' });
        }
      }

      // Atualizar para proposta comercial e status nova
      await db.updateProposal(input.proposalId, {
        classification: 'proposta_comercial',
        status: 'nova',
        notProposalReason: null
      });

      // Registrar interação
      await db.createProposalInteraction({
        proposalId: input.proposalId,
        userId: ctx.user.id,
        type: 'classification_change',
        description: `Email reclassificado manualmente como proposta comercial por ${ctx.user.name}`,
        metadata: { from: proposal.classification, to: 'proposta_comercial', manual: true }
      });

      return { success: true };
    }),

  // Excluir email permanentemente (soft delete)
  deleteEmail: protectedProcedure
    .input(z.object({ proposalId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const proposal = await db.getProposalById(input.proposalId);
      if (!proposal) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Email não encontrado' });
      }

      // Verificar permissão
      if (ctx.user.role !== 'admin' && ctx.user.role !== 'diretor') {
        const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
        if (!userInfluencerIds.includes(proposal.influencerId)) {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Acesso negado' });
        }
      }

      // Soft delete - marcar como excluído
      await db.softDeleteProposal(input.proposalId);

      return { success: true };
    }),

  // Restaurar email excluído
  restoreEmail: protectedProcedure
    .input(z.object({ proposalId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const proposal = await db.getDeletedProposalById(input.proposalId);
      if (!proposal) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Email não encontrado na lixeira' });
      }

      // Verificar permissão
      if (ctx.user.role !== 'admin' && ctx.user.role !== 'diretor') {
        const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
        if (!userInfluencerIds.includes(proposal.influencerId)) {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Acesso negado' });
        }
      }

      // Restaurar - remover marcação de excluído
      await db.restoreProposal(input.proposalId);

      return { success: true };
    }),

  // Listar emails excluídos (lixeira)
  listDeleted: protectedProcedure.query(async ({ ctx }) => {
    // Verificar permissão
    if (ctx.user.role === 'admin' || ctx.user.role === 'diretor') {
      return await db.getDeletedEmails();
    } else {
      const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
      return await db.getDeletedEmails(userInfluencerIds);
    }
  }),

  // Limpar emails antigos (mais de 60 dias) - pode ser chamado por cron job
  cleanupOldEmails: protectedProcedure.mutation(async ({ ctx }) => {
    // Apenas admin pode executar limpeza
    if (ctx.user.role !== 'admin') {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'Apenas administradores podem executar limpeza' });
    }

    const deletedCount = await db.deleteOldArchivedEmails(60);
    return { success: true, deletedCount };
  }),

  // Contar novas propostas para notificações
  countNewProposals: protectedProcedure.query(async ({ ctx }) => {
    // Filtrar por permissão do usuário
    if (ctx.user.role === 'admin' || ctx.user.role === 'diretor') {
      return await db.countNewProposals();
    }
    
    const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
    return await db.countNewProposals(userInfluencerIds);
  }),

  // Obter IDs das novas propostas para detectar chegadas
  getNewProposalIds: protectedProcedure.query(async ({ ctx }) => {
    // Filtrar por permissão do usuário
    if (ctx.user.role === 'admin' || ctx.user.role === 'diretor') {
      return await db.getNewProposalIds();
    }
    
    const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
    return await db.getNewProposalIds(userInfluencerIds);
  }),

  // Agendar envio de email (com delay de 15 segundos)
  queueReply: protectedProcedure
    .input(z.object({
      proposalId: z.number(),
      subject: z.string().min(1),
      bodyText: z.string().min(1),
      bodyHtml: z.string().optional(),
      attachments: z.array(z.object({
        fileName: z.string(),
        fileUrl: z.string(),
        fileType: z.string(),
        fileSize: z.number()
      })).optional(),
      sendAsInfluencer: z.boolean().optional().default(true)
    }))
    .mutation(async ({ input, ctx }) => {
      const proposal = await db.getProposalById(input.proposalId);
      if (!proposal) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Proposta não encontrada' });
      }

      // Verificar permissão
      if (ctx.user.role !== 'admin' && ctx.user.role !== 'diretor') {
        const userInfluencerIds = await db.getUserAssignedInfluencerIds(ctx.user.id);
        if (!userInfluencerIds.includes(proposal.influencerId)) {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Acesso negado' });
        }
      }

      // Obter configuração de email do influenciador
      const emailConfig = await db.getEmailConfigurationByInfluencer(proposal.influencerId);
      if (!emailConfig) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Influenciador não possui email configurado' });
      }

      // Buscar último email da thread para threading
      const lastEmail = await db.getLastEmailMessageByProposal(input.proposalId);
      const inReplyTo = lastEmail?.messageId || undefined;
      const references = lastEmail?.references 
        ? `${lastEmail.references} ${lastEmail.messageId}` 
        : lastEmail?.messageId || undefined;

      // Obter nome do influenciador e do usuário
      const influencer = await db.getInfluencerById(proposal.influencerId);
      
      // Determinar remetente baseado na escolha do usuário
      let fromName: string;
      let fromEmail: string;
      
      if (input.sendAsInfluencer) {
        // Enviar como influenciador
        fromName = influencer?.name || 'Equipe';
        fromEmail = emailConfig.inboundEmail;
      } else {
        // Enviar como colaborador logado
        fromName = ctx.user.name || 'Equipe';
        fromEmail = emailConfig.inboundEmail; // Ainda usa o email do influenciador como remetente técnico
      }

      // Adicionar à fila com delay de 15 segundos
      const queueId = await db.queueEmail({
        proposalId: input.proposalId,
        toEmail: proposal.senderEmail,
        fromEmail: fromEmail,
        fromName: fromName,
        subject: input.subject,
        bodyText: input.bodyText,
        bodyHtml: input.bodyHtml,
        inReplyTo: inReplyTo,
        references: references,
        attachments: input.attachments,
        queuedByUserId: ctx.user.id,
        delaySeconds: 15
      });

      return { 
        success: true, 
        queueId, 
        message: 'Email agendado para envio em 15 segundos',
        scheduledFor: new Date(Date.now() + 15 * 1000)
      };
    }),

  // Cancelar email agendado
  cancelQueuedEmail: protectedProcedure
    .input(z.object({ queueId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const cancelled = await db.cancelQueuedEmail(input.queueId, ctx.user.id);
      
      if (!cancelled) {
        throw new TRPCError({ 
          code: 'BAD_REQUEST', 
          message: 'Não foi possível cancelar o email. Ele pode já ter sido enviado ou cancelado.' 
        });
      }

      return { success: true, message: 'Email cancelado com sucesso!' };
    }),

  // Verificar status do email na fila
  getQueueStatus: protectedProcedure
    .input(z.object({ queueId: z.number() }))
    .query(async ({ input }) => {
      const status = await db.getEmailQueueStatus(input.queueId);
      
      if (!status) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Email não encontrado na fila' });
      }

      return status;
    }),

  // ============================================
  // EMAIL NOTES - Notas por email individual
  // ============================================

  // Obter notas de um email específico
  getEmailNotes: protectedProcedure
    .input(z.object({ emailMessageId: z.number() }))
    .query(async ({ input }) => {
      return await db.getEmailNotes(input.emailMessageId);
    }),

  // Obter todas as notas de uma proposta
  getProposalNotes: protectedProcedure
    .input(z.object({ proposalId: z.number() }))
    .query(async ({ input }) => {
      return await db.getProposalEmailNotes(input.proposalId);
    }),

  // Adicionar nota a um email
  addEmailNote: protectedProcedure
    .input(z.object({
      emailMessageId: z.number(),
      proposalId: z.number(),
      content: z.string().min(1),
      mentions: z.array(z.number()).optional()
    }))
    .mutation(async ({ input, ctx }) => {
      const noteId = await db.createEmailNote({
        emailMessageId: input.emailMessageId,
        proposalId: input.proposalId,
        userId: ctx.user.id,
        content: input.content,
        mentions: input.mentions || []
      });

      // Registrar interação
      await db.createProposalInteraction({
        proposalId: input.proposalId,
        userId: ctx.user.id,
        type: 'note_added',
        description: `Nota adicionada ao email por ${ctx.user.name}`,
        metadata: { emailMessageId: input.emailMessageId, noteId }
      });

      return { success: true, noteId };
    }),

  // Atualizar nota
  updateEmailNote: protectedProcedure
    .input(z.object({
      noteId: z.number(),
      content: z.string().min(1),
      mentions: z.array(z.number()).optional()
    }))
    .mutation(async ({ input }) => {
      await db.updateEmailNote(input.noteId, input.content, input.mentions || []);
      return { success: true };
    }),

  // Deletar nota
  deleteEmailNote: protectedProcedure
    .input(z.object({ noteId: z.number() }))
    .mutation(async ({ input }) => {
      await db.deleteEmailNote(input.noteId);
      return { success: true };
    }),

  // Atualizar resumo de IA (regenerar)
  regenerateAiSummary: protectedProcedure
    .input(z.object({ proposalId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const proposal = await db.getProposalById(input.proposalId);
      if (!proposal) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Proposta não encontrada' });
      }

      // Buscar histórico de emails
      const emailHistory = await db.getEmailMessagesByProposal(input.proposalId);
      const influencer = await db.getInfluencerById(proposal.influencerId);

      // Construir contexto para a IA
      const emailContext = emailHistory.map((email: any) => {
        const direction = email.direction === 'inbound' ? 'Recebido' : 'Enviado';
        const sender = email.direction === 'inbound' 
          ? (email.fromName || email.fromEmail)
          : (email.sentByUser?.name || 'Equipe');
        return `[${direction}] ${sender}: ${email.bodyText || '(sem conteúdo)'}`;
      }).join('\n\n');

      const prompt = `Você é um assistente que resume negociações de propostas comerciais para influenciadores.

Influenciador: ${influencer?.name || 'Desconhecido'}
Marca: ${proposal.brandName || 'Não identificada'}
Valor proposto: ${proposal.proposedValue || 'Não mencionado'}

Histórico de emails (do mais antigo ao mais recente):
${emailContext}

Crie um resumo executivo de 2-3 frases que capture:
1. O que está sendo proposto
2. O status atual da negociação
3. Quem respondeu e o que foi dito

Seja conciso e objetivo. Use linguagem profissional.`;

      try {
        const response = await invokeLLM({
          messages: [
            { role: 'system', content: 'Você é um assistente que resume negociações comerciais de forma concisa e profissional.' },
            { role: 'user', content: prompt }
          ]
        });

        const responseContent = response.choices[0]?.message?.content;
        const newSummary = (typeof responseContent === 'string' ? responseContent : proposal.aiSummary) || '';
        
        await db.updateProposalAiSummary(input.proposalId, newSummary);

        return { success: true, summary: newSummary };
      } catch (error) {
        console.error('[regenerateAiSummary] Erro:', error);
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao regenerar resumo' });
      }
    }),
});

// ============================================
// TEMPLATE ROUTER
// ============================================

const templateRouter = router({
  list: protectedProcedure.query(async () => {
    return await db.getAllResponseTemplates();
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const template = await db.getResponseTemplateById(input.id);
      if (!template) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Template não encontrado' });
      }
      return template;
    }),

  create: adminOrDiretorProcedure
    .input(z.object({
      name: z.string().min(1),
      subject: z.string().min(1),
      bodyHtml: z.string().min(1),
      bodyText: z.string().optional(),
      variables: z.array(z.string()).optional(),
      category: z.string().optional()
    }))
    .mutation(async ({ input, ctx }) => {
      const id = await db.createResponseTemplate({
        ...input,
        createdById: ctx.user.id
      });
      return { id };
    }),

  update: adminOrDiretorProcedure
    .input(z.object({
      id: z.number(),
      name: z.string().min(1).optional(),
      subject: z.string().min(1).optional(),
      bodyHtml: z.string().min(1).optional(),
      bodyText: z.string().optional(),
      variables: z.array(z.string()).optional(),
      category: z.string().optional()
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.updateResponseTemplate(id, data);
      return { success: true };
    }),

  delete: adminOrDiretorProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.deleteResponseTemplate(input.id);
      return { success: true };
    }),

  // Renderizar template com variáveis
  render: protectedProcedure
    .input(z.object({
      templateId: z.number(),
      variables: z.record(z.string(), z.string())
    }))
    .query(async ({ input }) => {
      const template = await db.getResponseTemplateById(input.templateId);
      if (!template) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Template não encontrado' });
      }

      let subject = template.subject;
      let bodyHtml = template.bodyHtml;
      let bodyText = template.bodyText || '';

      // Substituir variáveis
      for (const [key, value] of Object.entries(input.variables)) {
        const regex = new RegExp(`{{${key}}}`, 'g');
        const strValue = String(value);
        subject = subject.replace(regex, strValue);
        bodyHtml = bodyHtml.replace(regex, strValue);
        bodyText = bodyText.replace(regex, strValue);
      }

      return { subject, bodyHtml, bodyText };
    }),
});

// ============================================
// EMAIL CONFIG ROUTER
// ============================================

const emailConfigRouter = router({
  list: adminOrDiretorProcedure.query(async () => {
    return await db.getAllEmailConfigurations();
  }),

  getByInfluencer: adminOrDiretorProcedure
    .input(z.object({ influencerId: z.number() }))
    .query(async ({ input }) => {
      return await db.getEmailConfigurationByInfluencer(input.influencerId);
    }),

  upsert: adminOrDiretorProcedure
    .input(z.object({
      influencerId: z.number(),
      inboundEmail: z.string().email(),
      isActive: z.boolean().optional()
    }))
    .mutation(async ({ input }) => {
      const existing = await db.getEmailConfigurationByInfluencer(input.influencerId);
      if (existing) {
        await db.updateEmailConfiguration(input.influencerId, {
          inboundEmail: input.inboundEmail,
          isActive: input.isActive ?? true
        });
      } else {
        await db.createEmailConfiguration({
          influencerId: input.influencerId,
          inboundEmail: input.inboundEmail,
          isActive: input.isActive ?? true
        });
      }
      return { success: true };
    }),
});

// ============================================
// AI CLASSIFICATION HELPER
// ============================================

async function classifyEmailWithAI(subject: string, body: string): Promise<{
  classification: "proposta_comercial" | "spam" | "fa" | "parceria" | "teste" | "outros";
  summary: string;
  confidence: number;
  brandName?: string;
  proposedValue?: string;
  campaignType?: string;
  notProposalReason?: string;
}> {
  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: `Você é um assistente especializado em classificar emails recebidos por influenciadores digitais.
Analise o email e retorne um JSON com:
- classification: "proposta_comercial" (propostas de marcas/empresas com intenção comercial clara), "spam" (propaganda indesejada, golpes, phishing), "fa" (mensagens de fãs, admiradores, pedidos de atenção), "parceria" (propostas de parceria entre influenciadores), "teste" (emails de teste do sistema), "outros" (emails que não se encaixam em nenhuma categoria)
- summary: OBRIGATÓRIO - resumo descritivo em 1-2 frases do conteúdo do email. SEMPRE gere um resumo, mesmo para spam, fãs ou outros. Exemplos:
  - Para fãs: "Fã acalorado expressando admiração e pedindo atenção do influenciador"
  - Para spam: "Email promocional oferecendo serviços de marketing digital"
  - Para teste: "Email de teste do sistema para verificar funcionamento"
  - Para outros: "Solicitação de informações sobre agenda de eventos"
- confidence: confiança da classificação de 0 a 100
- brandName: nome da marca/empresa (se identificável, apenas para propostas comerciais)
- proposedValue: valor proposto (se mencionado)
- campaignType: tipo de campanha (se identificável)
- notProposalReason: se NÃO for proposta_comercial, explique em 1 frase por que não é uma proposta comercial (ex: "É uma mensagem de fã pedindo atenção", "Parece ser spam promocional", "Email de teste do sistema")

DICA: Emails de fãs geralmente têm linguagem emocional, elogios excessivos, pedidos de atenção ou interação pessoal. Propostas comerciais têm linguagem profissional, mencionam marcas, valores, campanhas ou parcerias de negócio.

IMPORTANTE: O campo "summary" é obrigatório e deve SEMPRE conter uma descrição útil do email, independente da classificação.

Retorne APENAS o JSON, sem markdown ou texto adicional.`
        },
        {
          role: "user",
          content: `Assunto: ${subject}\n\nConteúdo:\n${body}`
        }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "email_classification",
          strict: true,
          schema: {
            type: "object",
            properties: {
              classification: { 
                type: "string", 
                enum: ["proposta_comercial", "spam", "fa", "parceria", "teste", "outros"]
              },
              summary: { type: "string" },
              confidence: { type: "integer" },
              brandName: { type: "string" },
              proposedValue: { type: "string" },
              campaignType: { type: "string" },
              notProposalReason: { type: "string" }
            },
            required: ["classification", "summary", "confidence"],
            additionalProperties: false
          }
        }
      }
    });

    const messageContent = response.choices[0]?.message?.content;
    if (!messageContent) {
      throw new Error("Empty response from AI");
    }

    // Handle both string and array content types
    let content: string;
    if (typeof messageContent === 'string') {
      content = messageContent;
    } else if (Array.isArray(messageContent)) {
      const textPart = messageContent.find(p => p.type === 'text');
      content = textPart && 'text' in textPart ? textPart.text : '';
    } else {
      throw new Error("Unexpected content type from AI");
    }

    return JSON.parse(content);
  } catch (error) {
    console.error("[AI Classification] Error:", error);
    return {
      classification: "outros",
      summary: "Não foi possível classificar automaticamente",
      confidence: 0
    };
  }
}

// ============================================
// WEBHOOK ROUTER (for SendGrid Inbound Parse)
// ============================================

const webhookRouter = router({
  // Este endpoint será chamado pelo Mailgun
  inboundEmail: publicProcedure
    .input(z.object({
      to: z.string(),
      from: z.string(),
      subject: z.string().optional(),
      text: z.string().optional(),
      html: z.string().optional(),
      sender_ip: z.string().optional(),
      attachments: z.number().optional(),
      envelope: z.string().optional(),
      'Message-Id': z.string().optional(), // Header do email original
      'In-Reply-To': z.string().optional(),
      'References': z.string().optional(),
      attachmentData: z.string().optional() // JSON stringified array of attachment info
    }))
    .mutation(async ({ input }) => {
      console.log("[Webhook] Received inbound email:", input.to);

      // Extrair email de destino
      const toEmail = input.to.split('<')[1]?.replace('>', '') || input.to;
      
      // Encontrar influenciador pelo email de entrada (busca direta na tabela influencers)
      const influencer = await db.getInfluencerByInboundEmail(toEmail);
      if (!influencer) {
        console.log("[Webhook] No influencer found for email:", toEmail);
        return { success: false, error: "Influencer not found" };
      }

      // Extrair nome e email do remetente
      const fromMatch = input.from.match(/^(.+?)\s*<(.+?)>$/);
      const senderName = fromMatch ? fromMatch[1].trim() : undefined;
      const senderEmail = fromMatch ? fromMatch[2] : input.from;

      // Verificar se é uma resposta a uma proposta existente
      // Estratégia de busca em múltiplos níveis:
      // 1. Primeiro, verificar por threading (In-Reply-To ou References)
      // 2. Se não encontrar, buscar por subject (Re: ...) e mesmo remetente
      let existingProposal = null;
      
      console.log("[Webhook] Checking threading headers:", { 
        inReplyTo: input['In-Reply-To'], 
        references: input['References'],
        subject: input.subject 
      });
      
      // Estratégia 1: Buscar por In-Reply-To
      if (input['In-Reply-To']) {
        existingProposal = await db.getProposalByMessageId(input['In-Reply-To']);
        if (existingProposal) {
          console.log("[Webhook] Found proposal by In-Reply-To:", existingProposal.id);
        }
      }
      
      // Estratégia 2: Buscar em todos os References
      if (!existingProposal && input['References']) {
        const referenceIds = input['References'].split(/\s+/).filter((id: string) => id.trim());
        console.log("[Webhook] Checking References:", referenceIds);
        
        for (const refId of referenceIds) {
          existingProposal = await db.getProposalByMessageId(refId);
          if (existingProposal) {
            console.log("[Webhook] Found proposal by References:", existingProposal.id, "(ref:", refId, ")");
            break;
          }
        }
      }
      
      // Estratégia 3: Buscar por subject "Re:" e mesmo remetente
      if (!existingProposal && input.subject) {
        const subjectMatch = input.subject.match(/^(?:Re:|RE:|Res:|RES:|Fwd:|FWD:|Enc:|ENC:)\s*(.+)$/i);
        if (subjectMatch) {
          const originalSubject = subjectMatch[1].trim();
          console.log("[Webhook] Checking by subject pattern:", originalSubject, "from:", senderEmail);
          
          // Buscar proposta com mesmo assunto original e mesmo remetente
          existingProposal = await db.getProposalBySubjectAndSender(originalSubject, senderEmail, influencer.id);
          if (existingProposal) {
            console.log("[Webhook] Found proposal by subject/sender match:", existingProposal.id);
          }
        }
      }
      
      if (existingProposal) {
        // É uma resposta a uma proposta existente
        console.log("[Webhook] Found existing proposal, treating as reply:", existingProposal.id);
        
        // Limpar assinatura do email
        const cleanedContent = cleanEmailContent(input.text || '', input.html);
        
        // Registrar a mensagem recebida
        const replyEmailMessageId = await db.createEmailMessage({
          proposalId: existingProposal.id,
          direction: 'inbound',
          fromEmail: senderEmail,
          fromName: senderName,
          toEmail: toEmail,
          subject: input.subject,
          bodyText: cleanedContent.bodyText,
          bodyHtml: cleanedContent.bodyHtml,
          messageId: input['Message-Id'],
          inReplyTo: input['In-Reply-To'],
          references: input['References'],
          sentAt: new Date()
        });
        
        // Salvar anexos da resposta se houver
        if (input.attachmentData) {
          try {
            const attachments = JSON.parse(input.attachmentData) as Array<{
              fileName: string;
              fileType: string;
              fileSize: number;
              fileUrl: string;
              fileKey: string;
            }>;
            
            if (attachments.length > 0) {
              await db.createEmailAttachments(
                attachments.map(att => ({
                  proposalId: existingProposal.id,
                  emailMessageId: replyEmailMessageId,
                  fileName: att.fileName,
                  fileType: att.fileType,
                  fileSize: att.fileSize,
                  fileUrl: att.fileUrl,
                  fileKey: att.fileKey,
                  direction: 'inbound' as const
                }))
              );
              console.log(`[Webhook] Saved ${attachments.length} attachments for reply to proposal ${existingProposal.id}`);
            }
          } catch (e) {
            console.error('[Webhook] Error parsing/saving reply attachments:', e);
          }
        }
        
        // Mudar status para 'nova_resposta' se estava aguardando
        if (existingProposal.status === 'aguardando_resposta' || existingProposal.status === 'em_analise') {
          await db.updateProposal(existingProposal.id, { status: 'nova_resposta' });
          await db.createProposalInteraction({
            proposalId: existingProposal.id,
            type: 'status_change',
            description: 'Nova resposta recebida - status alterado automaticamente',
            metadata: { from: existingProposal.status, to: 'nova_resposta', automatic: true }
          });
        }
        
        // Registrar interação
        await db.createProposalInteraction({
          proposalId: existingProposal.id,
          type: 'email_received',
          description: `Nova resposta recebida de ${senderEmail}: "${input.subject || '(Sem assunto)'}"`
        });
        
        return { success: true, proposalId: existingProposal.id, isReply: true };
      }

      // É um novo email - criar nova proposta
      // Classificar com IA
      const aiResult = await classifyEmailWithAI(
        input.subject || "(Sem assunto)",
        input.text || input.html || ""
      );

      // Determinar status inicial baseado na classificação
      // Emails que não são propostas comerciais ou parcerias vão para "recusada" (serão exibidos em "Outros Emails")
      let initialStatus: "nova" | "recusada" = "nova";
      if (aiResult.classification === "spam" || aiResult.classification === "fa" || aiResult.classification === "teste" || aiResult.classification === "outros") {
        initialStatus = "recusada";
      }

      // Encontrar colaborador responsável
      const assignments = await db.getInfluencerAssignments(influencer.id);
      const primaryAssignment = assignments.find(a => a.assignment.isPrimary);
      const assignedToId = primaryAssignment?.user.id;

      // Criar proposta
      const proposalId = await db.createProposal({
        influencerId: influencer.id,
        senderEmail,
        senderName,
        subject: input.subject,
        bodyText: input.text,
        bodyHtml: input.html,
        classification: aiResult.classification,
        aiSummary: aiResult.summary,
        aiConfidence: aiResult.confidence,
        notProposalReason: aiResult.notProposalReason,
        brandName: aiResult.brandName,
        proposedValue: aiResult.proposedValue,
        campaignType: aiResult.campaignType,
        status: initialStatus,
        assignedToId,
        receivedAt: new Date()
      });
      
      // Limpar assinatura do email inicial
      const cleanedInitialContent = cleanEmailContent(input.text || '', input.html);
      
      // Registrar a mensagem inicial
      const emailMessageId = await db.createEmailMessage({
        proposalId,
        direction: 'inbound',
        fromEmail: senderEmail,
        fromName: senderName,
        toEmail: toEmail,
        subject: input.subject,
        bodyText: cleanedInitialContent.bodyText,
        bodyHtml: cleanedInitialContent.bodyHtml,
        messageId: input['Message-Id'],
        sentAt: new Date()
      });

      // Salvar anexos se houver
      if (input.attachmentData) {
        try {
          const attachments = JSON.parse(input.attachmentData) as Array<{
            fileName: string;
            fileType: string;
            fileSize: number;
            fileUrl: string;
            fileKey: string;
          }>;
          
          if (attachments.length > 0) {
            await db.createEmailAttachments(
              attachments.map(att => ({
                proposalId,
                emailMessageId,
                fileName: att.fileName,
                fileType: att.fileType,
                fileSize: att.fileSize,
                fileUrl: att.fileUrl,
                fileKey: att.fileKey,
                direction: 'inbound' as const
              }))
            );
            console.log(`[Webhook] Saved ${attachments.length} attachments for proposal ${proposalId}`);
          }
        } catch (e) {
          console.error('[Webhook] Error parsing/saving attachments:', e);
        }
      }

      // Registrar interação inicial
      await db.createProposalInteraction({
        proposalId,
        type: 'email_received',
        description: `Email recebido de ${senderEmail}. Classificação automática: ${aiResult.classification} (${aiResult.confidence}% confiança)`,
        metadata: { aiResult }
      });

      console.log("[Webhook] Created proposal:", proposalId);
      return { success: true, proposalId, isReply: false };
    }),
});

// ============================================
// MAIN ROUTER
// ============================================

export const appRouter = router({
  system: systemRouter,
  auth: authRouter,
  user: userRouter,
  influencer: influencerRouter,
  proposal: proposalRouter,
  template: templateRouter,
  emailConfig: emailConfigRouter,
  webhook: webhookRouter,
});

export type AppRouter = typeof appRouter;
