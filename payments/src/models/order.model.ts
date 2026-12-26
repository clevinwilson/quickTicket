import { Schema, model, type InferSchemaType, type HydratedDocument } from "mongoose";
import { OrderStatus } from "@quickticket/common";
export { OrderStatus };

/**
 * The payments service's own copy of an order. It is not created through an API:
 * it is filled from the order.created / order.canceled events, so a payment can
 * be checked against the order without calling the orders service. Only the
 * fields payments needs are kept.
 *
 * The id is the order's id in the orders service: save it as `_id` when the
 * event arrives, e.g. Order.create({ _id: data.id, ... }).
 */
const orderSchema = new Schema(
    {
        // The user who made the order: only this user may pay for it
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
        // Amount to charge, copied from the ticket price in the order.created event
        price: {
            type: Number,
            required: true,
            min: 0,
        },
        // Version of the order in the orders service, copied from its events
        version: {
            type: Number,
            required: true,
            default: 0,
        },
    },
    {
        timestamps: true,
        versionKey: false, // the version comes from the orders service, mongoose must not manage it
        toJSON: {
            transform(_doc, ret: Record<string, any>) {
                ret.id = ret._id;
                delete ret._id;
                return ret;
            },
        },
    }
);

export type IOrder = InferSchemaType<typeof orderSchema>;
export type OrderDoc = HydratedDocument<IOrder>;

// Third argument: the collection is named "orders" explicitly
export const Order = model("Order", orderSchema, "orders");
