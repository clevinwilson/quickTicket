import { Schema, model, type InferSchemaType, type HydratedDocument } from "mongoose";

// Properties required to create a new ticket
interface TicketAttrs {
    title: string;
    price: number;
    userId: string;
}

const ticketSchema = new Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
        // The id of the user who created the ticket (from req.currentUser.id)
        userId: {
            type: String,
            required: true,
        },
    },
    {
        timestamps: true,
        statics: {
            // Type-safe way to create a ticket: Ticket.build({ title, price, userId })
            build(attrs: TicketAttrs) {
                return new this(attrs);
            },
        },
        toJSON: {
            // Shape the JSON returned to clients: expose `id`, hide Mongo internals
            transform(_doc, ret: Record<string, any>) {
                ret.id = ret._id;
                delete ret._id;
                delete ret.__v;
                return ret;
            },
        },
    }
);

// Types inferred from the schema (single source of truth)
export type ITicket = InferSchemaType<typeof ticketSchema>;
export type TicketDoc = HydratedDocument<ITicket>;

export const Ticket = model("Ticket", ticketSchema);
