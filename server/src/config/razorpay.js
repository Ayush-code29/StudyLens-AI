
import Razorpay from "razorpay";
import {
  env,
  assertRazorpayConfigured
} from "./env.js";

let razorpayInstance;

export function getRazorpay() {
  if (!razorpayInstance) {
    assertRazorpayConfigured();

    razorpayInstance = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET
    });
  }

  return razorpayInstance;
}
