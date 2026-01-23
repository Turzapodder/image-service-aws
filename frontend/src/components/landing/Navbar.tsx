export function Navbar() {
    return (
        <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
            <div className="container flex h-16 items-center justify-between px-4 md:px-8">
                <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white">
                        P
                    </div>
                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
                        PixelPerfect
                    </span>
                </div>
                <div className="flex items-center gap-8">
                    <a
                        href="#"
                        className="text-sm font-medium text-foreground hover:text-primary transition-colors border-b-2 border-foreground pb-1"
                    >
                        Home
                    </a>
                    <a
                        href="#"
                        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                        Product
                    </a>
                    <a
                        href="#"
                        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                        Resources
                    </a>
                </div>
            </div>
        </nav>
    );
}
