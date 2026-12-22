import { Schema, model, type InferSchemaType, type HydratedDocument } from "mongoose";

/**
 * The orders service's own copy of a ticket. It is not created through an API:
 * it is filled from the ticket.created / ticket.updated events, so an order can
 * reference a ticket without calling the tickets service. Only the fields the
 * orders service needs are kept.
 */
const ticketSchema = new Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        // Version of the ticket in the tickets service, copied from its events
        version: {
            type: Number,
            required: true,
            default: 0,
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
    },
    {
        timestamps: true,
        versionKey: false, // the version comes from the tickets service, mongoose must not manage it
        toJSON: {
            transform(_doc, ret: Record<string, any>) {
                ret.id = ret._id;
                delete ret._id;
                delete ret.__v;
                return ret;
            },
        },
    }
);

export type ITicket = InferSchemaType<typeof ticketSchema>;
export type TicketDoc = HydratedDocument<ITicket>;

export const Ticket = model("Ticket", ticketSchema);
