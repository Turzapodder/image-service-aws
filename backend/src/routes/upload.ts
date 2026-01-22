import { Router, Request, Response } from "express";
import { s3Service } from "../services/s3Service";

const router = Router();

router.post("/presigned-url", async (req: Request, res: Response) => {
  try {
    const { filename, fileType } = req.body;

    if (!filename || !fileType) {
      return res
        .status(400)
        .json({ error: "Filename and fileType are required" });
    }

    const result = await s3Service.generatePresignedUrl(filename, fileType);

    res.json(result);
  } catch (error) {
    console.error("Error generating presigned URL:", error);
    res.status(500).json({ error: "Failed to generate presigned URL" });
  }
});

export default router;
