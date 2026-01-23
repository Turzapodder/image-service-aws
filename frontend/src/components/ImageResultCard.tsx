import React, { useState } from 'react';
import { Card, CardContent } from './ui/card';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import {
    Download,
    CheckCircle2,
    Loader2,
    AlertCircle,
    MoreVertical,
    Expand,
    FileImage
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from './ui/dropdown-menu';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "./ui/dialog"
import { formatBytes, calculateSavings } from '@/lib/utils';
import { api, ImageMetadata } from '@/services/api';

interface ImageResultCardProps {
    file: File;
    imageId: string;
    uploadProgress: number;
    isUploading: boolean;
    isProcessing: boolean;
    metadata?: ImageMetadata;
    selectedFormat: string;
    error?: string;
    onRetry?: () => void;
}

export const ImageResultCard: React.FC<ImageResultCardProps> = ({
    file,
    uploadProgress,
    isUploading,
    isProcessing,
    metadata,
    selectedFormat,
    error,
    onRetry,
}) => {
    const [previewUrl] = useState(() => URL.createObjectURL(file));
    const [isDownloading, setIsDownloading] = useState<string | null>(null);
    const [showDetails, setShowDetails] = useState(false);

    const savings = metadata
        ? calculateSavings(metadata.originalSize, metadata.processedSize)
        : 0;

    const getDownloadUrl = (format: string) => {
        if (!metadata || !metadata.destinationKeys[format]) return '';
        return api.getCloudFrontUrl(metadata.destinationKeys[format]);
    };

    const handleDownload = async (format: string) => {
        const url = getDownloadUrl(format);
        if (!url) return;

        setIsDownloading(format);
        try {
            const response = await fetch(url);
            const blob = await response.blob();
            const downloadUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.download = file.name.replace(/\.[^/.]+$/, `.${format}`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(downloadUrl);
        } catch (err) {
            console.error('Download failed:', err);
            window.open(url, '_blank');
        } finally {
            setIsDownloading(null);
        }
    };

    const getStatusBadge = () => {
        if (isUploading) return <Badge variant="secondary" className="h-5"><Loader2 className="w-3 h-3 mr-1 animate-spin" /> Uploading</Badge>;
        if (isProcessing) return <Badge variant="secondary" className="h-5"><Loader2 className="w-3 h-3 mr-1 animate-spin" /> Processing</Badge>;
        if (error) return <Badge variant="destructive" className="h-5"><AlertCircle className="w-3 h-3 mr-1" /> Error</Badge>;
        if (metadata) return <Badge variant="default" className="bg-green-600 hover:bg-green-700 h-5"><CheckCircle2 className="w-3 h-3 mr-1" /> Ready</Badge>;
        return <Badge variant="outline" className="h-5">Pending</Badge>;
    };

    return (
        <Card className="overflow-hidden border group hover:shadow-md transition-all duration-300">
            <CardContent className="p-0">
                <div className="flex items-center p-3 gap-3">
                    {/* Thumbnail */}
                    <Dialog>
                        <DialogTrigger asChild>
                            <div className="relative w-16 h-16 rounded-md overflow-hidden bg-muted flex-shrink-0 cursor-pointer hover:opacity-90 transition-opacity">
                                <img src={previewUrl} alt={file.name} className="w-full h-full object-cover" />
                            </div>
                        </DialogTrigger>
                        <DialogContent className="max-w-3xl w-full p-0 overflow-hidden border-none bg-transparent shadow-none">
                            <img src={previewUrl} alt={file.name} className="w-full h-auto rounded-lg" />
                        </DialogContent>
                    </Dialog>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                            <h4 className="font-medium text-sm truncate pr-2" title={file.name}>{file.name}</h4>
                            <div className="flex-shrink-0">
                                {getStatusBadge()}
                            </div>
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">
                            {formatBytes(file.size)} • {file.type.split('/')[1].toUpperCase()}
                        </p>

                        {/* Progress or Actions */}
                        {(isUploading || isProcessing) && (
                            <div className="w-full">
                                <Progress value={isUploading ? uploadProgress : undefined} className="h-1.5" />
                            </div>
                        )}

                        {error && (
                            <div className="flex items-center gap-2 mt-1">
                                {onRetry && (
                                    <Button size="sm" variant="ghost" className="h-6 px-2 text-xs text-destructive hover:text-destructive/90" onClick={onRetry}>
                                        Retry
                                    </Button>
                                )}
                            </div>
                        )}

                        {metadata && (
                            <div className="flex items-center gap-2 text-xs">
                                <span className="text-green-600 font-medium">Saved {savings}%</span>
                                <span className="text-muted-foreground">•</span>
                                <span className="text-muted-foreground">{formatBytes(metadata.processedSize)}</span>
                            </div>
                        )}
                    </div>

                    {/* Menu */}
                    <div className="flex-shrink-0 self-center">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                    <MoreVertical className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                            <Expand className="mr-2 h-4 w-4" /> Preview
                                        </DropdownMenuItem>
                                    </DialogTrigger>
                                    <DialogContent className="max-w-3xl w-full p-0 overflow-hidden border-none bg-transparent shadow-none">
                                        <img src={previewUrl} alt={file.name} className="w-full h-auto rounded-lg" />
                                    </DialogContent>
                                </Dialog>

                                {metadata && (
                                    <>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuLabel className="text-xs text-muted-foreground">Download As</DropdownMenuLabel>
                                        {metadata.formats.map(format => (
                                            <DropdownMenuItem
                                                key={format}
                                                onClick={() => handleDownload(format)}
                                                disabled={isDownloading === format}
                                                className={selectedFormat === format ? "font-semibold bg-accent" : ""}
                                            >
                                                <Download className="mr-2 h-4 w-4" />
                                                {format.toUpperCase()}
                                            </DropdownMenuItem>
                                        ))}
                                    </>
                                )}

                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => setShowDetails(true)}>
                                    <FileImage className="mr-2 h-4 w-4" /> Details
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </CardContent>

            {/* Details Dialog */}
            <Dialog open={showDetails} onOpenChange={setShowDetails}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Image Details</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="text-muted-foreground">File Name</p>
                                <p className="font-medium truncate">{file.name}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Original Type</p>
                                <p className="font-medium">{file.type}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Original Size</p>
                                <p className="font-medium">{formatBytes(file.size)}</p>
                            </div>
                            {metadata && (
                                <>
                                    <div>
                                        <p className="text-muted-foreground">Processed Size</p>
                                        <p className="font-medium">{formatBytes(metadata.processedSize)}</p>
                                    </div>
                                    <div>
                                        <p className="text-muted-foreground">Compression Ratio</p>
                                        <p className="font-medium text-green-600">{savings}% Reduction</p>
                                    </div>
                                    <div>
                                        <p className="text-muted-foreground">Resolution</p>
                                        <p className="font-medium">{metadata.dimensions?.width} x {metadata.dimensions?.height} px</p>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </Card>
    );
};
