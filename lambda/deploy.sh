#!/bin/bash

echo "📦 Creating Lambda deployment package..."

# Install production dependencies
npm install --production

# Create deployment package
zip -r function.zip index.js node_modules package.json

echo "✅ Deployment package created: function.zip"
echo ""
echo "To deploy to AWS Lambda, run:"
echo "aws lambda update-function-code --function-name ImageProcessor --zip-file fileb://function.zip"
echo ""
echo "Or create a new function:"
echo "aws lambda create-function --function-name ImageProcessor \\"
echo "  --runtime nodejs18.x \\"
echo "  --role arn:aws:iam::YOUR_ACCOUNT_ID:role/LambdaImageProcessorRole \\"
echo "  --handler index.handler \\"
echo "  --zip-file fileb://function.zip \\"
echo "  --timeout 60 \\"
echo "  --memory-size 1024 \\"
echo "  --environment Variables={S3_DESTINATION_BUCKET=image-processing-destination,DYNAMODB_TABLE=ImageMetadata}"
