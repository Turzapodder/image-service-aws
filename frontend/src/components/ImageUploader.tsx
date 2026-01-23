import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Upload, X, Loader2, Package, Image as ImageIcon, FileType } from 'lucide-react';
import { ImageResultCard } from './ImageResultCard';
import { api, ImageMetadata } from '@/services/api';
import JSZip from 'jszip';

interface UploadedImage {
    file: File;
    imageId: string;
    uploadProgress: number;
    isUploading: boolean;
    isProcessing: boolean;
    metadata?: ImageMetadata;
    error?: string;
}

const SUPPORTED_FORMATS = ['jpg', 'png', 'webp'];


const UploadZone = ({
    rootProps,
    inputProps,
    isDragActive
}: {
    rootProps: any;
    inputProps: any;
    isDragActive: boolean;
}) => (
    <div
        {...rootProps}
        className={`border-2 border-dashed rounded-xl p-16 text-center cursor-pointer transition-all duration-200 ${isDragActive
            ? 'border-primary bg-primary/5 scale-[1.01]'
            : 'border-muted-foreground/20 hover:border-primary/50 hover:bg-muted/30'
            }`}
    >
        <input {...inputProps} />
        <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <Upload className="w-10 h-10 text-blue-600" />
        </div>
        {isDragActive ? (
            <p className="text-xl font-medium text-foreground">Drop images here immediately...</p>
        ) : (
            <>
                <p className="text-xl font-semibold mb-2 text-foreground">
                    Click or drag images to upload
                </p>
                <p className="text-muted-foreground max-w-sm mx-auto">
                    Supports high-res JPG, PNG, WebP, and HEIC files up to 50MB.
                </p>
            </>
        )}
    </div>
);

