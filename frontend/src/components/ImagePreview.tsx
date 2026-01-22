import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Download, CheckCircle2, Loader2, Image as ImageIcon } from 'lucide-react';
import { formatBytes, calculateSavings } from '@/lib/utils';
import { api, ImageMetadata } from '@/services/api';

interface ImagePreviewProps {
    file: File;
    imageId: string;
    uploadProgress: number;
    isUploading: boolean;
    isProcessing: boolean;
    metadata?: ImageMetadata;
    selectedFormat: string;
}

export const ImagePreview: React.FC<ImagePreviewProps> = ({
    file,
    uploadProgress,
    isUploading,
    isProcessing,
    metadata,
    selectedFormat,
}) => {
    const [previewUrl] = useState(() => URL.createObjectURL(file));

    const savings = metadata
        ? calculateSavings(metadata.originalSize, metadata.processedSize)
        : 0;

    const getDownloadUrl = () => {
        if (!metadata || !metadata.destinationKeys[selectedFormat]) return '';
        return api.getCloudFrontUrl(metadata.destinationKeys[selectedFormat]);
    };

    const getStatusBadge = () => {
        if (isUploading) {
            return <Badge variant="secondary"><Loader2 className="w-3 h-3 mr-1 animate-spin" />Uploading</Badge>;
        }
        if (isProcessing) {
            return <Badge variant="secondary"><Loader2 className="w-3 h-3 mr-1 animate-spin" />Processing</Badge>;
        }
        if (metadata) {
            return <Badge variant="default"><CheckCircle2 className="w-3 h-3 mr-1" />Completed</Badge>;
        }
        return <Badge variant="outline">Pending</Badge>;
    };

    return (
        <Card className="overflow-hidden">
            <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                        <ImageIcon className="w-5 h-5 text-primary flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                            <CardTitle className="text-sm truncate">{file.name}</CardTitle>
                            <CardDescription className="text-xs">
                                Original: {formatBytes(file.size)}
                            </CardDescription>
                        </div>
                    </div>
                    {getStatusBadge()}
                </div>
            </CardHeader>
            <CardContent className="space-y-3">
                <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
                    <img
                        src={previewUrl}
                        alt={file.name}
                        className="w-full h-full object-cover"
                    />
                </div>

                {isUploading && (
                    <div className="space-y-1">
                        <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Uploading...</span>
                            <span>{uploadProgress}%</span>
                        </div>
                        <Progress value={uploadProgress} />
                    </div>
                )}

                {metadata && (
                    <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="space-y-1">
                                <p className="text-muted-foreground">Compressed Size</p>
                                <p className="font-semibold">{formatBytes(metadata.processedSize)}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-muted-foreground">Savings</p>
                                <p className="font-semibold text-green-600">{savings}%</p>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">Available Formats</p>
                            <div className="flex flex-wrap gap-1">
                                {metadata.formats.map((format) => (
                                    <Badge key={format} variant="outline" className="text-xs">
                                        {format.toUpperCase()}
                                    </Badge>
                                ))}
                            </div>
                        </div>

                        {getDownloadUrl() && (
                            <Button
                                size="sm"
                                className="w-full"
                                onClick={() => window.open(getDownloadUrl(), '_blank')}
                            >
                                <Download className="w-4 h-4 mr-2" />
                                Download {selectedFormat.toUpperCase()}
                            </Button>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
