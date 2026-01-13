import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { getLoginUrl } from "@/const";
import { useIsMobile } from "@/hooks/useMobile";
import { useTheme } from "@/contexts/ThemeContext";
import { 
  LogOut, 
  PanelLeft, 
  Users, 
  Kanban, 
  FileText, 
  UserCog,
  Mail,
  Sun,
  Moon,
  Inbox,
  Trash2
} from "lucide-react";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from './DashboardLayoutSkeleton';
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { trpc } from "@/lib/trpc";

// Cores baseadas nas bolinhas da logo do Grupo Farol
const MENU_COLORS = {
  rosa: {
    hover: "hover:bg-pink-100 dark:hover:bg-pink-900/30",
    active: "bg-pink-100 dark:bg-pink-900/30",
    text: "text-pink-600 dark:text-pink-400",
    icon: "text-pink-500 dark:text-pink-400"
  },
  amarelo: {
    hover: "hover:bg-amber-100 dark:hover:bg-amber-900/30",
    active: "bg-amber-100 dark:bg-amber-900/30",
    text: "text-amber-600 dark:text-amber-400",
    icon: "text-amber-500 dark:text-amber-400"
  },
  verde: {
    hover: "hover:bg-emerald-100 dark:hover:bg-emerald-900/30",
    active: "bg-emerald-100 dark:bg-emerald-900/30",
    text: "text-emerald-600 dark:text-emerald-400",
    icon: "text-emerald-500 dark:text-emerald-400"
  },
  azul: {
    hover: "hover:bg-blue-100 dark:hover:bg-blue-900/30",
    active: "bg-blue-100 dark:bg-blue-900/30",
    text: "text-blue-600 dark:text-blue-400",
    icon: "text-blue-500 dark:text-blue-400"
  },
  roxo: {
    hover: "hover:bg-purple-100 dark:hover:bg-purple-900/30",
    active: "bg-purple-100 dark:bg-purple-900/30",
    text: "text-purple-600 dark:text-purple-400",
    icon: "text-purple-500 dark:text-purple-400"
  },
  cinza: {
    hover: "hover:bg-gray-100 dark:hover:bg-gray-800/50",
    active: "bg-gray-100 dark:bg-gray-800/50",
    text: "text-gray-600 dark:text-gray-400",
    icon: "text-gray-500 dark:text-gray-400"
  }
};

const menuItems = [
  { icon: Kanban, label: "Propostas", path: "/", color: MENU_COLORS.rosa },
  { icon: Inbox, label: "Outros emails", path: "/outros-emails", color: MENU_COLORS.amarelo },
  { icon: Users, label: "Influenciadores", path: "/influenciadores", color: MENU_COLORS.verde },
  { icon: FileText, label: "Templates", path: "/templates", color: MENU_COLORS.azul },
  { icon: Trash2, label: "Lixeira", path: "/lixeira", color: MENU_COLORS.cinza },
];

const adminMenuItems = [
  { icon: UserCog, label: "Usuários", path: "/usuarios", color: MENU_COLORS.roxo },
  { icon: Mail, label: "Configurações de email", path: "/email-config", color: MENU_COLORS.rosa },
];

const SIDEBAR_WIDTH_KEY = "sidebar-width";
const DEFAULT_WIDTH = 260;
const MIN_WIDTH = 200;
const MAX_WIDTH = 400;

function getRoleBadge(role: string) {
  switch (role) {
    case 'admin':
      return <Badge variant="default" className="text-[10px] px-1.5 py-0">Admin</Badge>;
    case 'diretor':
      return <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Diretor</Badge>;
    default:
      return null;
  }
}

// Componente para renderizar itens do menu com badge de contagem
type MenuColorType = {
  hover: string;
  active: string;
  text: string;
  icon: string;
};
type MenuItemType = { icon: React.ComponentType<{ className?: string }>; label: string; path: string; color: MenuColorType };

