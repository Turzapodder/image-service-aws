# Image Processing Platform

A full-stack serverless image processing and conversion platform with automatic compression, multi-format support, and batch processing capabilities.

## 🏗️ Architecture

```mermaid
graph LR
    A[React Frontend] -->|1. Request Presigned URL| B[Express API]
    B -->|2. Generate URL| C[S3 Source Bucket]
    A -->|3. Upload Image| C
    C -->|4. Trigger Event| D[Lambda Function]
    D -->|5. Process & Compress| D
    D -->|6. Upload Processed| E[S3 Destination Bucket]
    D -->|7. Save Metadata| F[DynamoDB]
    E -->|8. Serve Images| G[CloudFront CDN]
    A -->|9. Fetch Metadata| B
    B -->|10. Query| F
    A -->|11. Download| G
```

## ✨ Features

- **Drag & Drop Upload**: Intuitive file upload interface
- **Automatic Compression**: Images compressed using sharp library (quality: 80)
- **Multi-Format Conversion**: Support for JPG, PNG, WebP, and HEIC
- **Batch Processing**: Upload and process multiple images simultaneously
- **Real-time Progress**: Live upload and processing status
- **Size Comparison**: View original vs compressed size with savings percentage
- **CloudFront Delivery**: Fast image delivery via CDN
- **Metadata Tracking**: All processed images stored in DynamoDB

## 📋 Prerequisites

- Node.js 18+ and npm
- AWS Account with appropriate permissions
- AWS CLI configured locally
- Git

## 🚀 AWS Infrastructure Setup

### 1. Create S3 Buckets

**Source Bucket** (for uploads):

```bash
aws s3 mb s3://image-processing-source --region us-east-1
```

**Destination Bucket** (for processed images):

```bash
aws s3 mb s3://image-processing-destination --region us-east-1
```

Enable CORS on source bucket:

```bash
aws s3api put-bucket-cors --bucket image-processing-source --cors-configuration file://cors.json
```

Create `cors.json`:

```json
{
  "CORSRules": [
    {
      "AllowedOrigins": ["*"],
      "AllowedMethods": ["PUT", "POST", "GET"],
      "AllowedHeaders": ["*"],
      "MaxAgeSeconds": 3000
    }
  ]
}
```

### 2. Create DynamoDB Table

```bash
aws dynamodb create-table \
  --table-name ImageMetadata \
  --attribute-definitions AttributeName=imageId,AttributeType=S \
  --key-schema AttributeName=imageId,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --region us-east-1
```

**Table Schema**:

- **Partition Key**: `imageId` (String)
- **Attributes**:
  - `originalSize` (Number) - Original file size in bytes
  - `processedSize` (Number) - Compressed file size in bytes
  - `formats` (List) - Available formats
  - `timestamp` (String) - Processing timestamp
  - `sourceKey` (String) - Original S3 key
  - `destinationKeys` (Map) - Format to S3 key mapping
  - `originalFormat` (String) - Original image format
  - `width` (Number) - Image width
  - `height` (Number) - Image height

### 3. Create IAM Roles

**Lambda Execution Role**:

```bash
aws iam create-role \
  --role-name LambdaImageProcessorRole \
  --assume-role-policy-document file://lambda-trust-policy.json
```

Create `lambda-trust-policy.json`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Service": "lambda.amazonaws.com"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
```

Attach policies:

```bash
# CloudWatch Logs
aws iam attach-role-policy \
  --role-name LambdaImageProcessorRole \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole

# S3 Access
aws iam put-role-policy \
  --role-name LambdaImageProcessorRole \
  --policy-name S3Access \
  --policy-document file://lambda-s3-policy.json

# DynamoDB Access
aws iam put-role-policy \
  --role-name LambdaImageProcessorRole \
  --policy-name DynamoDBAccess \
  --policy-document file://lambda-dynamodb-policy.json
```

Create `lambda-s3-policy.json`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": [
        "arn:aws:s3:::image-processing-source/*",
        "arn:aws:s3:::image-processing-destination/*"
      ]
    }
  ]
}
```

