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
    FileImage,
    Link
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

    const handleCopyUrl = async () => {
        const url = getDownloadUrl(selectedFormat) || getDownloadUrl(metadata?.formats[0] || '');
        if (!url) return;

        try {
            await navigator.clipboard.writeText(url);
            // We could add a toast here if available, but for now we'll just use the UI feedback
        } catch (err) {
            console.error('Failed to copy URL:', err);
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
        <Card className="overflow-hidden border group hover:shadow-lg transition-all duration-300 flex flex-col h-full bg-card">
            {/* Image Header */}
            <div className="relative aspect-video w-full bg-muted overflow-hidden group-hover:opacity-95 transition-opacity">
                <Dialog>
                    <DialogTrigger asChild>
                        <img
                            src={previewUrl}
                            alt={file.name}
                            className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-500"
                        />
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl w-full p-0 overflow-hidden border-none bg-transparent shadow-none">
                        <img src={previewUrl} alt={file.name} className="w-full h-auto rounded-lg" />
                    </DialogContent>
                </Dialog>

                <div className="absolute top-2 right-2 flex gap-2">
                    {getStatusBadge()}
                </div>

                {metadata && (
                    <div className="absolute bottom-2 left-2">
                        <Badge variant="secondary" className="bg-background/80 backdrop-blur-sm text-green-600 font-semibold shadow-sm">
                            Saved {savings}%
                        </Badge>
                    </div>
                )}
            </div>

            <CardContent className="p-4 flex flex-col flex-1">
                <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="min-w-0 flex-1">
                        <h4 className="font-semibold text-sm truncate" title={file.name}>
                            {file.name}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {formatBytes(file.size)} • {file.type.split('/')[1].toUpperCase()}
                        </p>
                    </div>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 -mr-2">
                                <MoreVertical className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={handleCopyUrl} disabled={!metadata}>
                                <Link className="mr-2 h-4 w-4" /> Copy Direct URL
                            </DropdownMenuItem>
                            <Dialog>
                                <DialogTrigger asChild>
                                    <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                        <Expand className="mr-2 h-4 w-4" /> View Fullscreen
                                    </DropdownMenuItem>
                                </DialogTrigger>
                                <DialogContent className="max-w-4xl w-full p-0 overflow-hidden border-none bg-transparent shadow-none">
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

                {/* Status Section */}
                <div className="mt-auto">
                    {(isUploading || isProcessing) && (
                        <div className="space-y-2 mb-2">
                            <div className="flex justify-between text-[10px] text-muted-foreground">
                                <span>{isUploading ? 'Uploading...' : 'Processing...'}</span>
                                {isUploading && <span>{uploadProgress}%</span>}
                            </div>
                            <Progress value={isUploading ? uploadProgress : undefined} className="h-1.5" />
                        </div>
                    )}

                    {metadata && (
                        <div className="flex items-center justify-between text-xs pt-2 border-t">
                            <span className="text-muted-foreground">Optimized</span>
                            <span className="font-medium">{formatBytes(metadata.processedSize)}</span>
                        </div>
                    )}

                    {error && (
                        <div className="flex items-center justify-between pt-2 border-t">
                            <p className="text-[10px] text-destructive truncate flex-1 mr-2">{error}</p>
                            {onRetry && (
                                <Button size="sm" variant="ghost" className="h-6 px-2 text-[10px] text-primary hover:text-primary/90" onClick={onRetry}>
                                    Retry
                                </Button>
                            )}
                        </div>
                    )}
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
