const testimonials = [
    {
        quote: "Mac intel-c peering is non-res video taxonomies needs is occasion. The right with more users talking about.",
        author: "Rossand Jackson",
        role: "CEO",
        avatar: "RJ"
    },
    {
        quote: "I wasare excited to compress image versions, discontinued for speedily and accuracy. Screencast images are.",
        author: "Judy Zera",
        role: "@roseandjackson",
        avatar: "JZ"
    },
    {
        quote: "Users displays insurers one look of you. Emmersive best response to your company.",
        author: "Soana Brolam",
        role: "@roseandjackson",
        avatar: "SB"
    },
];

export function Testimonials() {
    return (
        <section className="py-20 bg-background">
            <div className="container px-4 mx-auto">
                <div className="text-center mb-16">
                    <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
                        What Users Say
                    </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
                    {testimonials.map((testimonial, index) => (
                        <div
                            key={index}
                            className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow"
                        >
                            <p className="text-slate-600 mb-6 leading-relaxed text-sm">
                                "{testimonial.quote}"
                            </p>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white font-semibold text-sm">
                                    {testimonial.avatar}
                                </div>
                                <div>
                                    <p className="font-semibold text-sm">{testimonial.author}</p>
                                    <p className="text-slate-500 text-xs">{testimonial.role}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
