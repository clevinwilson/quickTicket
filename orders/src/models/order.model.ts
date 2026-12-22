import { Schema, model, type InferSchemaType } from "mongoose";
import { OrderStatus } from "@quickticket/common";
export { OrderStatus };

const orderSchema = new Schema(
    {
        // The id of the user who made the order (from req.currentUser.id)
        userId: {
            type: String,
            required: true,
        },
        status: {
            type: String,
            required: true,
            enum: Object.values(OrderStatus),
            default: OrderStatus.Created,
        },
        // When the reservation runs out if the order is not paid
        expiresAt: {
            type: Date,
            required: true,
        },
        // Reference to the Ticket collection: populate("ticket") swaps the id for the document
        ticket: {
            type: Schema.Types.ObjectId,
            ref: "Ticket",
            required: true,
        },
    },
    {
        timestamps: true,
        versionKey: "version",       // store the version as `version` instead of `__v`
        optimisticConcurrency: true, // bump it on every save() and reject writes based on a stale version
        toJSON: {
            transform(_doc, ret: Record<string, any>) {
                ret.id = ret._id;
                delete ret._id;
                return ret;
            },
        },
        statics: {
            /**
             * True if the ticket already has an active order, meaning one that is
             * not cancelled. Used to stop the same ticket being ordered twice.
             *
             *   if (await Order.isReserved(ticket.id)) { ... }
             */
            async isReserved(ticketId: string): Promise<boolean> {
                const existingOrder = await this.exists({
                    ticket: ticketId,
                    status: {
                        $in: [OrderStatus.Created, OrderStatus.AwaitingPayment, OrderStatus.Complete],
                    },
                });

                return existingOrder !== null;
            },
        },
    }
);

export type IOrder = InferSchemaType<typeof orderSchema>;
export type OrderDoc = InstanceType<typeof Order>; // from the model, so it knows the `version` key

export const Order = model("Order", orderSchema);
