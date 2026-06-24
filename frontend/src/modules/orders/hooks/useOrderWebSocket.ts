import { useEffect, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export const useOrderWebSocket = () => {
  const queryClient = useQueryClient();
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isUnmounted = useRef(false);

  const connect = useCallback(() => {
    if (isUnmounted.current) return;

    // В продакшене: автоопределение ws/wss от текущего хоста
    const wsProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const wsUrl =
      import.meta.env.VITE_WS_URL ||
      (import.meta.env.PROD
        ? `${wsProtocol}://${window.location.host}/ws/kitchen/`
        : 'ws://localhost:8000/ws/kitchen/');

    try {
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = () => {
        console.log('🔌 WS Kitchen Connected');
        if (reconnectTimer.current) {
          clearTimeout(reconnectTimer.current);
          reconnectTimer.current = null;
        }
      };

      ws.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('📡 WS Message:', data);

          if (
            data.action === 'new_order' ||
            data.action === 'new_order_items' ||
            data.action === 'item_status_changed'
          ) {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
          }
        } catch (e) {
          console.warn('WS parse error:', e);
        }
      };

      ws.current.onclose = () => {
        console.log('🔴 WS Kitchen Disconnected — переподключение через 3с...');
        if (!isUnmounted.current) {
          reconnectTimer.current = setTimeout(connect, 3000);
        }
      };

      ws.current.onerror = (err) => {
        console.warn('⚠️ WS Error:', err);
        ws.current?.close();
      };
    } catch (e) {
      console.warn('WebSocket connection failed:', e);
      if (!isUnmounted.current) {
        reconnectTimer.current = setTimeout(connect, 3000);
      }
    }
  }, [queryClient]);

  useEffect(() => {
    isUnmounted.current = false;
    connect();

    return () => {
      isUnmounted.current = true;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (ws.current) {
        ws.current.onclose = null; // предотвращаем реконнект при размонтировании
        ws.current.close();
        ws.current = null;
      }
    };
  }, [connect]);
};

