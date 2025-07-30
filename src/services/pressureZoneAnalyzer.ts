import { PressureZone, ProcessedOrderbookData, OrderbookEntry } from '@/types/orderbook';

export interface PressureZoneAnalysis {
  zones: PressureZone[];
  statistics: {
    totalZones: number;
    supportZones: number;
    resistanceZones: number;
    averageIntensity: number;
    strongestZone: PressureZone | null;
    criticalLevels: number[];
  };
  alerts: PressureZoneAlert[];
}

export interface PressureZoneAlert {
  id: string;
  type: 'breach' | 'formation' | 'strengthening' | 'weakening';
  severity: 'low' | 'medium' | 'high';
  message: string;
  zone: PressureZone;
  timestamp: number;
}

export class PressureZoneAnalyzer {
  private previousZones: PressureZone[] = [];
  private priceHistory: Array<{ price: number; timestamp: number }> = [];
  private readonly VOLUME_THRESHOLD = 100;
  private readonly CLUSTERING_DISTANCE = 0.001; // 0.1% price distance
  private readonly MIN_ORDERS_FOR_ZONE = 5;

  public analyzePressureZones(data: ProcessedOrderbookData): PressureZoneAnalysis {
    const zones = this.detectPressureZones(data);
    const statistics = this.calculateStatistics(zones);
    const alerts = this.generateAlerts(zones);

    this.previousZones = zones;
    return {
      zones,
      statistics,
      alerts
    };
  }

  private detectPressureZones(data: ProcessedOrderbookData): PressureZone[] {
    const zones: PressureZone[] = [];
    
    // Analyze bid side for support zones
    const bidZones = this.analyzeOrderSide(data.bids, 'bid');
    zones.push(...bidZones);

    // Analyze ask side for resistance zones
    const askZones = this.analyzeOrderSide(data.asks, 'ask');
    zones.push(...askZones);

    // Detect volume spike zones
    const volumeSpikes = this.detectVolumeSpikes(data);
    zones.push(...volumeSpikes);

    // Detect price level clustering
    const clusterZones = this.detectPriceClustering(data);
    zones.push(...clusterZones);

    return this.mergeOverlappingZones(zones);
  }

  private analyzeOrderSide(orders: OrderbookEntry[], side: 'bid' | 'ask'): PressureZone[] {
    const zones: PressureZone[] = [];
    const priceGroups = new Map<string, { orders: OrderbookEntry[], totalVolume: number }>();

    // Group orders by price ranges
    for (const order of orders) {
      const price = order.price;
      const quantity = order.quantity;
      const priceGroup = Math.floor(price / (price * this.CLUSTERING_DISTANCE)) * (price * this.CLUSTERING_DISTANCE);
      const key = priceGroup.toString();

      if (!priceGroups.has(key)) {
        priceGroups.set(key, { orders: [], totalVolume: 0 });
      }

      const group = priceGroups.get(key)!;
      group.orders.push(order);
      group.totalVolume += quantity;
    }

    // Identify significant zones
    for (const [priceStr, group] of priceGroups) {
      if (group.totalVolume > this.VOLUME_THRESHOLD && group.orders.length >= this.MIN_ORDERS_FOR_ZONE) {
        const centerPrice = parseFloat(priceStr);
        const intensity = Math.min(group.totalVolume / 1000, 1); // Normalize to 0-1
        
        const zone: PressureZone = {
          id: `${side}_${centerPrice}_${Date.now()}`,
          type: side === 'bid' ? 'support' : 'resistance',
          pressureType: side === 'bid' ? 'support' : 'resistance',
          price: centerPrice,
          centerPrice,
          minPrice: centerPrice - (centerPrice * this.CLUSTERING_DISTANCE),
          maxPrice: centerPrice + (centerPrice * this.CLUSTERING_DISTANCE),
          strength: intensity,
          intensity,
          volume: group.totalVolume,
          totalVolume: group.totalVolume,
          averageQuantity: group.totalVolume / group.orders.length,
          orderCount: group.orders.length,
          side,
          timestamp: Date.now(),
          isActive: true
        };

        zones.push(zone);
      }
    }

    return zones;
  }

