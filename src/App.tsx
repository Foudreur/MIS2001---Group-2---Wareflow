import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { AppProvider } from "./contexts/GlobalState";
import { useEffect } from "react";
import { initializeDatabase } from "./lib/db";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import StoreLayout from "./pages/StoreLayout";
import Cashier from "./pages/Cashier";
import Settings from "./pages/Settings";
import HR from "./pages/HR";
import Accounting from "./pages/Accounting";
import Delivery from "./pages/Delivery";
import Analytics from "./pages/Analytics";
import StockAlerts from "./pages/StockAlerts";
import ProductDetail from "./pages/ProductDetail";
import QRCameraScan from "./pages/QRCameraScan";
import WareflowLayout from "./components/WareflowLayout";
import NotFound from "./pages/NotFound";
import ErrorBoundary from "./components/ErrorBoundary";
import Reports from "./pages/Reports";
import Users from "./pages/Users";

const queryClient = new QueryClient();

const DatabaseInitializer = () => {
  useEffect(() => {
    initializeDatabase().catch(console.error);
  }, []);
  return null;
};

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
};

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppProvider>
          <TooltipProvider>
            <DatabaseInitializer />
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route element={<ProtectedRoute><WareflowLayout /></ProtectedRoute>}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/cashier" element={<Cashier />} />
                  <Route path="/inventory" element={<Inventory />} />
                  <Route path="/store-layout" element={<StoreLayout />} />
                  <Route path="/hr" element={<HR />} />
                  <Route path="/accounting" element={<Accounting />} />
                  <Route path="/deliveries" element={<Delivery />} />
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/alerts" element={<StockAlerts />} />
                  <Route path="/product/:id" element={<ProductDetail />} />
                  <Route path="/scan" element={<QRCameraScan />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/users" element={<Users />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </AppProvider>
      </AuthProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
