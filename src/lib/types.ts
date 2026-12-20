export type PriceSource = 'scan' | 'manual' | 'receipt';
export type PriceStatus = 'live' | 'estimate' | 'unpriced';

export interface Household {
  id: string;
  name: string;
  members: string[];
  memberNames: Record<string, string>;
  weeklyBudget: number;
  weekStartDay: number; // 0 = Sunday .. 6 = Saturday
  stores: string[];
  createdBy: string;
}

export interface Item {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  brand: string;
  essential: boolean;
  store: string;
  price: number | null; // price of one unit of quantity
  priceSource: PriceSource | null;
  priceAt: number | null; // epoch ms
  priceStore: string | null;
  barcode: string | null;
  inCart: boolean;
  cartPrice: number | null;
  updatedBy?: string;
  updatedAt?: number;
}

export interface Trip {
  id: string;
  weekKey: string;
  date: number;
  store: string;
  receiptTotal: number;
  itemCount: number;
  loggedBy: string;
  loggedByName: string;
}

export interface HistoryEntry {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  brand: string;
  essential: boolean;
  timesBought: number;
  lastBoughtAt: number;
  lastPrice: number | null;
  lastStore: string | null;
  barcode: string | null;
}

export interface Product {
  barcode: string;
  name: string;
  size: string;
}