  private detectVolumeSpikes(data: ProcessedOrderbookData): PressureZone[] {
    const zones: PressureZone[] = [];
    const allOrders = [...data.bids, ...data.asks];
    
    // Calculate average volume
    const totalVolume = allOrders.reduce((sum, order) => sum + order.quantity, 0);
    const averageVolume = totalVolume / allOrders.length;
    const spikeThreshold = averageVolume * 3; // 3x average is considered a spike

    for (const order of allOrders) {
      const quantity = order.quantity;
      if (quantity > spikeThreshold) {
        const price = order.price;
        const side = data.bids.includes(order) ? 'bid' : 'ask';
        const intensity = Math.min(quantity / (spikeThreshold * 2), 1);

        const zone: PressureZone = {
          id: `spike_${price}_${Date.now()}`,
          type: side === 'bid' ? 'support' : 'resistance',
          pressureType: 'accumulation',
          price,
          centerPrice: price,
          minPrice: price - (price * 0.0005),
          maxPrice: price + (price * 0.0005),
          strength: intensity,
          intensity,
          volume: quantity,
          totalVolume: quantity,
          averageQuantity: quantity,
          orderCount: 1,
          side,
          timestamp: Date.now(),
          isActive: true
        };

        zones.push(zone);
      }
    }

    return zones;
  }

  private detectPriceClustering(data: ProcessedOrderbookData): PressureZone[] {
    const zones: PressureZone[] = [];
    const allPrices = [...data.bids, ...data.asks].map(order => order.price);
    
    // Sort prices and look for clusters
    allPrices.sort((a, b) => a - b);
    
    let clusterStart = 0;
    for (let i = 1; i < allPrices.length; i++) {
      const currentPrice = allPrices[i];
      const previousPrice = allPrices[i - 1];
      const priceGap = (currentPrice - previousPrice) / previousPrice;
      
      // If gap is larger than clustering distance, end current cluster
      if (priceGap > this.CLUSTERING_DISTANCE) {
        const clusterSize = i - clusterStart;
        if (clusterSize >= this.MIN_ORDERS_FOR_ZONE) {
          const clusterPrices = allPrices.slice(clusterStart, i);
          const centerPrice = clusterPrices.reduce((sum, p) => sum + p, 0) / clusterPrices.length;
          const minPrice = Math.min(...clusterPrices);
          const maxPrice = Math.max(...clusterPrices);
          
          // Determine if this is bid or ask cluster
          const side = centerPrice < (allPrices[0] + allPrices[allPrices.length - 1]) / 2 ? 'bid' : 'ask';
          const intensity = Math.min(clusterSize / 20, 1); // Normalize cluster size

          const zone: PressureZone = {
            id: `cluster_${centerPrice}_${Date.now()}`,
            type: side === 'bid' ? 'support' : 'resistance',
            pressureType: 'distribution',
            price: centerPrice,
            centerPrice,
            minPrice,
            maxPrice,
            strength: intensity,
            intensity,
            volume: clusterSize * 10, // Estimated volume
            totalVolume: clusterSize * 10,
            averageQuantity: 10,
            orderCount: clusterSize,
            side,
            timestamp: Date.now(),
            isActive: true
          };

          zones.push(zone);
        }
        clusterStart = i;
      }
    }

    return zones;
  }

  private mergeOverlappingZones(zones: PressureZone[]): PressureZone[] {
    const merged: PressureZone[] = [];
    
    for (const zone of zones) {
      let overlapping = false;
      
      for (let i = 0; i < merged.length; i++) {
        const existing = merged[i];
        
        // Check if zones overlap and are on the same side
        if (zone.side === existing.side &&
            zone.maxPrice >= existing.minPrice &&
            zone.minPrice <= existing.maxPrice) {
          
          // Merge zones
          const combinedZone: PressureZone = {
            ...existing,
            id: `merged_${existing.id}_${zone.id}`,
            minPrice: Math.min(existing.minPrice, zone.minPrice),
            maxPrice: Math.max(existing.maxPrice, zone.maxPrice),
            centerPrice: (existing.centerPrice + zone.centerPrice) / 2,
            price: (existing.price + zone.price) / 2,
            totalVolume: existing.totalVolume + zone.totalVolume,
            volume: existing.volume + zone.volume,
            orderCount: existing.orderCount + zone.orderCount,
            averageQuantity: (existing.totalVolume + zone.totalVolume) / (existing.orderCount + zone.orderCount),
            intensity: Math.min((existing.intensity + zone.intensity) / 2, 1),
            strength: Math.min((existing.strength + zone.strength) / 2, 1),
            timestamp: Math.max(existing.timestamp, zone.timestamp)
          };
          
          merged[i] = combinedZone;
          overlapping = true;
          break;
        }
      }
      
      if (!overlapping) {
        merged.push(zone);
      }
    }
    
    return merged;
  }

