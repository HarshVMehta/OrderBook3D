'use client';

import { useState } from 'react';
import { 
  ProcessedOrderbookData, 
  VisualizationSettings, 
  PressureZone
} from '@/types/orderbook';

type ConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'error' | 'demo';

interface UseOrderbookReturn {
  data: ProcessedOrderbookData | null;
  pressureZones: PressureZone[];
  connectionStatus: ConnectionStatus;
  isConnected: boolean;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  stats: {
    symbol: string;
    bidCount: number;
    askCount: number;
    spread: number;
    midPrice: number;
    totalVolume: number;
    lastUpdate: number;
  } | null;
}

function useOrderbook(settings: VisualizationSettings): UseOrderbookReturn {
  const [data, setData] = useState<ProcessedOrderbookData | null>(null);
  const [pressureZones] = useState<PressureZone[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<UseOrderbookReturn['stats']>(null);

  const isConnected = connectionStatus === 'connected' || connectionStatus === 'demo';

  const connect = async () => {
    console.log('Connect function called');
    setConnectionStatus('connecting');
    setError(null);
    
    // Simulate connection process
    setTimeout(() => {
      setConnectionStatus('demo');
      setError('Demo mode: Using simulated orderbook data');
      
      // Generate some sample data for demonstration
      const sampleData: ProcessedOrderbookData = {
        bids: [
          { price: 50000, quantity: 1.5, timestamp: Date.now() },
          { price: 49950, quantity: 2.1, timestamp: Date.now() },
          { price: 49900, quantity: 1.8, timestamp: Date.now() }
        ],
        asks: [
          { price: 50050, quantity: 1.2, timestamp: Date.now() },
          { price: 50100, quantity: 1.9, timestamp: Date.now() },
          { price: 50150, quantity: 2.3, timestamp: Date.now() }
        ],
        maxQuantity: 2.3,
        priceRange: {
          min: 49900,
          max: 50150
        }
      };
      
      setData(sampleData);
      setStats({
        symbol: settings.symbol,
        bidCount: 3,
        askCount: 3,
        spread: 50,
        midPrice: 50025,
        totalVolume: 10.8,
        lastUpdate: Date.now()
      });
      
      console.log('Demo mode activated with sample data');
    }, 1000);
  };

  const disconnect = () => {
    console.log('Disconnect function called');
    setConnectionStatus('disconnected');
    setError(null);
    setData(null);
    setStats(null);
  };

  return {
    data,
    pressureZones,
    connectionStatus,
    isConnected,
    error,
    connect,
    disconnect,
    stats
  };
}

export default useOrderbook;
