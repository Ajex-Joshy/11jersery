import asyncHandler from "express-async-handler";
import { AppError } from "../../utils/helpers.js";
import { STATUS_CODES } from "../../utils/constants.js";
import { getGraph } from "../../ai/graph/graph.js";
import { HumanMessage } from "@langchain/core/messages";
import logger from "../../config/logger.js";

export const chatController = asyncHandler(async (req, res) => {
  try {
    const { message, sessionId } = req.body;
    if (!sessionId)
      throw new AppError(
        STATUS_CODES.BAD_REQUEST,
        "SESSIONID_NOT_FOUND",
        "session Id is required"
      );

    const graph = await getGraph();

    const config = {
      configurable: { thread_id: sessionId },
      recursionLimit: 50,
    };
    const response = await graph.invoke(
      { messages: [new HumanMessage(message)] },
      config
    );

    const lastMessage = response.messages[response.messages.length - 1];
    const clientPayload = lastMessage?.response_metadata?.client_payload;
    const products = Array.isArray(clientPayload?.products)
      ? clientPayload.products
      : null;

    res.json({
      response: lastMessage.content,
      type:
        clientPayload?.responseType === "product_list" && products?.length
          ? "product_list"
          : "text",
      data: products?.length ? products : null,
    });
  } catch (error) {
    logger.error("Chat Error:", error);
    throw error;
  }
});
