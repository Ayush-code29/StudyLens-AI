import {prisma} from "../config/db.js";

export const assetRepository = {
  create(data) {
    return prisma.studyAsset.create({ data });
  },

  findById(id) {
    return prisma.studyAsset.findUnique({ where: { id } });
  },

  findOwned(id, userId) {
    return prisma.studyAsset.findFirst({
      where: { id, userId },
    });
  },

  listByUser(userId, type) {
    return prisma.studyAsset.findMany({
      where: {
        userId,
        ...(type ? { type } : {}),
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        type: true,
        status: true,
        title: true,
        sourceUrl: true,
        mimeType: true,
        sizeBytes: true,
        summary: true,
        metadata: true,
        errorMessage: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  update(id, data) {
    return prisma.studyAsset.update({
      where: { id },
      data,
    });
  },

  delete(id) {
    return prisma.studyAsset.delete({
      where: { id },
    });
  },
};