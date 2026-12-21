import { prisma } from "../config/db.js";

export const chatRepository = {
  createConversation(data) {
    return prisma.chatConversation.create({ data });
  },

  findConversation(id, userId) {
    return prisma.chatConversation.findFirst({
      where: { id, userId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });
  },

  listConversations(userId) {
    return prisma.chatConversation.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        assetId: true,
        createdAt: true,
        updatedAt: true,
        messages: {
          take: 1,
          orderBy: { createdAt: "desc" },
          select: {
            content: true,
            role: true,
            createdAt: true,
          },
        },
      },
    });
  },

  createMessage(data) {
    return prisma.chatMessage.create({ data });
  },

  async deleteConversation(id, userId) {
    return prisma.chatConversation.deleteMany({
      where: { id, userId },
    });
  },

  updateConversation(id, data) {
    return prisma.chatConversation.update({
      where: { id },
      data,
    });
  },
};