import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ImageUploader } from './components/ImageUploader';
import { Hero } from './components/landing/Hero';
import { HowItWorks } from './components/landing/HowItWorks';
import { Features } from './components/landing/Features';
import { Testimonials } from './components/landing/Testimonials';
import { Navbar } from './components/landing/Navbar';
import { Footer } from './components/landing/Footer';
import { Element } from 'react-scroll';
import './index.css';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen flex flex-col bg-background font-sans antialiased">
        <Navbar />
        <main className="flex-1">
          <Hero />
          <HowItWorks />
          <Features />
          <Testimonials />

          <section className="py-24 bg-gradient-to-b from-transparent to-blue-50/50">
            <div className="container px-4 mx-auto">
              <div className="text-center mb-16 space-y-4">
                <h2 className="text-3xl md:text-5xl font-bold tracking-tight">
                  Ready to Optimize?
                </h2>
                <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                  Start compressing and converting your images today. No credit card required.
                </p>
              </div>

              <Element name="upload-section">
                <ImageUploader />
              </Element>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </QueryClientProvider>
  );
}

export default App;
