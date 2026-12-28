export type Order = {
  id: string;
  userId: string;
  status: string;      // created | awaiting:payment | complete | cancelled
  expiresAt: string;   // ISO date: when the payment window closes
  ticket: { id: string; title: string; price: number };
};
