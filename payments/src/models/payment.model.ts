import { Schema, model, type InferSchemaType } from "mongoose";

/**
 * A payment that went through Stripe: which order it paid for, and Stripe's
 * id for the charge, so it can be found in the Stripe dashboard later.
 */
const paymentSchema = new Schema(
    {
        orderId: {
            type: String,
            required: true,
        },
        stripeId: {
            type: String,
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
    }
);

export type IPayment = InferSchemaType<typeof paymentSchema>;

export const Payment = model("Payment", paymentSchema);
export type PaymentDoc = InstanceType<typeof Payment>; 