  private calculateStatistics(zones: PressureZone[]): PressureZoneAnalysis['statistics'] {
    const supportZones = zones.filter(z => z.type === 'support').length;
    const resistanceZones = zones.filter(z => z.type === 'resistance').length;
    const averageIntensity = zones.length > 0 
      ? zones.reduce((sum, z) => sum + z.intensity, 0) / zones.length 
      : 0;
    
    const strongestZone = zones.reduce((strongest, zone) => 
      !strongest || zone.intensity > strongest.intensity ? zone : strongest, null as PressureZone | null
    );

    const criticalLevels = zones
      .filter(z => z.intensity > 0.7)
      .map(z => z.centerPrice)
      .sort((a, b) => a - b);

    return {
      totalZones: zones.length,
      supportZones,
      resistanceZones,
      averageIntensity,
      strongestZone,
      criticalLevels
    };
  }

  private generateAlerts(zones: PressureZone[]): PressureZoneAlert[] {
    const alerts: PressureZoneAlert[] = [];

    // Check for new zone formations
    for (const zone of zones) {
      const existingZone = this.previousZones.find(prev => 
        Math.abs(prev.centerPrice - zone.centerPrice) < (zone.centerPrice * 0.001)
      );

      if (!existingZone) {
        alerts.push({
          id: `formation_${zone.id}`,
          type: 'formation',
          severity: zone.intensity > 0.7 ? 'high' : zone.intensity > 0.4 ? 'medium' : 'low',
          message: `New ${zone.type} zone formed at $${zone.centerPrice.toFixed(2)} with ${zone.intensity.toFixed(2)} intensity`,
          zone,
          timestamp: Date.now()
        });
      } else if (zone.intensity > existingZone.intensity * 1.2) {
        // Zone strengthening
        alerts.push({
          id: `strengthening_${zone.id}`,
          type: 'strengthening',
          severity: zone.intensity > 0.8 ? 'high' : 'medium',
          message: `${zone.type} zone at $${zone.centerPrice.toFixed(2)} strengthening (${(zone.intensity * 100).toFixed(1)}%)`,
          zone,
          timestamp: Date.now()
        });
      }
    }

    // Check for critical level breaches
    this.priceHistory.push({ price: zones[0]?.centerPrice || 0, timestamp: Date.now() });
    if (this.priceHistory.length > 100) {
      this.priceHistory = this.priceHistory.slice(-100);
    }

    return alerts;
  }

  public getPressureIntensityAtPrice(price: number, zones: PressureZone[]): number {
    let totalIntensity = 0;
    
    for (const zone of zones) {
      if (price >= zone.minPrice && price <= zone.maxPrice) {
        // Calculate distance-based intensity
        const distanceFromCenter = Math.abs(price - zone.centerPrice);
        const maxDistance = (zone.maxPrice - zone.minPrice) / 2;
        const distanceFactor = 1 - (distanceFromCenter / maxDistance);
        totalIntensity += zone.intensity * distanceFactor;
      }
    }
    
    return Math.min(totalIntensity, 1);
  }

  public getHeatmapData(zones: PressureZone[], priceRange: { min: number; max: number }, resolution: number = 100): Array<{ price: number; intensity: number }> {
    const heatmap: Array<{ price: number; intensity: number }> = [];
    const priceStep = (priceRange.max - priceRange.min) / resolution;
    
    for (let i = 0; i <= resolution; i++) {
      const price = priceRange.min + (i * priceStep);
      const intensity = this.getPressureIntensityAtPrice(price, zones);
      heatmap.push({ price, intensity });
    }
    
    return heatmap;
  }
}
