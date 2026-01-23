import { Upload, Settings, Download } from "lucide-react";

const steps = [
    {
        icon: Upload,
        number: "1",
        title: "Upload Your Files",
        description: "Upload your image files and other gear of your files.",
    },
    {
        icon: Settings,
        number: "2",
        title: "Intelligent Processing",
        description: "Compress image processing tool in intelligent process tools.",
    },
    {
        icon: Download,
        number: "3",
        title: "Download & Share",
        description: "Download & download and Share and disn compress.",
    },
];

export function HowItWorks() {
    return (
        <section className="py-20 bg-background">
            <div className="container px-4 mx-auto">
                <div className="text-center mb-16">
                    <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
                        How It Works
                    </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
                    {steps.map((step, index) => (
                        <div
                            key={index}
                            className="relative bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl p-8 text-white shadow-xl hover:shadow-2xl transition-shadow"
                        >
                            <div className="flex flex-col items-center text-center space-y-4">
                                <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                    <step.icon className="w-8 h-8" />
                                </div>
                                <h3 className="text-xl font-bold">
                                    {step.number}. {step.title}
                                </h3>
                                <p className="text-white/90 leading-relaxed">
                                    {step.description}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
