import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import uploadRoutes from "./routes/upload";
import imagesRoutes from "./routes/images";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGINS?.split(",") || "*",
    credentials: true,
  }),
);
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Routes
app.use("/api/upload", uploadRoutes);
app.use("/api/images", imagesRoutes);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Health check: http://localhost:${PORT}/health`);
  console.log(`📦 S3 Source Bucket: ${process.env.S3_SOURCE_BUCKET}`);
  console.log(`📦 S3 Destination Bucket: ${process.env.S3_DESTINATION_BUCKET}`);
  console.log(`🗄️  DynamoDB Table: ${process.env.DYNAMODB_TABLE}`);
  console.log(`🌐 AWS Region: ${process.env.AWS_REGION}`);
});

export default app;
