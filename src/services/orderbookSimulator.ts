import { OrderbookSnapshot, OrderbookUpdate, OrderbookLevel } from '@/types/orderbook';

export class OrderbookSimulator {
  private symbol: string;
  private basePrice: number;
  private isRunning: boolean = false;
  private intervalId: NodeJS.Timeout | null = null;
  private onDataCallback?: (data: OrderbookUpdate) => void;
  private updateId: number = 1000;

  constructor(symbol: string = 'BTCUSDT') {
    this.symbol = symbol.toUpperCase();
    // Set realistic base prices for different symbols
    switch (this.symbol) {
      case 'BTCUSDT':
        this.basePrice = 65000;
        break;
      case 'ETHUSDT':
        this.basePrice = 3500;
        break;
      case 'ADAUSDT':
        this.basePrice = 0.45;
        break;
      default:
        this.basePrice = 100;
    }
  }

  public generateSnapshot(depth: number = 50): OrderbookSnapshot {
    const bids: OrderbookLevel[] = [];
    const asks: OrderbookLevel[] = [];

    // Generate bid levels (below base price)
    for (let i = 0; i < depth; i++) {
      const priceOffset = (i + 1) * (this.basePrice * 0.001); // 0.1% steps
      const price = this.basePrice - priceOffset;
      const quantity = this.generateQuantity();
      
      bids.push({
        price: price.toFixed(8),
        quantity: quantity.toFixed(8)
      });
    }

    // Generate ask levels (above base price)
    for (let i = 0; i < depth; i++) {
      const priceOffset = (i + 1) * (this.basePrice * 0.001); // 0.1% steps
      const price = this.basePrice + priceOffset;
      const quantity = this.generateQuantity();
      
      asks.push({
        price: price.toFixed(8),
        quantity: quantity.toFixed(8)
      });
    }

    return {
      bids,
      asks,
      lastUpdateId: this.updateId++,
      symbol: this.symbol,
      timestamp: Date.now()
    };
  }

  public start(updateInterval: number = 500): void {
    if (this.isRunning) return;

    this.isRunning = true;
    this.intervalId = setInterval(() => {
      if (this.onDataCallback) {
        const update = this.generateUpdate();
        this.onDataCallback(update);
      }
    }, updateInterval);
  }

  public stop(): void {
    this.isRunning = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public onData(callback: (data: OrderbookUpdate) => void): void {
    this.onDataCallback = callback;
  }

  public setSymbol(symbol: string): void {
    this.symbol = symbol.toUpperCase();
    // Update base price for new symbol
    switch (this.symbol) {
      case 'BTCUSDT':
        this.basePrice = 65000 + (Math.random() - 0.5) * 1000;
        break;
      case 'ETHUSDT':
        this.basePrice = 3500 + (Math.random() - 0.5) * 100;
        break;
      case 'ADAUSDT':
        this.basePrice = 0.45 + (Math.random() - 0.5) * 0.05;
        break;
      default:
        this.basePrice = 100 + (Math.random() - 0.5) * 10;
    }
  }

  private generateUpdate(): OrderbookUpdate {
    const bids: OrderbookLevel[] = [];
    const asks: OrderbookLevel[] = [];

    // Generate 1-3 random bid updates
    const bidCount = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < bidCount; i++) {
      const priceOffset = Math.random() * (this.basePrice * 0.01); // Up to 1% below base
      const price = this.basePrice - priceOffset;
      const quantity = Math.random() < 0.1 ? 0 : this.generateQuantity(); // 10% chance of removal
      
      bids.push({
        price: price.toFixed(8),
        quantity: quantity.toFixed(8)
      });
    }

    // Generate 1-3 random ask updates
    const askCount = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < askCount; i++) {
      const priceOffset = Math.random() * (this.basePrice * 0.01); // Up to 1% above base
      const price = this.basePrice + priceOffset;
      const quantity = Math.random() < 0.1 ? 0 : this.generateQuantity(); // 10% chance of removal
      
      asks.push({
        price: price.toFixed(8),
        quantity: quantity.toFixed(8)
      });
    }

    // Add some price movement
    this.basePrice += (Math.random() - 0.5) * (this.basePrice * 0.0001);

    return {
      eventType: 'depthUpdate',
      eventTime: Date.now(),
      symbol: this.symbol,
      firstUpdateId: this.updateId,
      finalUpdateId: this.updateId + 1,
      bids,
      asks
    };
  }

  private generateQuantity(): number {
    // Generate realistic quantities with some large orders and many small ones
    const random = Math.random();
    if (random < 0.1) {
      // 10% chance of large order
      return Math.random() * 50 + 10;
    } else if (random < 0.3) {
      // 20% chance of medium order
      return Math.random() * 10 + 1;
    } else {
      // 70% chance of small order
      return Math.random() * 1 + 0.1;
    }
  }

  public isActive(): boolean {
    return this.isRunning;
  }
}
