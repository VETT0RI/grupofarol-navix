import { useEffect, useRef, useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc';

interface NotificationState {
  newCount: number;
  newResponseCount: number;
  totalPending: number;
  hasNewArrival: boolean;
}

interface UseNotificationsOptions {
  pollingInterval?: number; // em milissegundos
  enabled?: boolean;
}

export function useNotifications(options: UseNotificationsOptions = {}) {
  const { pollingInterval = 30000, enabled = true } = options;
  
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [state, setState] = useState<NotificationState>({
    newCount: 0,
    newResponseCount: 0,
    totalPending: 0,
    hasNewArrival: false,
  });
  
  const previousIdsRef = useRef<number[]>([]);
  const originalTitleRef = useRef<string>(document.title);
  const isFirstLoadRef = useRef(true);

  // Query para contar novas propostas
  const { data: countData, refetch: refetchCount } = trpc.proposal.countNewProposals.useQuery(
    undefined,
    { 
      enabled,
      refetchInterval: pollingInterval,
      staleTime: 10000,
    }
  );

  // Query para obter IDs das novas propostas
  const { data: newIds, refetch: refetchIds } = trpc.proposal.getNewProposalIds.useQuery(
    undefined,
    { 
      enabled,
      refetchInterval: pollingInterval,
      staleTime: 10000,
    }
  );

  // Verificar permissão de notificação ao montar
  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  // Solicitar permissão de notificação
  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) {
      console.warn('Este navegador não suporta notificações');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      return permission === 'granted';
    } catch (error) {
      console.error('Erro ao solicitar permissão de notificação:', error);
      return false;
    }
  }, []);

  // Enviar notificação do navegador
  const sendBrowserNotification = useCallback((title: string, body: string, onClick?: () => void) => {
    if (notificationPermission !== 'granted') return;

    try {
      const notification = new Notification(title, {
        body,
        icon: '/favicon.ico',
        tag: 'farol-propostas',
        requireInteraction: false,
      });

      if (onClick) {
        notification.onclick = () => {
          window.focus();
          onClick();
          notification.close();
        };
      }

      // Auto-fechar após 5 segundos
      setTimeout(() => notification.close(), 5000);
    } catch (error) {
      console.error('Erro ao enviar notificação:', error);
    }
  }, [notificationPermission]);

  // Detectar novas chegadas e atualizar estado
  useEffect(() => {
    if (!newIds || !countData) return;

    const currentIds = newIds;
    const previousIds = previousIdsRef.current;

    // Calcular total pendente
    const totalPending = (countData.newCount || 0) + (countData.newResponseCount || 0);

    // Verificar se há novas propostas que não estavam na lista anterior
    let hasNewArrival = false;
    const newArrivals: number[] = [];

    if (!isFirstLoadRef.current && previousIds.length > 0) {
      for (const id of currentIds) {
        if (!previousIds.includes(id)) {
          newArrivals.push(id);
          hasNewArrival = true;
        }
      }
    }

    // Atualizar referência de IDs anteriores
    previousIdsRef.current = currentIds;
    isFirstLoadRef.current = false;

    // Atualizar estado
    setState({
      newCount: countData.newCount || 0,
      newResponseCount: countData.newResponseCount || 0,
      totalPending,
      hasNewArrival,
    });

    // Enviar notificação se houver novas chegadas
    if (hasNewArrival && newArrivals.length > 0) {
      const count = newArrivals.length;
      const title = count === 1 
        ? '📬 Nova proposta recebida!' 
        : `📬 ${count} novas propostas recebidas!`;
      const body = count === 1
        ? 'Uma nova proposta comercial chegou para análise.'
        : `${count} novas propostas comerciais chegaram para análise.`;
      
      sendBrowserNotification(title, body, () => {
        // Navegar para a página de propostas ao clicar
        window.location.href = '/';
      });
    }
  }, [newIds, countData, sendBrowserNotification]);

  // Atualizar título da página com badge
  useEffect(() => {
    const { totalPending } = state;
    
    if (totalPending > 0) {
      document.title = `(${totalPending}) ${originalTitleRef.current}`;
    } else {
      document.title = originalTitleRef.current;
    }

    // Cleanup: restaurar título original ao desmontar
    return () => {
      document.title = originalTitleRef.current;
    };
  }, [state.totalPending]);

  // Forçar atualização manual
  const refresh = useCallback(() => {
    refetchCount();
    refetchIds();
  }, [refetchCount, refetchIds]);

  // Limpar flag de nova chegada
  const clearNewArrival = useCallback(() => {
    setState(prev => ({ ...prev, hasNewArrival: false }));
  }, []);

  return {
    ...state,
    notificationPermission,
    requestPermission,
    sendBrowserNotification,
    refresh,
    clearNewArrival,
    isSupported: 'Notification' in window,
  };
}
