const AWS = require('aws-sdk');
const Jimp = require('jimp');

const s3 = new AWS.S3();
const dynamodb = new AWS.DynamoDB.DocumentClient();

const DESTINATION_BUCKET = process.env.S3_DESTINATION_BUCKET;
const DYNAMODB_TABLE = process.env.DYNAMODB_TABLE;

// Supported output formats (jimp supports jpg, png, bmp, gif)
const FORMATS = ['jpg', 'png'];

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

    // Load image with Jimp
    const image = await Jimp.read(s3Object.Body);
    const width = image.getWidth();
    const height = image.getHeight();

    // Compress and convert to all formats
    const destinationKeys = {};
    let processedSize = 0;

    for (const format of FORMATS) {
      try {
        const destinationKey = `processed/${imageId}/${filenameWithoutExt}.${format}`;

        // Clone image for each format
        const clonedImage = image.clone();

        // Set quality and get buffer
        let outputBuffer;
        let mimeType;

        if (format === 'jpg') {
          clonedImage.quality(80);
          mimeType = Jimp.MIME_JPEG;
          outputBuffer = await clonedImage.getBufferAsync(Jimp.MIME_JPEG);
        } else if (format === 'png') {
          mimeType = Jimp.MIME_PNG;
          outputBuffer = await clonedImage.getBufferAsync(Jimp.MIME_PNG);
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
        processedSize,
        savings: Math.round(((originalSize - processedSize) / originalSize) * 100),
      }),
    };
  } catch (error) {
    console.error('Error processing image:', error);
    throw error;
  }
};
