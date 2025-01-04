export interface CoinbaseCharge {
  name: string;
  description: string;
  pricing_type: 'fixed_price';
  local_price: {
    amount: string;
    currency: string;
  };
  metadata?: {
    packId: string;
    coins: number;
  };
}