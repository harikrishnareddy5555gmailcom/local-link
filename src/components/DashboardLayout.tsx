import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth, UserRole } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { supabase } from '@/integrations/supabase/client';
import { useTheme } from 'next-themes';
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { NavLink } from '@/components/NavLink';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  MapPin, Store, ShoppingBag, Package, BarChart3, Truck, Shield, Users, Tag,
  Settings, Bell, LogOut, User, ShoppingCart, Home, Star, Navigation,
  DollarSign, ClipboardList, Heart, Moon, Sun,
} from 'lucide-react';

interface NavItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

const roleNavItems: Record<UserRole, NavItem[]> = {
  customer: [
    { title: 'Browse Shops', url: '/browse', icon: Home },
    { title: 'My Orders', url: '/orders', icon: Package },
    { title: 'Cart', url: '/cart', icon: ShoppingCart },
    { title: 'Notifications', url: '/notifications', icon: Bell },
    { title: 'Profile', url: '/profile', icon: User },
  ],
  business_owner: [
    { title: 'Dashboard', url: '/business', icon: BarChart3 },
    { title: 'Notifications', url: '/notifications', icon: Bell },
    { title: 'Profile', url: '/profile', icon: User },
  ],
  delivery_agent: [
    { title: 'Deliveries', url: '/delivery', icon: Truck },
    { title: 'Notifications', url: '/notifications', icon: Bell },
    { title: 'Profile', url: '/profile', icon: User },
  ],
  admin: [
    { title: 'Admin Panel', url: '/admin', icon: Shield },
    { title: 'Notifications', url: '/notifications', icon: Bell },
    { title: 'Profile', url: '/profile', icon: User },
  ],
};

const roleLabels: Record<UserRole, string> = {
  customer: 'Customer',
  business_owner: 'Business',
  delivery_agent: 'Delivery',
  admin: 'Admin',
};

const roleIcons: Record<UserRole, React.ReactNode> = {
  customer: <MapPin className="h-5 w-5" />,
  business_owner: <Store className="h-5 w-5" />,
  delivery_agent: <Truck className="h-5 w-5" />,
  admin: <Shield className="h-5 w-5" />,
};

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="flex items-center gap-2 flex-1">
      <Switch
        checked={theme === 'dark'}
        onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
        className="data-[state=checked]:bg-sidebar-primary data-[state=unchecked]:bg-sidebar-accent"
      />
      <Moon className="h-4 w-4 text-sidebar-foreground/60" />
    </div>
  );
}

function ThemeToggleIcon() {
  const { theme, setTheme } = useTheme();
  return (
    <button
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className="text-sidebar-foreground/60 hover:text-sidebar-foreground"
    >
      <Moon className="h-4 w-4" />
    </button>
  );
}

function AppSidebar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';

  if (!user) return null;

  const navItems = roleNavItems[user.role] || roleNavItems.customer;

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        {/* Brand */}
        <div className="p-4 border-b border-sidebar-border">
          <div className="flex items-center gap-2">
            <span className="text-sidebar-primary">{roleIcons[user.role]}</span>
            {!collapsed && (
              <div>
                <span className="font-display font-bold text-sidebar-foreground text-sm">GeoServe</span>
                <span className="text-xs text-sidebar-foreground/60 ml-1">{roleLabels[user.role]}</span>
              </div>
            )}
          </div>
        </div>

        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === '/browse'}
                      className="hover:bg-sidebar-accent/50"
                      activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                    >
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && (
                        <span className="flex-1">{item.title}</span>
                      )}
                      {!collapsed && item.title === 'Cart' && itemCount > 0 && (
                        <span className="h-5 min-w-5 px-1 rounded-full bg-sidebar-primary text-sidebar-primary-foreground text-xs flex items-center justify-center">
                          {itemCount}
                        </span>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Theme toggle + User section at bottom */}
        <div className="mt-auto border-t border-sidebar-border">
          <div className="px-4 py-3 flex items-center gap-2">
            <Sun className="h-4 w-4 text-sidebar-foreground/60" />
            {!collapsed && <ThemeToggle />}
            {collapsed && <ThemeToggleIcon />}
          </div>
          <div className="px-4 pb-4">
            {!collapsed && (
              <div className="mb-3">
                <p className="text-sm font-medium text-sidebar-foreground truncate">{user.name}</p>
                <p className="text-xs text-sidebar-foreground/60 truncate">{user.email}</p>
              </div>
            )}
            <Button
              variant="ghost"
              size={collapsed ? 'icon' : 'sm'}
              className="w-full text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent"
              onClick={() => { logout(); navigate('/'); }}
            >
              <LogOut className="h-4 w-4" />
              {!collapsed && <span className="ml-2">Sign Out</span>}
            </Button>
          </div>
        </div>
      </SidebarContent>
    </Sidebar>
  );
}

function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchUnread = async () => {
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false);
      setUnreadCount(count || 0);
    };
    fetchUnread();

    const channel = supabase
      .channel('header-notifications')
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'notifications',
        filter: `user_id=eq.${user.id}`,
      }, () => setUnreadCount(prev => prev + 1))
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'notifications',
        filter: `user_id=eq.${user.id}`,
      }, () => fetchUnread())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative"
      onClick={() => navigate('/notifications')}
    >
      <Bell className="h-4 w-4" />
      {unreadCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Button>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-12 flex items-center border-b bg-card px-4 sticky top-0 z-40">
            <SidebarTrigger className="mr-3" />
            <div className="flex-1" />
            <NotificationBell />
          </header>
          <main className="flex-1">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
