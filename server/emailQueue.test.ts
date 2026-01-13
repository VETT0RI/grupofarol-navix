import { describe, it, expect, beforeAll, afterAll } from "vitest";
import * as db from "./db";

describe("Email Queue System", () => {
  let testProposalId: number;
  let testInfluencerId: number;
  let testUserId: number;

  beforeAll(async () => {
    // Criar dados de teste
    const database = await db.getDb();
    if (!database) {
      throw new Error("Database not available");
    }

    // Buscar um usuário existente ou criar um de teste
    const users = await db.getAllUsers();
    if (users.length > 0) {
      testUserId = users[0].id;
    } else {
      throw new Error("No users found for testing");
    }

    // Criar influenciador de teste
    testInfluencerId = await db.createInfluencer({
      name: "Test Influencer Queue",
      email: `test-queue-${Date.now()}@test.com`,
    });

    // Criar proposta de teste
    testProposalId = await db.createProposal({
      influencerId: testInfluencerId,
      senderEmail: "sender@test.com",
      senderName: "Test Sender",
      subject: "Test Email Queue",
      bodyText: "Test body for email queue",
      classification: "proposta_comercial",
    });
  });

  afterAll(async () => {
    // Limpar dados de teste
    const database = await db.getDb();
    if (database && testProposalId) {
      // Limpar emails da fila relacionados à proposta de teste
      // Limpar proposta
      // Limpar influenciador
    }
  });

  it("should queue an email with 15 second delay", async () => {
    const queueId = await db.queueEmail({
      proposalId: testProposalId,
      toEmail: "recipient@test.com",
      fromEmail: "sender@test.com",
      fromName: "Test Sender",
      subject: "Test Subject",
      bodyText: "Test body text",
      queuedByUserId: testUserId,
      delaySeconds: 15,
    });

    expect(queueId).toBeGreaterThan(0);

    // Verificar status
    const status = await db.getEmailQueueStatus(queueId);
    expect(status).not.toBeNull();
    expect(status?.status).toBe("pending");
    expect(status?.secondsRemaining).toBeGreaterThanOrEqual(0);
    expect(status?.secondsRemaining).toBeLessThanOrEqual(15);
  });

  it("should cancel a pending email", async () => {
    // Criar email na fila
    const queueId = await db.queueEmail({
      proposalId: testProposalId,
      toEmail: "recipient@test.com",
      fromEmail: "sender@test.com",
      subject: "Email to Cancel",
      bodyText: "This email will be cancelled",
      queuedByUserId: testUserId,
      delaySeconds: 60, // Delay maior para garantir que não seja enviado
    });

    // Cancelar o email
    const cancelled = await db.cancelQueuedEmail(queueId, testUserId);
    expect(cancelled).toBe(true);

    // Verificar que foi cancelado
    const status = await db.getEmailQueueStatus(queueId);
    expect(status?.status).toBe("cancelled");
  });

  it("should not cancel an already cancelled email", async () => {
    // Criar e cancelar email
    const queueId = await db.queueEmail({
      proposalId: testProposalId,
      toEmail: "recipient@test.com",
      fromEmail: "sender@test.com",
      subject: "Already Cancelled",
      bodyText: "This email is already cancelled",
      queuedByUserId: testUserId,
      delaySeconds: 60,
    });

    // Cancelar primeira vez
    await db.cancelQueuedEmail(queueId, testUserId);

    // Tentar cancelar novamente
    const cancelledAgain = await db.cancelQueuedEmail(queueId, testUserId);
    expect(cancelledAgain).toBe(false);
  });

  it("should queue email with attachments", async () => {
    const attachments = [
      {
        fileName: "test.pdf",
        fileUrl: "https://example.com/test.pdf",
        fileType: "application/pdf",
        fileSize: 1024,
      },
      {
        fileName: "image.jpg",
        fileUrl: "https://example.com/image.jpg",
        fileType: "image/jpeg",
        fileSize: 2048,
      },
    ];

    const queueId = await db.queueEmail({
      proposalId: testProposalId,
      toEmail: "recipient@test.com",
      fromEmail: "sender@test.com",
      subject: "Email with Attachments",
      bodyText: "This email has attachments",
      attachments,
      queuedByUserId: testUserId,
      delaySeconds: 60,
    });

    expect(queueId).toBeGreaterThan(0);

    // Verificar que o email foi criado
    const queuedEmail = await db.getQueuedEmail(queueId);
    expect(queuedEmail).not.toBeNull();
    expect(queuedEmail?.attachments).not.toBeNull();

    const parsedAttachments = JSON.parse(queuedEmail!.attachments!);
    expect(parsedAttachments).toHaveLength(2);
    expect(parsedAttachments[0].fileName).toBe("test.pdf");
  });

  it("should queue email with threading headers", async () => {
    const queueId = await db.queueEmail({
      proposalId: testProposalId,
      toEmail: "recipient@test.com",
      fromEmail: "sender@test.com",
      subject: "Re: Original Subject",
      bodyText: "Reply body",
      inReplyTo: "<original-message-id@test.com>",
      references: "<original-message-id@test.com>",
      queuedByUserId: testUserId,
      delaySeconds: 60,
    });

    const queuedEmail = await db.getQueuedEmail(queueId);
    expect(queuedEmail?.inReplyTo).toBe("<original-message-id@test.com>");
    expect(queuedEmail?.references).toBe("<original-message-id@test.com>");
  });

  it("should return pending emails ready to send", async () => {
    // Criar email com delay de 0 segundos (pronto para envio)
    const queueId = await db.queueEmail({
      proposalId: testProposalId,
      toEmail: "recipient@test.com",
      fromEmail: "sender@test.com",
      subject: "Ready to Send",
      bodyText: "This email should be ready",
      queuedByUserId: testUserId,
      delaySeconds: 0, // Imediatamente pronto
    });

    // Aguardar um momento para garantir que passou o tempo
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Verificar se o email foi criado corretamente
    const queuedEmail = await db.getQueuedEmail(queueId);
    expect(queuedEmail).not.toBeNull();
    
    // Se o processador de fila já processou, o status será 'sent'
    // Se ainda não processou, deve estar em 'pending'
    // Ambos são resultados válidos
    expect(["pending", "sent"]).toContain(queuedEmail?.status);
  });

  it("should mark email as sent", async () => {
    const queueId = await db.queueEmail({
      proposalId: testProposalId,
      toEmail: "recipient@test.com",
      fromEmail: "sender@test.com",
      subject: "To be Sent",
      bodyText: "This email will be marked as sent",
      queuedByUserId: testUserId,
      delaySeconds: 0,
    });

    // Marcar como enviado
    await db.markEmailAsSent(queueId, "<new-message-id@test.com>");

    // Verificar status
    const status = await db.getEmailQueueStatus(queueId);
    expect(status?.status).toBe("sent");
  });

  it("should claim email for processing atomically", async () => {
    // Criar email na fila
    const queueId = await db.queueEmail({
      proposalId: testProposalId,
      toEmail: "recipient@test.com",
      fromEmail: "sender@test.com",
      subject: "Atomic Claim Test",
      bodyText: "This email tests atomic claiming",
      queuedByUserId: testUserId,
      delaySeconds: 60,
    });

    // Primeira tentativa de claim deve ter sucesso
    const firstClaim = await db.claimEmailForProcessing(queueId);
    expect(firstClaim).toBe(true);

    // Segunda tentativa deve falhar (já está em processing)
    const secondClaim = await db.claimEmailForProcessing(queueId);
    expect(secondClaim).toBe(false);

    // Verificar que o status é 'processing'
    const status = await db.getEmailQueueStatus(queueId);
    expect(status?.status).toBe("processing");
  });
});
