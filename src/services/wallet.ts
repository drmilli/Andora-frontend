import api from "../lib/axios";

export interface Wallet {
  id: string;
  balance: number;
  userId: string;
}

export const getWallet = async (): Promise<Wallet> => {
  const res = await api.get("/wallet");
  return res.data;
};

/**
 * Start a Whop deposit. Send the user to `authorization_url`; Whop brings
 * them back to /dashboard/wallet?reference=...&payment=pay_..., where
 * verifyDeposit runs.
 */
export const startDeposit = async (
  amount: number
): Promise<{ authorization_url: string; reference: string }> => {
  const res = await api.post("/wallet/fund", { amount });
  return res.data;
};

/**
 * Confirms a deposit with Whop and credits the wallet (safe to call twice).
 * `pending: true` means Whop is still processing; the webhook will credit it.
 */
export const verifyDeposit = async (
  reference: string,
  paymentId?: string | null
): Promise<{ message: string; wallet?: Wallet; pending?: boolean }> => {
  const res = await api.get("/wallet/verify", {
    params: { reference, ...(paymentId ? { payment: paymentId } : {}) },
  });
  return res.data;
};
