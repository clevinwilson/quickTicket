import { createConsumer } from "../../kafka.ts";
import { TicketCreatedListener } from "./ticket-created-listener.ts";
import { TicketUpdatedListener } from "./ticket-updated-listener.ts";
import { OrderExpiredListener } from "./order-expired-listener.ts";
import { PaymentCreatedListener } from "./payment-created-listener.ts";

// One consumer per listener (a consumer can only run() once).
// groupId is the same on every pod, so pods share the work.
// To add a listener, add one line here.
const registry = [
    { groupId: "orders-ticket-created", Listener: TicketCreatedListener },
    { groupId: "orders-ticket-updated", Listener: TicketUpdatedListener },
    { groupId: "orders-order-expired", Listener: OrderExpiredListener },
    { groupId: "orders-payment-created", Listener: PaymentCreatedListener },
];

const consumers = registry.map(({ groupId }) => createConsumer(groupId));

export const startListeners = async () => {
    await Promise.all(consumers.map((c) => c.connect()));
    await Promise.all(
        registry.map(({ Listener }, i) => new Listener(consumers[i]!).listen())
    );
};

export const stopListeners = async () => {
    await Promise.all(consumers.map((c) => c.disconnect()));
};
