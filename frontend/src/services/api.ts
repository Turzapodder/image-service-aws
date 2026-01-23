import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
const CLOUDFRONT_URL = import.meta.env.VITE_CLOUDFRONT_URL || "";

export interface PresignedUrlResponse {
  uploadUrl: string;
  key: string;
  imageId: string;
}

export interface ImageMetadata {
  imageId: string;
  originalSize: number;
  processedSize: number;
  formats: string[];
  timestamp: string;
  sourceKey: string;
  destinationKeys: Record<string, string>;
  cloudFrontUrl?: string;
  dimensions?: {
    width: number;
    height: number;
  };
}

export const api = {
  async getPresignedUrl(
    filename: string,
    fileType: string,
  ): Promise<PresignedUrlResponse> {
    const response = await axios.post(
      `${API_BASE_URL}/api/upload/presigned-url`,
      {
        filename,
        fileType,
      },
    );
    return response.data;
  },

  async uploadToS3(
    presignedUrl: string,
    file: File,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    await axios.put(presignedUrl, file, {
      headers: {
        "Content-Type": file.type,
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total,
          );
          onProgress(progress);
        }
      },
    });
  },

  async getImageMetadata(imageId: string): Promise<ImageMetadata> {
    const response = await axios.get(`${API_BASE_URL}/api/images/${imageId}`);
    return response.data;
  },

  getCloudFrontUrl(key: string): string {
    return `${CLOUDFRONT_URL}/${key}`;
  },
};
