import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import apiClient from '@/lib/api-client';

interface SyncUpdate {
  table: string;
  operation: 'create' | 'update' | 'delete';
  data: any;
  timestamp: string;
}

export function useDataSync() {
  const [isConnected, setIsConnected] = useState(false);
  const [lastSync, setLastSync] = useState<string>('');

  // Écouter les mises à jour WebSocket
  useEffect(() => {
    // Use same host as frontend for WebSocket connections
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsHost = window.location.hostname;
    const ws = new WebSocket(`${wsProtocol}//${wsHost}:3006`);
    
    ws.onopen = () => {
      console.log('WebSocket connected');
      setIsConnected(true);
      toast.success('Connexion en temps réel établie');
    };
    
    ws.onmessage = (event) => {
      try {
        const update: SyncUpdate = JSON.parse(event.data);
        console.log('Real-time update:', update);
        
        // Diffuser un événement personnalisé pour que les composants réagissent
        window.dispatchEvent(new CustomEvent('dataUpdate', {
          detail: update
        }));
        
        // Afficher une notification selon le type d'opération
        switch (update.operation) {
          case 'create':
            toast.success(`Nouvelle ${update.table} ajoutée`);
            break;
          case 'update':
            toast.info(`${update.table} mise à jour`);
            break;
          case 'delete':
            toast.warning(`${update.table} supprimée`);
            break;
        }
        
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };
    
    ws.onclose = () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
      toast.error('Connexion en temps réel perdue');
    };
    
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setIsConnected(false);
    };
    
    return () => {
      ws.close();
    };
  }, []);

  // Synchroniser les données depuis le serveur
  const syncData = useCallback(async (since?: string) => {
    try {
      const syncResult = await apiClient.syncData(since);
      setLastSync(syncResult.timestamp);
      
      // Diffuser les données synchronisées
      Object.entries(syncResult.data).forEach(([table, records]) => {
        if (Array.isArray(records) && records.length > 0) {
          window.dispatchEvent(new CustomEvent('dataSync', {
            detail: { table, records }
          }));
        }
      });
      
      return syncResult;
    } catch (error) {
      console.error('Sync error:', error);
      toast.error('Erreur de synchronisation');
      throw error;
    }
  }, []);

  // Vérifier la santé du serveur
  const checkServerHealth = useCallback(async () => {
    try {
      const health = await apiClient.healthCheck();
      return health.status === 'OK';
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  }, []);

  return {
    isConnected,
    lastSync,
    syncData,
    checkServerHealth,
  };
}

// Hook pour écouter les mises à jour d'une table spécifique
export function useTableSync(tableName: string, callback: (data: any) => void) {
  useEffect(() => {
    const handleUpdate = (event: CustomEvent<SyncUpdate>) => {
      if (event.detail.table === tableName) {
        callback(event.detail.data);
      }
    };
    
    const handleSync = (event: CustomEvent<{ table: string; records: any[] }>) => {
      if (event.detail.table === tableName) {
        event.detail.records.forEach(record => {
          callback(record);
        });
      }
    };
    
    window.addEventListener('dataUpdate', handleUpdate as EventListener);
    window.addEventListener('dataSync', handleSync as EventListener);
    
    return () => {
      window.removeEventListener('dataUpdate', handleUpdate as EventListener);
      window.removeEventListener('dataSync', handleSync as EventListener);
    };
  }, [tableName, callback]);
}