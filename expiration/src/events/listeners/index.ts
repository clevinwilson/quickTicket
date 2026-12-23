import { createConsumer } from "../../kafka.ts";
import { OrderCreatedListener } from "./order-created-listener.ts";

// One consumer per listener (a consumer can only run() once).
// groupId is the same on every pod, so pods share the work.
// To add a listener, add one line here.
const registry = [
    { groupId: "expiration-order-created", Listener: OrderCreatedListener },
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
