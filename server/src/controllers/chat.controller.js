import { chatService } from "../services/chat.service.js";
import { usageService } from "../services/usage.service.js";

// Server-Sent Events: one "data: {json}" block per piece of the answer.
async function sendStream(res, { conversationId, path, payload }, usage) {
  const controller = new AbortController();

  // Fires when the browser disconnects before we finish.
  res.on("close", () => {
    if (!res.writableFinished) controller.abort();
  });

  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });

  const send = (event) => {
    if (!res.destroyed) res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  send({ type: "meta", conversationId });

  let answer = "";
  let sources = [];
  let completed = false;

  try {
    for await (const event of chatService.streamAnswer(
      path,
      payload,
      controller.signal
    )) {
      if (event.type === "delta") {
        answer += event.text;
        send(event);
      } else if (event.type === "error") {
        throw Object.assign(new Error(event.message), { statusCode: 502 });
      } else if (event.type === "done") {
        sources = event.sources || [];
        completed = true;
      }
    }

    if (!completed || !answer) {
      throw Object.assign(new Error("The AI response was interrupted."), {
        statusCode: 502,
      });
    }

    await chatService.saveAnswer(conversationId, answer, { sources });
    send({ type: "done", sources });
  } catch (error) {
    if (answer) {
      await chatService
        .saveAnswer(conversationId, answer, { interrupted: true })
        .catch(console.error);
    }

    if (!controller.signal.aborted) {
      console.error("[Chat stream]", error.message);
      if (usage) await usageService.refund(usage).catch(console.error);
      send({
        type: "error",
        message: error.statusCode
          ? error.message
          : "Something went wrong. Please try again.",
      });
    }
  }

  res.end();
}

export const streamStudyAI = async (req, res) => {
  const prepared = await chatService.prepareStudy(
    req.auth.userId,
    req.validatedBody
  );

  await sendStream(res, prepared, req.featureUsage);
};

export const streamAssetChat = async (req, res) => {
  const prepared = await chatService.prepareAsset(
    req.auth.userId,
    req.params.assetId,
    req.validatedBody
  );

  await sendStream(res, prepared, prepared.usage);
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