Create `lambda-dynamodb-policy.json`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["dynamodb:PutItem", "dynamodb:GetItem"],
      "Resource": "arn:aws:dynamodb:us-east-1:*:table/ImageMetadata"
    }
  ]
}
```

**EC2/Backend IAM Role** (for presigned URLs):

- Attach policy allowing `s3:PutObject` on source bucket
- Attach policy allowing `dynamodb:GetItem` on ImageMetadata table

### 4. Deploy Lambda Function

```bash
cd lambda
./deploy.sh
```

Create the Lambda function:

```bash
aws lambda create-function \
  --function-name ImageProcessor \
  --runtime nodejs18.x \
  --role arn:aws:iam::YOUR_ACCOUNT_ID:role/LambdaImageProcessorRole \
  --handler index.handler \
  --zip-file fileb://function.zip \
  --timeout 60 \
  --memory-size 1024 \
  --environment Variables={S3_DESTINATION_BUCKET=image-processing-destination,DYNAMODB_TABLE=ImageMetadata}
```

### 5. Configure S3 Event Trigger

```bash
aws s3api put-bucket-notification-configuration \
  --bucket image-processing-source \
  --notification-configuration file://s3-notification.json
```

Create `s3-notification.json`:

```json
{
  "LambdaFunctionConfigurations": [
    {
      "LambdaFunctionArn": "arn:aws:lambda:us-east-1:YOUR_ACCOUNT_ID:function:ImageProcessor",
      "Events": ["s3:ObjectCreated:*"],
      "Filter": {
        "Key": {
          "FilterRules": [
            {
              "Name": "prefix",
              "Value": "uploads/"
            }
          ]
        }
      }
    }
  ]
}
```

Grant S3 permission to invoke Lambda:

```bash
aws lambda add-permission \
  --function-name ImageProcessor \
  --statement-id s3-trigger \
  --action lambda:InvokeFunction \
  --principal s3.amazonaws.com \
  --source-arn arn:aws:s3:::image-processing-source
```

### 6. Create CloudFront Distribution

```bash
aws cloudfront create-distribution --distribution-config file://cloudfront-config.json
```

Create `cloudfront-config.json`:

```json
{
  "CallerReference": "image-processing-cdn",
  "Comment": "Image Processing Platform CDN",
  "Enabled": true,
  "Origins": {
    "Quantity": 1,
    "Items": [
      {
        "Id": "S3-image-processing-destination",
        "DomainName": "image-processing-destination.s3.amazonaws.com",
        "S3OriginConfig": {
          "OriginAccessIdentity": ""
        }
      }
    ]
  },
  "DefaultCacheBehavior": {
    "TargetOriginId": "S3-image-processing-destination",
    "ViewerProtocolPolicy": "redirect-to-https",
    "AllowedMethods": {
      "Quantity": 2,
      "Items": ["GET", "HEAD"]
    },
    "ForwardedValues": {
      "QueryString": false,
      "Cookies": {
        "Forward": "none"
      }
    },
    "MinTTL": 0,
    "DefaultTTL": 86400,
    "MaxTTL": 31536000
  }
}
```

Note the CloudFront domain name from the output.

## 💻 Backend Setup

```bash
cd backend
npm install
```

Create `.env` file:

```bash
cp .env.example .env
```

Update `.env` with your AWS credentials:

```env
PORT=3001
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
S3_SOURCE_BUCKET=image-processing-source
S3_DESTINATION_BUCKET=image-processing-destination
DYNAMODB_TABLE=ImageMetadata
CLOUDFRONT_DOMAIN=d1234567890abc.cloudfront.net
ALLOWED_ORIGINS=http://localhost:5173
```

Run the server:

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

## 🎨 Frontend Setup

```bash
cd frontend
npm install
```

Create `.env` file:

```bash
cp .env.example .env
```

Update `.env`:

```env
VITE_API_BASE_URL=http://localhost:3001
VITE_CLOUDFRONT_URL=https://d1234567890abc.cloudfront.net
```

Run the application:

```bash
npm run dev
```

Visit `http://localhost:5173`

