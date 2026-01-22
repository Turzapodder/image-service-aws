import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ImageUploader } from './components/ImageUploader';
import './index.css';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
              Image Processing Platform
            </h1>
            <p className="text-muted-foreground">
              Serverless image compression and conversion powered by AWS
            </p>
          </div>
          <ImageUploader />
        </div>
      </div>
    </QueryClientProvider>
  );
}

export default App;
