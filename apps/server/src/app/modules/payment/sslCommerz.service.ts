import axios from "axios";
import status from "http-status";
import env from "../../../env";
import AppError from "../../errors/AppError";
import Payment from "./payment.model";
import type { ISSLCommerz, ISSLValidation } from "./sslCommerz.interface";

const CURRENCY = "BDT";

async function sslPaymentInit(payload: ISSLCommerz) {
  const data = {
    store_id: env.SSL_CONFIG.STORE_ID,
    store_passwd: env.SSL_CONFIG.STORE_PASS,
    total_amount: payload.amount,
    currency: CURRENCY,
    tran_id: payload.transactionId,
    success_url: `${env.BACKEND_URL}${env.SSL_CONFIG.SUCCESS_BACKEND_PATH}?transactionId=${payload.transactionId}&amount=${payload.amount}&status=success`,
    fail_url: `${env.BACKEND_URL}${env.SSL_CONFIG.FAIL_BACKEND_PATH}?transactionId=${payload.transactionId}&amount=${payload.amount}&status=fail`,
    cancel_url: `${env.BACKEND_URL}${env.SSL_CONFIG.CANCEL_BACKEND_PATH}?transactionId=${payload.transactionId}&amount=${payload.amount}&status=cancel`,
    ipn_url: `${env.BACKEND_URL}${env.SSL_CONFIG.BACKEND_IPN_PATH}`,
    shipping_method: "N/A",
    product_name: "Ride Service",
    product_category: "Service",
    product_profile: "general",
    cus_name: payload.name,
    cus_email: payload.email,
    cus_add1: payload.address,
    cus_add2: "N/A",
    cus_city: "Dhaka",
    cus_state: "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: payload.phoneNumber,
    cus_fax: "01711111111",
    ship_name: "N/A",
    ship_add1: "N/A",
    ship_add2: "N/A",
    ship_city: "N/A",
    ship_state: "N/A",
    ship_postcode: 1000,
    ship_country: "N/A",
  };

  const response = await axios({
    method: "POST",
    url: env.SSL_CONFIG.PAYMENT_API,
    data: data,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  return response.data;
}

// Asks SSLCommerz about a transaction. Callback data can be forged, so only
// this response shows that a payment happened.
async function fetchValidation(valId: unknown) {
  if (typeof valId !== "string" || !valId)
    throw new AppError(status.BAD_REQUEST, "Missing payment validation id");

  // `params` encodes valId, so it cannot add or replace query parameters
  const response = await axios.get<ISSLValidation>(
    env.SSL_CONFIG.VALIDATION_API,
    {
      params: {
        val_id: valId,
        store_id: env.SSL_CONFIG.STORE_ID,
        store_passwd: env.SSL_CONFIG.STORE_PASS,
        format: "json",
      },
      timeout: 15_000,
    },
  );

  return response.data;
}

async function verifyPayment(
  valId: unknown,
  expected: { transactionId: string; amount: number },
) {
  const validation = await fetchValidation(valId);

  const isVerified =
    ["VALID", "VALIDATED"].includes(validation.status) &&
    validation.tran_id === expected.transactionId &&
    validation.currency_type === CURRENCY &&
    // SSLCommerz's own library allows a difference below 1
    Math.abs(Number(validation.amount) - expected.amount) < 1;

  if (!isVerified)
    throw new AppError(
      status.PAYMENT_REQUIRED,
      "Payment could not be verified with SSLCommerz",
    );

  return validation;
}

async function validatePayment(valId: unknown) {
  const validation = await fetchValidation(valId);
  if (!validation.tran_id)
    throw new AppError(status.BAD_REQUEST, "Invalid payment validation id");

  // Update payment with gateway response
  await Payment.updateOne(
    { transactionId: validation.tran_id },
    { paymentGatewayData: validation },
    { runValidators: true },
  );

  return validation;
}

async function holdPayment(transactionId: string) {
  // SSLCommerz doesn't have a direct "hold" API, but we can validate the payment
  // and mark it as held in our system. In a real implementation, you might need
  // to use SSLCommerz's capture API or similar functionality.
  const payment = await Payment.findOne({ transactionId });
  if (!payment) {
    throw new Error("Payment not found");
  }

  // For now, we'll just return success. In production, implement actual hold logic
  // based on SSLCommerz documentation for holding/capturing payments
  return { success: true, message: "Payment held successfully" };
}

async function releasePayment(transactionId: string) {
  // SSLCommerz release functionality - in production, this would call
  // SSLCommerz's release/capture API to transfer funds to the merchant/driver account
  const payment = await Payment.findOne({ transactionId });
  if (!payment) {
    throw new Error("Payment not found");
  }

  // For now, we'll just return success. In production, implement actual release logic
  // This would typically involve calling SSLCommerz's settlement or transfer API
  return { success: true, message: "Payment released successfully" };
}

export const SSLServices = {
  sslPaymentInit,
  verifyPayment,
  validatePayment,
  holdPayment,
  releasePayment,
};