## 📁 Project Structure

```
.
├── frontend/              # React + Vite + TypeScript
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/       # Shadcn UI components
│   │   │   ├── ImageUploader.tsx
│   │   │   └── ImagePreview.tsx
│   │   ├── services/
│   │   │   └── api.ts    # API service layer
│   │   ├── lib/
│   │   │   └── utils.ts  # Utility functions
│   │   └── App.tsx
│   └── package.json
│
├── backend/              # Express API
│   ├── src/
│   │   ├── config/
│   │   │   └── aws.ts    # AWS SDK config
│   │   ├── services/
│   │   │   ├── s3Service.ts
│   │   │   └── dynamoService.ts
│   │   ├── routes/
│   │   │   ├── upload.ts
│   │   │   └── images.ts
│   │   └── server.ts
│   └── package.json
│
└── lambda/               # Lambda function
    ├── index.js          # Handler
    ├── deploy.sh         # Deployment script
    └── package.json
```

## 🧪 Testing

### Test Single Image Upload

1. Start backend: `cd backend && npm run dev`
2. Start frontend: `cd frontend && npm run dev`
3. Open browser to `http://localhost:5173`
4. Drag and drop an image
5. Verify:
   - Upload progress shows
   - Processing status updates
   - Compressed size displays
   - Download button appears

### Test Batch Upload

1. Select multiple images (5-10)
2. Verify all images process simultaneously
3. Check DynamoDB for all records

### Verify AWS Integration

```bash
# Check S3 source bucket
aws s3 ls s3://image-processing-source/uploads/

# Check S3 destination bucket
aws s3 ls s3://image-processing-destination/processed/

# Check DynamoDB records
aws dynamodb scan --table-name ImageMetadata

# Check Lambda logs
aws logs tail /aws/lambda/ImageProcessor --follow
```

## 🔧 Troubleshooting

### Images not processing

- Check Lambda CloudWatch logs: `aws logs tail /aws/lambda/ImageProcessor --follow`
- Verify S3 trigger is configured correctly
- Ensure Lambda has correct IAM permissions

### CORS errors

- Verify CORS configuration on S3 source bucket
- Check `ALLOWED_ORIGINS` in backend `.env`

### Metadata not found

- Ensure Lambda is writing to DynamoDB
- Check DynamoDB table name matches environment variable
- Verify IAM permissions for DynamoDB

### HEIC conversion issues

HEIC requires `libheif` native dependencies. The Lambda function currently uses WebP as a fallback. To enable HEIC:

1. Create a Lambda Layer with compiled `libheif` binaries
2. Attach the layer to your Lambda function
3. Update the Lambda code to use the layer

## 🌐 Environment Variables Reference

### Frontend (`frontend/.env`)

- `VITE_API_BASE_URL` - Backend API URL
- `VITE_CLOUDFRONT_URL` - CloudFront distribution URL

### Backend (`backend/.env`)

- `PORT` - Server port (default: 3001)
- `AWS_REGION` - AWS region
- `AWS_ACCESS_KEY_ID` - AWS access key
- `AWS_SECRET_ACCESS_KEY` - AWS secret key
- `S3_SOURCE_BUCKET` - Source S3 bucket name
- `S3_DESTINATION_BUCKET` - Destination S3 bucket name
- `DYNAMODB_TABLE` - DynamoDB table name
- `CLOUDFRONT_DOMAIN` - CloudFront domain
- `ALLOWED_ORIGINS` - CORS allowed origins

### Lambda (configured in AWS Console)

- `S3_DESTINATION_BUCKET` - Destination S3 bucket name
- `DYNAMODB_TABLE` - DynamoDB table name
- `AWS_REGION` - AWS region (auto-configured)

## 📝 License

MIT

## 🤝 Contributing

Contributions welcome! Please open an issue or submit a pull request.
