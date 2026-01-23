import { Shield, Zap, RefreshCw, Layers } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

const features = [
    {
        icon: Zap,
        title: "Lightning Fast",
        description: "Powered by AWS Lambda for sub-second processing speeds regardless of file size.",
        color: "text-yellow-500",
        bg: "bg-yellow-500/10",
    },
    {
        icon: Shield,
        title: "Secure & Private",
        description: "Your files are automatically deleted after 24 hours. We never share your data.",
        color: "text-green-500",
        bg: "bg-green-500/10",
    },
    {
        icon: RefreshCw,
        title: "Universal Convert",
        description: "Convert between JPG, PNG, WebP, and HEIC formats with zero quality loss.",
        color: "text-blue-500",
        bg: "bg-blue-500/10",
    },
    {
        icon: Layers,
        title: "Batch Processing",
        description: "Upload 100+ images at once. Download individually or as a neat ZIP package.",
        color: "text-purple-500",
        bg: "bg-purple-500/10",
    },
];

export function Features() {
    return (
        <section className="py-20 bg-muted/30">
            <div className="container px-4 mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {features.map((feature, index) => (
                        <Card key={index} className="border shadow-sm bg-background hover:shadow-md transition-shadow">
                            <CardHeader>
                                <div className={`w-12 h-12 rounded-lg ${feature.bg} flex items-center justify-center mb-4`}>
                                    <feature.icon className={`w-6 h-6 ${feature.color}`} />
                                </div>
                                <CardTitle className="text-xl font-bold">{feature.title}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-muted-foreground leading-relaxed text-sm">
                                    {feature.description}
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </section>
    );
}
