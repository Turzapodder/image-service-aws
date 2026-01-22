import { dynamodb } from "../config/aws";

const TABLE_NAME = process.env.DYNAMODB_TABLE || "ImageMetadata";

export interface ImageMetadata {
  imageId: string;
  originalSize: number;
  processedSize: number;
  formats: string[];
  timestamp: string;
  sourceKey: string;
  destinationKeys: Record<string, string>;
}

export const dynamoService = {
  async getImageMetadata(imageId: string): Promise<ImageMetadata | null> {
    const params = {
      TableName: TABLE_NAME,
      Key: {
        imageId,
      },
    };

    const result = await dynamodb.get(params).promise();
    return (result.Item as ImageMetadata) || null;
  },

  async saveImageMetadata(metadata: ImageMetadata): Promise<void> {
    const params = {
      TableName: TABLE_NAME,
      Item: metadata,
    };

    await dynamodb.put(params).promise();
  },
};
