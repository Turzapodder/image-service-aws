const AWS = require('aws-sdk');
const sharp = require('sharp');

const s3 = new AWS.S3();
const dynamodb = new AWS.DynamoDB.DocumentClient();

const DESTINATION_BUCKET = process.env.S3_DESTINATION_BUCKET;
const DYNAMODB_TABLE = process.env.DYNAMODB_TABLE;

// Supported output formats (Sharp supports jpg, png, webp, avif, etc.)
const FORMATS = ['jpg', 'png', 'webp'];

exports.handler = async (event) => {
  console.log('Lambda triggered:', JSON.stringify(event, null, 2));

  try {
    // Get S3 event details
    const record = event.Records[0];
    const sourceBucket = record.s3.bucket.name;
    const sourceKey = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));

    console.log(`Processing image: ${sourceKey} from bucket: ${sourceBucket}`);

    // Extract imageId from key (format: uploads/{imageId}/{filename})
    const keyParts = sourceKey.split('/');
    const imageId = keyParts[1];
    const originalFilename = keyParts[2];
    const filenameWithoutExt = originalFilename.replace(/\.[^/.]+$/, '');

    // Download image from S3
    const s3Object = await s3.getObject({
      Bucket: sourceBucket,
      Key: sourceKey,
    }).promise();

    const originalSize = s3Object.ContentLength;
    console.log(`Original size: ${originalSize} bytes`);

    // Load image metadata with Sharp
    const metadata = await sharp(s3Object.Body).metadata();
    const width = metadata.width;
    const height = metadata.height;

    // Compress and convert to all formats
    const destinationKeys = {};
    let firstProcessedSize = 0;

    for (const format of FORMATS) {
      try {
        const destinationKey = `processed/${imageId}/${filenameWithoutExt}.${format}`;

        // Process image with Sharp
        let sharpInstance = sharp(s3Object.Body);

        // Auto-orient based on EXIF tag
        sharpInstance = sharpInstance.rotate();

        let outputBuffer;
        let mimeType;

        if (format === 'jpg') {
          outputBuffer = await sharpInstance.jpeg({ quality: 80 }).toBuffer();
          mimeType = 'image/jpeg';
        } else if (format === 'png') {
          outputBuffer = await sharpInstance.png({ compressionLevel: 9 }).toBuffer();
          mimeType = 'image/png';
        } else if (format === 'webp') {
          outputBuffer = await sharpInstance.webp({ quality: 80 }).toBuffer();
          mimeType = 'image/webp';
        }

        // Upload to destination bucket
        await s3.putObject({
          Bucket: DESTINATION_BUCKET,
          Key: destinationKey,
          Body: outputBuffer,
          ContentType: mimeType,
          CacheControl: 'max-age=31536000', // 1 year cache
        }).promise();

        destinationKeys[format] = destinationKey;

        // Use first format's size as processed size estimate
        if (firstProcessedSize === 0) {
          firstProcessedSize = outputBuffer.length;
        }

        console.log(`Converted to ${format}: ${outputBuffer.length} bytes`);
      } catch (formatError) {
        console.error(`Error converting to ${format}:`, formatError);
      }
    }

    // Save metadata to DynamoDB
    const imageMetadata = {
      imageId,
      originalSize,
      processedSize: firstProcessedSize,
      formats: Object.keys(destinationKeys),
      timestamp: new Date().toISOString(),
      sourceKey,
      destinationKeys,
      originalFormat: originalFilename.split('.').pop(),
      width,
      height,
    };

    await dynamodb.put({
      TableName: DYNAMODB_TABLE,
      Item: imageMetadata,
    }).promise();

    console.log('Metadata saved to DynamoDB:', imageMetadata);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Image processed successfully',
        imageId,
        formats: Object.keys(destinationKeys),
        originalSize,
        processedSize: firstProcessedSize,
        savings: Math.round(((originalSize - firstProcessedSize) / originalSize) * 100),
      }),
    };
  } catch (error) {
    console.error('Error processing image:', error);
    throw error;
  }
};
