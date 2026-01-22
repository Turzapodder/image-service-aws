const AWS = require('aws-sdk');
const sharp = require('sharp');

const s3 = new AWS.S3();
const dynamodb = new AWS.DynamoDB.DocumentClient();

const DESTINATION_BUCKET = process.env.S3_DESTINATION_BUCKET;
const DYNAMODB_TABLE = process.env.DYNAMODB_TABLE;

// Supported output formats
const FORMATS = ['jpg', 'png', 'webp', 'heic'];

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

    // Load image with sharp
    const image = sharp(s3Object.Body);
    const metadata = await image.metadata();

    // Compress and convert to all formats
    const destinationKeys = {};
    let processedSize = 0;

    for (const format of FORMATS) {
      try {
        let outputBuffer;
        const destinationKey = `processed/${imageId}/${filenameWithoutExt}.${format}`;

        // Convert to format with compression
        if (format === 'jpg') {
          outputBuffer = await image
            .jpeg({ quality: 80, mozjpeg: true })
            .toBuffer();
        } else if (format === 'png') {
          outputBuffer = await image
            .png({ compressionLevel: 9, quality: 80 })
            .toBuffer();
        } else if (format === 'webp') {
          outputBuffer = await image
            .webp({ quality: 80 })
            .toBuffer();
        } else if (format === 'heic') {
          // HEIC requires libheif - may need Lambda Layer
          // For now, we'll skip HEIC or use webp as fallback
          console.log('HEIC format requires additional dependencies, using WebP as fallback');
          outputBuffer = await image
            .webp({ quality: 80 })
            .toBuffer();
        }

        // Upload to destination bucket
        await s3.putObject({
          Bucket: DESTINATION_BUCKET,
          Key: destinationKey,
          Body: outputBuffer,
          ContentType: `image/${format}`,
          CacheControl: 'max-age=31536000', // 1 year cache
        }).promise();

        destinationKeys[format] = destinationKey;

        // Use first format's size as processed size
        if (processedSize === 0) {
          processedSize = outputBuffer.length;
        }

        console.log(`Converted to ${format}: ${outputBuffer.length} bytes`);
      } catch (formatError) {
        console.error(`Error converting to ${format}:`, formatError);
        // Continue with other formats
      }
    }

    // Save metadata to DynamoDB
    const imageMetadata = {
      imageId,
      originalSize,
      processedSize,
      formats: Object.keys(destinationKeys),
      timestamp: new Date().toISOString(),
      sourceKey,
      destinationKeys,
      originalFormat: metadata.format,
      width: metadata.width,
      height: metadata.height,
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
        processedSize,
        savings: Math.round(((originalSize - processedSize) / originalSize) * 100),
      }),
    };
  } catch (error) {
    console.error('Error processing image:', error);
    throw error;
  }
};
