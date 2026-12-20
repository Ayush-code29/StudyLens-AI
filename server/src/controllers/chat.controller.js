import { chatService } from "../services/chat.service.js";

export const askStudyAI = async (req, res) => {
  const result = await chatService.askStudyAI(req.auth.userId, req.body);

  res.status(200).json({ success: true, data: result });
};

export const askAboutAsset = async (req, res) => {
  const result = await chatService.askAboutAsset(
    req.auth.userId,
    req.params.assetId,
    req.body
  );

  res.status(200).json({ success: true, data: result });
};

export const listConversations = async (req, res) => {
  const conversations = await chatService.list(req.auth.userId);

  res.status(200).json({ success: true, data: conversations });
};

export const getConversation = async (req, res) => {
  const conversation = await chatService.get(
    req.auth.userId,
    req.params.conversationId
  );

  res.status(200).json({ success: true, data: conversation });
};

export const deleteConversation = async (req, res) => {
  const result = await chatService.delete(
    req.auth.userId,
    req.params.conversationId
  );

  res.status(200).json({ success: true, ...result });
};