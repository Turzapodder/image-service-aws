import { Router, Request, Response } from "express";
import { dynamoService } from "../services/dynamoService";

const router = Router();

router.get("/:imageId", async (req: Request, res: Response) => {
  try {
    const { imageId } = req.params;

    const metadata = await dynamoService.getImageMetadata(imageId as string);

    if (!metadata) {
      return res.status(404).json({ error: "Image metadata not found" });
    }

    // Add CloudFront URL
    const cloudFrontDomain = process.env.CLOUDFRONT_DOMAIN || "";
    const cloudFrontUrl = cloudFrontDomain
      ? `https://${cloudFrontDomain}/${Object.values(metadata.destinationKeys)[0]}`
      : "";

    res.json({
      ...metadata,
      cloudFrontUrl,
    });
  } catch (error) {
    console.error("Error fetching image metadata:", error);
    res.status(500).json({ error: "Failed to fetch image metadata" });
  }
});

export default router;
