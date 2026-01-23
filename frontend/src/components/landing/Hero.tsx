import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "../ui/button";
import { Link } from "react-scroll";

export function Hero() {
    return (
        <div className="relative overflow-hidden bg-background pt-20 md:pt-32 pb-20">
            <div className="absolute inset-0 -z-10">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-gradient-to-r from-blue-100/50 to-purple-100/50 rounded-full blur-3xl opacity-50 animate-pulse" />
            </div>

            <div className="container px-4 text-center mx-auto ">
                <div className="inline-flex items-center rounded-full border px-4 py-1.5 text-sm font-medium text-foreground mb-8 bg-yellow-50 border-yellow-200">
                    <Sparkles className="mr-2 h-4 w-4 text-yellow-500 fill-yellow-500" />
                    New: AI-Powered Compression
                </div>

                <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight mb-6 text-balance leading-tight">
                    Share. No Strings. <br />
                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
                        Create. Compress. Convert.
                    </span>
                </h1>

                <p className="max-w-2xl mx-auto text-lg md:text-xl text-muted-foreground mb-10 text-balance">
                    The ultimate image processing tool for modern creators. Compress images intelligently, convert formats instantly, and share securely. No login required.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <Link to="upload-section" smooth={true} duration={500} offset={-100}>
                        <Button size="lg" className="rounded-full h-12 px-8 text-base bg-gradient-to-r from-blue-600 to-purple-600 hover:opacity-90 transition-opacity shadow-lg">
                            Start Creating <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    </Link>
                    <Button variant="outline" size="lg" className="rounded-full h-12 px-8 text-base hover:bg-muted">
                        Learn More
                    </Button>
                </div>
            </div>
        </div>
    );
}
