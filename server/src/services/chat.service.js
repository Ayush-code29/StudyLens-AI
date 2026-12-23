import { prisma } from "../config/db.js";
import { chatRepository } from "../repositories/chat.repository.js";
import { assetRepository } from "../repositories/asset.repository.js";
import { aiService } from "./ai.service.js";
import { usageService } from "./usage.service.js";
import { httpError } from "../utils/http-error.js";

export const chatService = {
  async askStudyAI(userId, { message, conversationId }) {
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
    } else {
      conversation = await chatRepository.createConversation({
        userId,
        title: message.slice(0, 60),
      });
    }

    const history = conversationId
      ? conversation.messages.slice(-12).map((item) => ({
          role: item.role.toLowerCase(),
          content: item.content,
        }))
      : [];

    await chatRepository.createMessage({
      conversationId: conversation.id,
      role: "USER",
      content: message,
    });

    const result = await aiService.studyChat({
      message,
      history,
      userId,
    });

    const answer = result.answer || result.response;

    if (!answer || typeof answer !== "string") {
      throw httpError(502, "AI returned an invalid response.");
    }

    const assistantMessage = await prisma.$transaction(async (tx) => {
      const saved = await tx.chatMessage.create({
        data: {
          conversationId: conversation.id,
          role: "ASSISTANT",
          content: answer,
          metadata: result.metadata || undefined,
        },
      });

      await tx.chatConversation.update({
        where: { id: conversation.id },
        data: {
          updatedAt: new Date(),
          ...(conversation.title === "New conversation"
            ? { title: message.slice(0, 60) }
            : {}),
        },
      });

      return saved;
    });

    return {
      conversationId: conversation.id,
      message: assistantMessage,
    };
  },

  async askAboutAsset(userId, assetId, { message, conversationId }) {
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

    await usageService.consumeFeature(
      userId,
      asset.type === "PDF_DOCUMENT" ? "PDF_AI" : "STUDY_AI"
    );

    if (!conversation) {
      conversation = await chatRepository.createConversation({
        userId,
        assetId,
        title: message.slice(0, 60),
      });
    }

    const history = conversationId
      ? conversation.messages.slice(-12).map((item) => ({
          role: item.role.toLowerCase(),
          content: item.content,
        }))
      : [];

    await chatRepository.createMessage({
      conversationId: conversation.id,
      role: "USER",
      content: message,
    });

    const result = await aiService.assetChat({
      assetId: asset.id,
      question: message,
      history,
    });

    const answer = result.answer || result.response;

    if (!answer || typeof answer !== "string") {
      throw httpError(502, "AI returned an invalid response.");
    }

    const assistantMessage = await prisma.$transaction(async (tx) => {
      const saved = await tx.chatMessage.create({
        data: {
          conversationId: conversation.id,
          role: "ASSISTANT",
          content: answer,
          metadata: { sources: result.sources || [] },
        },
      });

      await tx.chatConversation.update({
        where: { id: conversation.id },
        data: { updatedAt: new Date() },
      });

      return saved;
    });

    return {
      conversationId: conversation.id,
      message: assistantMessage,
    };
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