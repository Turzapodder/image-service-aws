export function Footer() {
    return (
        <footer className="bg-slate-900 text-white py-16">
            <div className="container px-4 mx-auto">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
                    <div>
                        <h3 className="font-semibold text-lg mb-4">Products</h3>
                        <ul className="space-y-3">
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">Home</a></li>
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">About</a></li>
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">Products</a></li>
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">Contact Us</a></li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="font-semibold text-lg mb-4">Company</h3>
                        <ul className="space-y-3">
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">About Us</a></li>
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">Compression</a></li>
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">Events</a></li>
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">Contact Us</a></li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="font-semibold text-lg mb-4">Resources</h3>
                        <ul className="space-y-3">
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">About Us</a></li>
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">Supports</a></li>
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">Terms of Service</a></li>
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">Privacy Policy</a></li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="font-semibold text-lg mb-4">Legal</h3>
                        <ul className="space-y-3">
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">About Us</a></li>
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">Company</a></li>
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">Terms of Service</a></li>
                            <li><a href="#" className="text-slate-400 hover:text-white transition-colors text-sm">Terms of Condition</a></li>
                        </ul>
                    </div>
                </div>
                <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
                    <p className="text-sm text-slate-400">
                        © 2024 PixelPerfect. All rights reserved.
                    </p>
                    <div className="flex items-center gap-6 text-sm text-slate-400">
                        <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
                        <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
                        <a href="#" className="hover:text-white transition-colors">Contact</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
