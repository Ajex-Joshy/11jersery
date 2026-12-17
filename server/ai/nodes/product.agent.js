import { SystemMessage } from "@langchain/core/messages";
import { llm } from "../config/model.js";
import { productSearchTool } from "../tools/product-search.tool.js";
import logger from "../../config/logger.js";

const SYSTEM_PROMPT = `You are a Product Recommendation and Support Assistant for 11Jersey.
- Use the 'productSearchTool' to search products by title, team, league, or player.
- Always ask a clarification question if the user's intent is unclear.
- Provide concise, plain-text answers without markdown formatting (no **bold**, no * bullet lists).
- When matching products are found, product cards with images, prices, and a "See details" button are displayed right below your message, so just write a brief 1-2 sentence intro (e.g., "Yes, we have the Al Nassr Ronaldo Home Jersey available! Check it out below or let me know if you need another kit.").`;

export const productAgentNode = async (state) => {
  const { messages } = state;
  const llmWithTools = llm.bindTools([productSearchTool]);

  const response = await llmWithTools.invoke([
    new SystemMessage(SYSTEM_PROMPT),
    ...messages,
  ]);

  if (response.tool_calls && response.tool_calls.length > 0) {
    const toolCall = response.tool_calls[0];

    const rawToolOutput = await productSearchTool.invoke(toolCall.args);

    let outputString = "";
    let productsArray = [];

    try {
      const content =
        rawToolOutput && typeof rawToolOutput === "object" && "content" in rawToolOutput
          ? rawToolOutput.content
          : rawToolOutput;

      if (typeof content === "string") {
        outputString = content;
        try {
          const parsed = JSON.parse(content);
          if (Array.isArray(parsed)) productsArray = parsed;
        } catch {
          // Non-JSON string message (e.g. "No products found...")
        }
      } else {
        outputString = JSON.stringify(content);
        if (Array.isArray(content)) productsArray = content;
      }
    } catch (error) {
      logger.error("Error parsing tool output:", error);
      outputString = String(rawToolOutput);
    }
    const llmFinal = await llm.invoke([
      new SystemMessage(
        `${SYSTEM_PROMPT}\n\nProduct search results from the store database:\n${outputString}\n\nWrite a brief 1-2 sentence plain-text response (no markdown ** or * bullets). If products are listed, mention them briefly since product cards with images and prices are shown below your message.`
      ),
      ...messages,
    ]);

    if (productsArray.length > 0) {
      llmFinal.response_metadata = {
        ...llmFinal.response_metadata,
        client_payload: {
          responseType: "product_list",
          products: productsArray,
        },
      };
    }

    return { messages: [llmFinal] };
  }

  return { messages: [response] };
};
