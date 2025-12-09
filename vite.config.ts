import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Dynamically determine the API target based on the host
  const getApiTarget = (port: number) => {
    // In development, use the same host as the frontend
    const host = process.env.HOST || 'localhost';
    return `http://${host}:${port}`;
  };

  return {
    server: {
      host: "0.0.0.0",
      port: 5000, // Fixed port for frontend
      strictPort: true, // Don't try other ports if this is in use
      proxy: {
        // Proxy for stock alerts API (port 3001)
        '/api/send-stock-alert': {
          target: getApiTarget(3001),
          changeOrigin: true,
          secure: false,
        },
        // Proxy for monitoring API (port 3004)
        '/api/monitoring': {
          target: getApiTarget(3004),
          changeOrigin: true,
          secure: false,
          rewrite: (path) => path.replace('/api/monitoring', '/api')
        },
        // General API proxy (port 3006)
        '/api': {
          target: getApiTarget(3006),
          changeOrigin: true,
          secure: false,
        }
      }
    },
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