function MenuItemsWithBadge({ 
  menuItems, 
  location, 
  setLocation,
  isCollapsed
}: { 
  menuItems: MenuItemType[]; 
  location: string; 
  setLocation: (path: string) => void;
  isCollapsed: boolean;
}) {
  // Contadores para badges
  const { data: otherEmailsCount } = trpc.proposal.countOtherEmails.useQuery(undefined, {
    refetchInterval: 30000,
  });
  
  const { data: newProposalsCount } = trpc.proposal.countNewProposals.useQuery(undefined, {
    refetchInterval: 30000,
  });
  
  const { data: deletedEmails } = trpc.proposal.listDeleted.useQuery(undefined, {
    refetchInterval: 60000,
  });

  // Calcular total de novas propostas (nova + nova_resposta)
  const totalNewProposals = (newProposalsCount?.newCount || 0) + (newProposalsCount?.newResponseCount || 0);
  const deletedCount = deletedEmails?.length || 0;

  return (
    <SidebarMenu className="px-2 py-1">
      {menuItems.map(item => {
        const isActive = location === item.path;
        const { color } = item;
        
        // Determinar qual badge mostrar
        let badgeCount = 0;
        
        if (item.path === '/' && totalNewProposals > 0) {
          badgeCount = totalNewProposals;
        } else if (item.path === '/outros-emails' && otherEmailsCount && otherEmailsCount.count > 0) {
          badgeCount = otherEmailsCount.count;
        } else if (item.path === '/lixeira' && deletedCount > 0) {
          badgeCount = deletedCount;
        }
        
        const showBadge = badgeCount > 0;
        
        return (
          <SidebarMenuItem key={item.path}>
            <SidebarMenuButton
              isActive={isActive}
              onClick={() => setLocation(item.path)}
              tooltip={item.label}
              className={`h-10 transition-all font-normal rounded-lg ${color.hover} ${isActive ? `${color.active} ${color.text}` : ''}`}
            >
              <item.icon
                className={`h-4 w-4 ${isActive ? color.icon : ''}`}
              />
              <span className="flex items-center gap-2">
                {item.label}
                {showBadge && !isCollapsed && (
                  <Badge 
                    variant="secondary" 
                    className={`h-5 min-w-5 px-1.5 text-xs ${color.active} ${color.text}`}
                  >
                    {badgeCount}
                  </Badge>
                )}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}

// Logo component that switches based on theme
function Logo({ className = "" }: { className?: string }) {
  const { theme } = useTheme();
  
  return (
    <img 
      src={theme === 'dark' ? "/logo-grupofarol-dark.png" : "/logo-grupofarol-light.png"} 
      alt="Grupo Farol" 
      className={`h-8 w-auto shrink-0 transition-transform duration-300 ease-out hover:scale-110 cursor-pointer ${className}`}
    />
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_WIDTH_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const { loading, user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  if (loading) {
    return <DashboardLayoutSkeleton />
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-background to-muted">
        <div className="flex flex-col items-center gap-8 p-8 max-w-md w-full">
          <div className="flex flex-col items-center gap-6">
            <img 
              src={theme === 'dark' ? "/logo-grupofarol-dark.png" : "/logo-grupofarol-light.png"} 
              alt="Grupo Farol" 
              className="h-12 w-auto"
            />
            <p className="text-sm text-muted-foreground text-center max-w-sm">
              Plataforma de gestão de propostas comerciais para influenciadores. Faça login para continuar.
            </p>
          </div>
          <div className="flex flex-col gap-3 w-full">
            <Button
              onClick={() => {
                window.location.href = getLoginUrl();
              }}
              size="lg"
              className="w-full shadow-lg hover:shadow-xl transition-all"
            >
              Entrar
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={toggleTheme}
              className="w-full"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 mr-2" />
                  Tema claro
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 mr-2" />
                  Tema escuro
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": `${sidebarWidth}px`,
        } as CSSProperties
      }
    >
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

type DashboardLayoutContentProps = {
  children: React.ReactNode;
  setSidebarWidth: (width: number) => void;
};

function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: DashboardLayoutContentProps) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const { theme, toggleTheme } = useTheme();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  
  const isAdminOrDiretor = user?.role === 'admin' || user?.role === 'diretor';
  const allMenuItems = isAdminOrDiretor ? [...menuItems, ...adminMenuItems] : menuItems;
  const activeMenuItem = allMenuItems.find(item => item.path === location);

  useEffect(() => {
    if (isCollapsed) {
      setIsResizing(false);
    }
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const sidebarLeft = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - sidebarLeft;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  return (
    <>
      <div className="relative" ref={sidebarRef}>
        <Sidebar
          collapsible="icon"
          className="border-r-0"
          disableTransition={isResizing}
        >
          <SidebarHeader className="h-16 justify-center">
            <div className="flex items-center justify-center px-2 transition-all w-full relative">
              <button
                onClick={toggleSidebar}
                className="h-8 w-8 flex items-center justify-center hover:bg-accent rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0 absolute left-2"
                aria-label="Toggle navigation"
              >
                <PanelLeft className="h-4 w-4 text-muted-foreground" />
              </button>
              {!isCollapsed && <Logo />}
            </div>
          </SidebarHeader>

          <SidebarContent className="gap-0">
            <MenuItemsWithBadge 
              menuItems={menuItems} 
              location={location} 
              setLocation={setLocation} 
              isCollapsed={isCollapsed}
            />
            
            {isAdminOrDiretor && (
              <>
                <div className="px-4 py-2 mt-4">
                  {!isCollapsed && (
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Administração
                    </span>
                  )}
                </div>
                <SidebarMenu className="px-2 py-1">
                  {adminMenuItems.map(item => {
                    const isActive = location === item.path;
                    return (
                      <SidebarMenuItem key={item.path}>
                        <SidebarMenuButton
                          isActive={isActive}
                          onClick={() => setLocation(item.path)}
                          tooltip={item.label}
                          className={`h-10 transition-all font-normal`}
                        >
                          <item.icon
                            className={`h-4 w-4 ${isActive ? "text-primary" : ""}`}
                          />
                          <span>{item.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </>
            )}
          </SidebarContent>

          <SidebarFooter className="p-3 space-y-2">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-accent/50 transition-colors w-full text-left group-data-[collapsible=icon]:justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Alternar tema"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-muted-foreground shrink-0" />
              ) : (
                <Moon className="h-4 w-4 text-muted-foreground shrink-0" />
              )}
              {!isCollapsed && (
                <span className="text-sm text-muted-foreground">
                  {theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
                </span>
              )}
            </button>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-lg px-1 py-1 hover:bg-accent/50 transition-colors w-full text-left group-data-[collapsible=icon]:justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Avatar className="h-9 w-9 border shrink-0">
                    <AvatarFallback className="text-xs font-medium bg-primary/10 text-primary">
                      {user?.name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate leading-none">
                        {user?.name || "-"}
                      </p>
                      {getRoleBadge(user?.role || '')}
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-1.5">
                      {user?.email || "-"}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={logout}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sair</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>
        <div
          className={`absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary/20 transition-colors ${isCollapsed ? "hidden" : ""}`}
          onMouseDown={() => {
            if (isCollapsed) return;
            setIsResizing(true);
          }}
          style={{ zIndex: 50 }}
        />
      </div>

      <SidebarInset>
        {isMobile && (
          <div className="flex border-b h-14 items-center justify-between bg-background/95 px-2 backdrop-blur supports-[backdrop-filter]:backdrop-blur sticky top-0 z-40">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="h-9 w-9 rounded-lg bg-background" />
              <div className="flex items-center gap-3">
                <Logo className="h-6" />
              </div>
            </div>
            <button
              onClick={toggleTheme}
              className="h-9 w-9 flex items-center justify-center hover:bg-accent rounded-lg transition-colors"
              aria-label="Alternar tema"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        )}
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </>
  );
}
