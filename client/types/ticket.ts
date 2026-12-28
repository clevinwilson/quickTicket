export type Ticket = {
  id: string;
  title: string;
  price: number;
  userId: string;
  orderId?: string;   // present while an order has reserved the ticket
};
