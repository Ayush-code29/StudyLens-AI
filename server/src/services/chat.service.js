import { prisma } from "../config/db.js";
import { chatRepository } from "../repositories/chat.repository.js";
import { assetRepository } from "../repositories/asset.repository.js";
import { aiService } from "./ai.service.js";
import { usageService } from "./usage.service.js";
import { httpError } from "../utils/http-error.js";

function toHistory(conversation) {
  return (conversation?.messages || []).slice(-12).map((item) => ({
    role: item.role.toLowerCase(),
    content: item.content,
  }));
}

export const chatService = {
  // Everything that can fail with a normal HTTP error happens before streaming.
  async prepareStudy(userId, { message, conversationId }) {
    let conversation;

    if (conversationId) {
      conversation = await chatRepository.findConversation(
        conversationId,
        userId
      );

      if (!conversation) {
        throw httpError(404, "Conversation not found.");
      }

      if (conversation.assetId) {
        throw httpError(400, "This conversation belongs to a study material.");
      }
    }

    const history = toHistory(conversation);

    conversation ??= await chatRepository.createConversation({
      userId,
      title: message.slice(0, 60),
    });

    await chatRepository.createMessage({
      conversationId: conversation.id,
      role: "USER",
      content: message,
    });

    return {
      conversationId: conversation.id,
      path: "/api/v1/study/chat/stream",
      payload: { message, history },
    };
  },

  async prepareAsset(userId, assetId, { message, conversationId }) {
    const asset = await assetRepository.findOwned(assetId, userId);

    if (!asset) throw httpError(404, "Study material not found.");

    if (asset.status !== "COMPLETED") {
      throw httpError(
        409,
        "This material is still processing. Please try again later."
      );
    }

    let conversation;

    if (conversationId) {
      conversation = await chatRepository.findConversation(
        conversationId,
        userId
      );

      if (!conversation || conversation.assetId !== assetId) {
        throw httpError(404, "Conversation not found for this material.");
      }
    }

    const usage = await usageService.consumeFeature(
      userId,
      asset.type === "PDF_DOCUMENT" ? "PDF_AI" : "STUDY_AI"
    );

    const history = toHistory(conversation);

    conversation ??= await chatRepository.createConversation({
      userId,
      assetId,
      title: message.slice(0, 60),
    });

    await chatRepository.createMessage({
      conversationId: conversation.id,
      role: "USER",
      content: message,
    });

    return {
      usage,
      conversationId: conversation.id,
      path: "/api/v1/assets/chat/stream",
      payload: { assetId: asset.id, question: message, history },
    };
  },

  streamAnswer(path, payload, signal) {
    return aiService.stream(path, payload, signal);
  },

  async saveAnswer(conversationId, content, metadata) {
    const [saved] = await prisma.$transaction([
      prisma.chatMessage.create({
        data: { conversationId, role: "ASSISTANT", content, metadata },
      }),
      prisma.chatConversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      }),
    ]);

    return saved;
  },

  async list(userId) {
    return chatRepository.listConversations(userId);
  },

  async get(userId, conversationId) {
    const conversation = await chatRepository.findConversation(
      conversationId,
      userId
    );

    if (!conversation) throw httpError(404, "Conversation not found.");

    return conversation;
  },

  async delete(userId, conversationId) {
    const result = await chatRepository.deleteConversation(
      conversationId,
      userId
    );

    if (!result.count) throw httpError(404, "Conversation not found.");

    return { message: "Conversation deleted successfully." };
  },
};