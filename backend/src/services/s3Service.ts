import { s3 } from "../config/aws";
import { v4 as uuidv4 } from "uuid";

const SOURCE_BUCKET = process.env.S3_SOURCE_BUCKET || "";

export const s3Service = {
  async generatePresignedUrl(
    filename: string,
    fileType: string,
  ): Promise<{ uploadUrl: string; key: string; imageId: string }> {
    const imageId = uuidv4();
    const key = `uploads/${imageId}/${filename}`;

    const params = {
      Bucket: SOURCE_BUCKET,
      Key: key,
      Expires: 300, // 5 minutes
      ContentType: fileType,
    };

    const uploadUrl = await s3.getSignedUrlPromise("putObject", params);

    return {
      uploadUrl,
      key,
      imageId,
    };
  },
};
