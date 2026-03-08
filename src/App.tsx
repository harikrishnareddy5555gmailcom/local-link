import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/contexts/AuthContext";
import { LocationProvider } from "@/contexts/LocationContext";
import { CartProvider } from "@/contexts/CartContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import DashboardLayout from "@/components/DashboardLayout";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import BrowsePage from "./pages/BrowsePage";
import CartPage from "./pages/CartPage";
import OrdersPage from "./pages/OrdersPage";
import OrderTrackingPage from "./pages/OrderTrackingPage";
import BusinessDashboard from "./pages/BusinessDashboard";
import DeliveryDashboard from "./pages/DeliveryDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import NotificationsPage from "./pages/NotificationsPage";
import NotFound from "./pages/NotFound";
import ProfilePage from "./pages/ProfilePage";
import ShopDetailPage from "./pages/ShopDetailPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";

const queryClient = new QueryClient();

function ProtectedWithLayout({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <DashboardLayout>{children}</DashboardLayout>
    </ProtectedRoute>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="geoserve-theme">
    <TooltipProvider>
      <AuthProvider>
        <LocationProvider>
          <CartProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/browse" element={<ProtectedWithLayout><BrowsePage /></ProtectedWithLayout>} />
                <Route path="/shop/:shopId" element={<ProtectedWithLayout><ShopDetailPage /></ProtectedWithLayout>} />
                <Route path="/cart" element={<ProtectedWithLayout><CartPage /></ProtectedWithLayout>} />
                <Route path="/orders" element={<ProtectedWithLayout><OrdersPage /></ProtectedWithLayout>} />
                <Route path="/orders/:orderId" element={<ProtectedWithLayout><OrderTrackingPage /></ProtectedWithLayout>} />
                <Route path="/notifications" element={<ProtectedWithLayout><NotificationsPage /></ProtectedWithLayout>} />
                <Route path="/profile" element={<ProtectedWithLayout><ProfilePage /></ProtectedWithLayout>} />
                <Route path="/business" element={<ProtectedWithLayout allowedRoles={['business_owner', 'admin']}><BusinessDashboard /></ProtectedWithLayout>} />
                <Route path="/delivery" element={<ProtectedWithLayout allowedRoles={['delivery_agent', 'admin']}><DeliveryDashboard /></ProtectedWithLayout>} />
                <Route path="/admin" element={<ProtectedWithLayout allowedRoles={['admin']}><AdminDashboard /></ProtectedWithLayout>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </CartProvider>
        </LocationProvider>
      </AuthProvider>
    </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
