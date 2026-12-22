import { Schema, model, type InferSchemaType } from "mongoose";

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
        versionKey: "version",       // store it as `version` instead of `__v`
        optimisticConcurrency: true, // bump it on every save() and reject stale writes
        toJSON: {
            // Shape the JSON returned to clients: expose `id`, hide Mongo internals
            transform(_doc, ret: Record<string, any>) {
                ret.id = ret._id;
                delete ret._id;
                return ret;
            },
        },
    }
);

// Types inferred from the schema (single source of truth)
export type ITicket = InferSchemaType<typeof ticketSchema>;
export type TicketDoc = InstanceType<typeof Ticket>;


export const Ticket = model("Ticket", ticketSchema);
