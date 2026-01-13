import { useEffect, useState, createContext, useContext, ReactNode } from 'react';
import { useNotifications } from '@/hooks/useNotifications';
import { useAuth } from '@/_core/hooks/useAuth';
import { Bell, BellOff, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface NotificationContextType {
  newCount: number;
  newResponseCount: number;
  totalPending: number;
  hasNewArrival: boolean;
  notificationPermission: NotificationPermission;
  requestPermission: () => Promise<boolean>;
  refresh: () => void;
  clearNewArrival: () => void;
  isSupported: boolean;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

export function useNotificationContext() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotificationContext must be used within NotificationProvider');
  }
  return context;
}

interface NotificationProviderProps {
  children: ReactNode;
}

export function NotificationProvider({ children }: NotificationProviderProps) {
  const { user } = useAuth();
  const [showPermissionDialog, setShowPermissionDialog] = useState(false);
  const [hasAskedPermission, setHasAskedPermission] = useState(() => {
    return localStorage.getItem('notification-permission-asked') === 'true';
  });

  const notifications = useNotifications({
    enabled: !!user,
    pollingInterval: 30000, // 30 segundos
  });

  // Mostrar dialog de permissão após login, se ainda não perguntou
  useEffect(() => {
    if (
      user &&
      notifications.isSupported &&
      notifications.notificationPermission === 'default' &&
      !hasAskedPermission
    ) {
      // Aguardar um pouco antes de mostrar o dialog
      const timer = setTimeout(() => {
        setShowPermissionDialog(true);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [user, notifications.isSupported, notifications.notificationPermission, hasAskedPermission]);

  const handleRequestPermission = async () => {
    await notifications.requestPermission();
    setShowPermissionDialog(false);
    setHasAskedPermission(true);
    localStorage.setItem('notification-permission-asked', 'true');
  };

  const handleDismissPermission = () => {
    setShowPermissionDialog(false);
    setHasAskedPermission(true);
    localStorage.setItem('notification-permission-asked', 'true');
  };

  return (
    <NotificationContext.Provider value={notifications}>
      {children}
      
      {/* Dialog para solicitar permissão de notificações */}
      <Dialog open={showPermissionDialog} onOpenChange={setShowPermissionDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              Ativar notificações
            </DialogTitle>
            <DialogDescription>
              Deseja receber notificações quando novas propostas comerciais chegarem? 
              Você será alertado mesmo quando estiver em outra aba do navegador.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={handleDismissPermission}
              className="w-full sm:w-auto"
            >
              <BellOff className="h-4 w-4 mr-2" />
              Agora não
            </Button>
            <Button
              onClick={handleRequestPermission}
              className="w-full sm:w-auto"
            >
              <Bell className="h-4 w-4 mr-2" />
              Ativar notificações
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </NotificationContext.Provider>
  );
}

// Componente para exibir indicador de notificação no header (opcional)
export function NotificationIndicator() {
  const { totalPending, hasNewArrival, clearNewArrival } = useNotificationContext();
  
  if (totalPending === 0) return null;
  
  return (
    <div 
      className={`relative flex items-center justify-center h-8 min-w-8 px-2 rounded-full text-xs font-medium transition-all ${
        hasNewArrival 
          ? 'bg-blue-500 text-white animate-pulse' 
          : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
      }`}
      onClick={clearNewArrival}
    >
      <Bell className="h-3.5 w-3.5 mr-1" />
      {totalPending}
    </div>
  );
}
