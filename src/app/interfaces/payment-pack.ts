export interface PaymentPack {
  id: string;
  name: string;
  price: number;
  amountCents?: number;
  currency: string;
  coins: number;
  featured?: boolean;
  features?: string[];
}
