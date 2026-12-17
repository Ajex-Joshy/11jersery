import { tool } from "@langchain/core/tools";
import logger from "../../config/logger.js";
import z from "zod";
import Product from "../../models/product.model.js";
import { getSignedUrlForKey } from "../../services/admin/service-helpers/s3.service.js";

export const productSearchTool = tool(
  async ({ query }) => {
    logger.info(`[Product Tool] Searching MongoDB for: "${query}"`);
    try {
      const terms = query
        .trim()
        .split(/\s+/)
        .filter((t) => t.length > 1)
        .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      const pattern = terms.length ? terms.join("|") : query;
      const regex = new RegExp(pattern, "i");

      const productDetails = await Product.find({
        isDeleted: false,
        isListed: true,
        $or: [
          { title: regex },
          { tags: regex },
          { categoryNames: regex },
          { shortDescription: regex },
        ],
      })
        .select("_id title slug imageIds price rating shortDescription variants")
        .limit(5)
        .lean();

      if (!productDetails.length) {
        return "No products found matching that description.";
      }

      const formatted = await Promise.all(
        productDetails.map(async (p) => ({
          _id: String(p._id),
          title: p.title,
          slug: p.slug,
          price: p.price,
          imageUrl: await getSignedUrlForKey(p.imageIds?.[0]),
          listPriceINR: p.price?.list ? Math.round(p.price.list / 100) : null,
          salePriceINR: p.price?.sale ? Math.round(p.price.sale / 100) : null,
          rating: p.rating?.average ?? null,
          inStockSizes: (p.variants || [])
            .filter((v) => v.stock > 0)
            .map((v) => v.size),
          shortDescription: p.shortDescription,
        }))
      );

      return JSON.stringify(formatted);
    } catch (err) {
      logger.error(`Error finding products: ${err}`);
      return "Error searching products.";
    }
  },
  {
    name: "product_search",
    description: "Search vector DB for products ",
    schema: z.object({
      query: z.string().describe("User search text"),
    }),
  }
);