export const ImageUploader: React.FC = () => {
    const [images, setImages] = useState<UploadedImage[]>([]);
    const [selectedFormat, setSelectedFormat] = useState<string>('jpg');
    const [isDownloadingAll, setIsDownloadingAll] = useState(false);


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
                setImages((prev) => {
                    const updated = [...prev];
                    updated[imageIndex] = {
                        ...updated[imageIndex],
                        isUploading: false,
                        isProcessing: false,
                        error: 'Upload failed. Please try again.',
                    };
                    return updated;
                });
            }
        }
    }, [images.length]);

    const pollForMetadata = async (imageId: string, imageIndex: number) => {
        const maxAttempts = 60;
        let attempts = 0;

        const poll = setInterval(async () => {
            attempts++;
            try {
                const metadata = await api.getImageMetadata(imageId);

                setImages((prev) => {
                    const updated = [...prev];
                    updated[imageIndex] = {
                        ...updated[imageIndex],
                        isProcessing: false,
                        metadata,
                        error: undefined,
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
                            error: 'Processing timeout. Click retry to check again.',
                        };
                        return updated;
                    });
                }
            }
        }, 1000);
    };

    const retryProcessing = async (imageId: string, imageIndex: number) => {
        setImages((prev) => {
            const updated = [...prev];
            updated[imageIndex] = {
                ...updated[imageIndex],
                isProcessing: true,
                error: undefined,
            };
            return updated;
        });
        pollForMetadata(imageId, imageIndex);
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

    const completedImages = images.filter((img) => img.metadata);

    const downloadAllAsZip = async () => {
        if (completedImages.length === 0) return;

        setIsDownloadingAll(true);

        try {
            const zip = new JSZip();
            const folder = zip.folder('processed-images');
            let addedCount = 0;

            console.log(`Starting ZIP generation for ${completedImages.length} images...`);

            for (const image of completedImages) {
                // Try to get the selected format, fallback to the first available one
                let formatToUse = selectedFormat;
                if (!image.metadata?.destinationKeys[selectedFormat]) {
                    formatToUse = Object.keys(image.metadata?.destinationKeys || {})[0] || '';
                }

                if (formatToUse && image.metadata?.destinationKeys[formatToUse]) {
                    const key = image.metadata.destinationKeys[formatToUse];
                    const url = api.getCloudFrontUrl(key);

                    console.log(`Fetching image for ZIP: ${url} (Format: ${formatToUse})`);

                    try {
                        const response = await fetch(url, {
                            mode: 'cors',
                            cache: 'no-cache'
                        });

                        if (!response.ok) {
                            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                        }

                        const blob = await response.blob();

                        // Ensure filename is unique within ZIP if multiple formats or similar names
                        const filename = image.file.name.replace(/\.[^/.]+$/, `.${formatToUse}`);
                        folder?.file(filename, blob);
                        addedCount++;

                        console.log(`Added to ZIP: ${filename}`);
                    } catch (err: any) {
                        console.error(`Failed to download ${image.file.name} for ZIP:`, err);

                        // Check for common CORS/Network issues
                        if (err.message === 'Failed to fetch' || err.name === 'TypeError') {
                            console.warn('CORS or Network error detected. Ensure S3 bucket has CORS enabled.');
                        }
                    }
                }
            }

            if (addedCount === 0) {
                alert('No images could be downloaded. This is likely due to CORS restrictions on the S3 bucket. Please follow the instructions to enable CORS.');
                return;
            }

            console.log(`Generating ZIP with ${addedCount} files...`);
            const content = await zip.generateAsync({ type: 'blob' });
            const downloadUrl = URL.createObjectURL(content);
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.download = `processed-images-${selectedFormat}-${new Date().getTime()}.zip`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(downloadUrl);
        } catch (error) {
            console.error('Failed to create ZIP:', error);
            alert('Failed to generate ZIP file. Please try downloading images individually.');
        } finally {
            setIsDownloadingAll(false);
        }
    };



    return (
        <div className="w-full max-w-6xl mx-auto space-y-12">

            <Tabs defaultValue="optimize" className="w-full">
                <div className="flex flex-col items-center mb-8">
                    <TabsList className="grid w-full max-w-md grid-cols-2 h-14 p-1 bg-muted/50 backdrop-blur-sm rounded-full">
                        <TabsTrigger value="optimize" className="rounded-full h-full text-base">
                            <ImageIcon className="w-4 h-4 mr-2" /> Optimize Images
                        </TabsTrigger>
                        <TabsTrigger value="convert" className="rounded-full h-full text-base">
                            <FileType className="w-4 h-4 mr-2" /> Convert Format
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="optimize" className="space-y-6 focus-visible:outline-none">
                    <Card className="border-none shadow-xl bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/40">
                        <CardHeader className="text-center pb-2">
                            <CardTitle className="text-2xl">Smart Image Optimization</CardTitle>
                            <CardDescription>Reduce file size by up to 80% without visible quality loss</CardDescription>
                        </CardHeader>
                        <CardContent className="p-6 md:p-10">
                            <UploadZone
                                rootProps={getRootProps()}
                                inputProps={getInputProps()}
                                isDragActive={isDragActive}
                            />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="convert" className="space-y-6 focus-visible:outline-none">
                    <Card className="border-none shadow-xl bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/40">
                        <CardHeader className="text-center pb-2">
                            <CardTitle className="text-2xl">Universal Format Converter</CardTitle>
                            <CardDescription>Convert your images to modern web formats instantly</CardDescription>
                        </CardHeader>
                        <CardContent className="p-6 md:p-10">
                            <div className="flex flex-col gap-6">
                                <div className="max-w-md mx-auto w-full">
                                    <label className="text-sm font-medium mb-2 block text-center">
                                        Target Output Format
                                    </label>
                                    <Select value={selectedFormat} onValueChange={setSelectedFormat}>
                                        <SelectTrigger className="h-12 text-base">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {SUPPORTED_FORMATS.map((format) => (
                                                <SelectItem key={format} value={format}>
                                                    Convert to {format.toUpperCase()}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <UploadZone
                                    rootProps={getRootProps()}
                                    inputProps={getInputProps()}
                                    isDragActive={isDragActive}
                                />
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Actions & Results Area */}
            {(images.length > 0) && (
                <div className="space-y-6 animate-in slide-in-from-bottom-10 fade-in duration-500">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-muted/30 border">
                        <div className="flex items-center gap-4">
                            <div className="flex flex-col">
                                <h2 className="text-xl font-semibold">
                                    Your Files
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    {completedImages.length} of {images.length} processed
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <Select value={selectedFormat} onValueChange={setSelectedFormat}>
                                <SelectTrigger className="w-[180px] bg-background">
                                    <SelectValue placeholder="Download Format" />
                                </SelectTrigger>
                                <SelectContent>
                                    {SUPPORTED_FORMATS.map((format) => (
                                        <SelectItem key={format} value={format}>
                                            Download as {format.toUpperCase()}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            {completedImages.length > 1 && (
                                <Button
                                    onClick={downloadAllAsZip}
                                    disabled={isDownloadingAll}
                                    className="bg-foreground text-background hover:bg-foreground/90"
                                >
                                    {isDownloadingAll ? (
                                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                    ) : (
                                        <Package className="w-4 h-4 mr-2" />
                                    )}
                                    Download All ZIP
                                </Button>
                            )}
                            <Button
                                variant="ghost"
                                onClick={clearAll}
                                className="text-muted-foreground hover:text-destructive"
                            >
                                <X className="w-4 h-4 mr-2" />
                                Clear
                            </Button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {images.map((image, index) => (
                            <ImageResultCard
                                key={`${image.file.name}-${index}`}
                                file={image.file}
                                imageId={image.imageId}
                                uploadProgress={image.uploadProgress}
                                isUploading={image.isUploading}
                                isProcessing={image.isProcessing}
                                metadata={image.metadata}
                                selectedFormat={selectedFormat}
                                error={image.error}
                                onRetry={() => retryProcessing(image.imageId, index)}
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
