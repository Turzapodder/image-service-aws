import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Button } from './ui/button';
import { Upload, X } from 'lucide-react';
import { ImagePreview } from './ImagePreview';
import { api, ImageMetadata } from '@/services/api';

interface UploadedImage {
    file: File;
    imageId: string;
    uploadProgress: number;
    isUploading: boolean;
    isProcessing: boolean;
    metadata?: ImageMetadata;
}

const SUPPORTED_FORMATS = ['jpg', 'png', 'webp', 'heic'];

export const ImageUploader: React.FC = () => {
    const [images, setImages] = useState<UploadedImage[]>([]);
    const [selectedFormat, setSelectedFormat] = useState<string>('webp');

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const newImages: UploadedImage[] = acceptedFiles.map((file) => ({
            file,
            imageId: '',
            uploadProgress: 0,
            isUploading: false,
            isProcessing: false,
        }));

        setImages((prev) => [...prev, ...newImages]);

        // Process each file
        for (let i = 0; i < acceptedFiles.length; i++) {
            const file = acceptedFiles[i];
            const imageIndex = images.length + i;

            try {
                // Update status to uploading
                setImages((prev) => {
                    const updated = [...prev];
                    updated[imageIndex] = { ...updated[imageIndex], isUploading: true };
                    return updated;
                });

                // Get presigned URL
                const { uploadUrl, imageId } = await api.getPresignedUrl(
                    file.name,
                    file.type
                );

                // Update with imageId
                setImages((prev) => {
                    const updated = [...prev];
                    updated[imageIndex] = { ...updated[imageIndex], imageId };
                    return updated;
                });

                // Upload to S3
                await api.uploadToS3(uploadUrl, file, (progress) => {
                    setImages((prev) => {
                        const updated = [...prev];
                        updated[imageIndex] = { ...updated[imageIndex], uploadProgress: progress };
                        return updated;
                    });
                });

                // Update status to processing
                setImages((prev) => {
                    const updated = [...prev];
                    updated[imageIndex] = {
                        ...updated[imageIndex],
                        isUploading: false,
                        isProcessing: true,
                    };
                    return updated;
                });

                // Poll for metadata (Lambda processing)
                pollForMetadata(imageId, imageIndex);
            } catch (error) {
                console.error('Upload failed:', error);
                // Handle error - could add error state to UploadedImage
            }
        }
    }, [images.length]);

    const pollForMetadata = async (imageId: string, imageIndex: number) => {
        const maxAttempts = 30; // 30 seconds max
        let attempts = 0;

        const poll = setInterval(async () => {
            attempts++;
            try {
                const metadata = await api.getImageMetadata(imageId);

                // Update with metadata
                setImages((prev) => {
                    const updated = [...prev];
                    updated[imageIndex] = {
                        ...updated[imageIndex],
                        isProcessing: false,
                        metadata,
                    };
                    return updated;
                });

                clearInterval(poll);
            } catch (error) {
                if (attempts >= maxAttempts) {
                    console.error('Metadata polling timeout');
                    clearInterval(poll);
                    setImages((prev) => {
                        const updated = [...prev];
                        updated[imageIndex] = {
                            ...updated[imageIndex],
                            isProcessing: false,
                        };
                        return updated;
                    });
                }
            }
        }, 1000);
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'image/*': ['.jpg', '.jpeg', '.png', '.webp', '.heic'],
        },
        multiple: true,
    });



    const clearAll = () => {
        setImages([]);
    };

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Image Processing & Conversion</CardTitle>
                    <CardDescription>
                        Upload images for automatic compression and format conversion. Supports batch processing.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div
                        {...getRootProps()}
                        className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${isDragActive
                            ? 'border-primary bg-primary/5'
                            : 'border-muted-foreground/25 hover:border-primary/50'
                            }`}
                    >
                        <input {...getInputProps()} />
                        <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                        {isDragActive ? (
                            <p className="text-lg font-medium">Drop images here...</p>
                        ) : (
                            <>
                                <p className="text-lg font-medium mb-2">
                                    Drag & drop images here, or click to select
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    Supports JPG, PNG, WebP, and HEIC formats
                                </p>
                            </>
                        )}
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex-1">
                            <label className="text-sm font-medium mb-2 block">
                                Convert to Format
                            </label>
                            <Select value={selectedFormat} onValueChange={setSelectedFormat}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {SUPPORTED_FORMATS.map((format) => (
                                        <SelectItem key={format} value={format}>
                                            {format.toUpperCase()}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {images.length > 0 && (
                            <Button
                                variant="outline"
                                onClick={clearAll}
                                className="mt-7"
                            >
                                <X className="w-4 h-4 mr-2" />
                                Clear All
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>

            {images.length > 0 && (
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-semibold">
                            Processing {images.length} {images.length === 1 ? 'Image' : 'Images'}
                        </h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {images.map((image, index) => (
                            <ImagePreview
                                key={`${image.file.name}-${index}`}
                                file={image.file}
                                imageId={image.imageId}
                                uploadProgress={image.uploadProgress}
                                isUploading={image.isUploading}
                                isProcessing={image.isProcessing}
                                metadata={image.metadata}
                                selectedFormat={selectedFormat}
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
