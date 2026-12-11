import * as React from "react";
import { Plus, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { creditUserWallet, fetchUsers } from "@/services/admin/adminService";
import type { AdminUser } from "@/types/admin/admin";
import { apiErrorMessage, formatNaira } from "@/lib/influencer";

const MAX_CREDIT = 5_000_000;

const newRequestId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/**
 * "Add funds" for admins: find a user, enter an amount and a reason, confirm.
 * The reason is shown to the user and kept on the ledger entry.
 */
export function AddFundsDialog({ onCredited }: { onCredited?: (message: string) => void }) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<AdminUser[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [user, setUser] = React.useState<AdminUser | null>(null);
  const [amount, setAmount] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [confirming, setConfirming] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  // One id per dialog session: a retry of the same submission credits once
  const requestId = React.useRef(newRequestId());

  const reset = () => {
    setQuery("");
    setResults([]);
    setUser(null);
    setAmount("");
    setReason("");
    setConfirming(false);
    setError(null);
    requestId.current = newRequestId();
  };

  // Debounced user search
  React.useEffect(() => {
    if (!open || user || query.trim().length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        setSearching(true);
        const res = await fetchUsers({ search: query.trim(), limit: 8 });
        setResults(res.data);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [query, open, user]);

  const value = Number(amount);
  const amountError =
    amount === ""
      ? null
      : !Number.isFinite(value) || value <= 0
      ? "Enter an amount above ₦0."
      : value > MAX_CREDIT
      ? `At most ${formatNaira(MAX_CREDIT)} per credit.`
      : null;
  const canReview = !!user && amount !== "" && !amountError && reason.trim().length >= 3;

  const submit = async () => {
    if (!user) return;
    try {
      setSubmitting(true);
      setError(null);
      const res = await creditUserWallet(user.id, {
        amount: Math.round(value * 100) / 100,
        reason: reason.trim(),
        requestId: requestId.current,
      });
      setOpen(false);
      reset();
      onCredited?.(res.message);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not add funds. Try again."));
      setConfirming(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button
        onClick={() => {
          reset();
          setOpen(true);
        }}
        className="bg-[#A67102] hover:bg-[#8a5e02] text-white gap-2"
      >
        <Plus size={16} /> Add funds
      </Button>

      <Dialog open={open} onOpenChange={(o) => { if (!submitting) setOpen(o); }}>
        <DialogContent className="max-w-[480px] border-0 bg-black text-white shadow-lg shadow-white/20">
          <DialogHeader className="pt-4">
            <DialogTitle className="text-xl font-normal">Add funds to a wallet</DialogTitle>
            <p className="text-sm text-gray-400">
              For payments received outside Whop, goodwill credits or corrections. The user is
              notified and the reason is kept on record.
            </p>
          </DialogHeader>

          {!confirming ? (
            <div className="space-y-4 mt-2">
              {/* User */}
              <div className="flex flex-col">
                <label htmlFor="credit-user" className="text-sm mb-1">User</label>
                {user ? (
                  <div className="flex items-center justify-between p-2 bg-zinc-900 border border-zinc-700 rounded-md">
                    <div>
                      <p className="text-sm">{user.username} <span className="text-gray-500 text-xs">({user.role})</span></p>
                      <p className="text-xs text-gray-400">{user.email} · balance {formatNaira(user.walletBalance)}</p>
                    </div>
                    <button type="button" onClick={() => setUser(null)} className="text-xs text-[#A67102] hover:underline">
                      Change
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="relative">
                      <Search size={14} className="absolute left-2.5 top-3 text-gray-500" />
                      <input
                        id="credit-user"
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search username, name or email"
                        className="w-full p-2 pl-8 bg-zinc-900 border border-zinc-700 rounded-md text-white"
                      />
                    </div>
                    {(results.length > 0 || searching) && (
                      <ul className="mt-1 max-h-48 overflow-y-auto rounded-md border border-zinc-800 bg-zinc-950">
                        {searching && <li className="px-3 py-2 text-xs text-gray-500">Searching...</li>}
                        {results.map((u) => (
                          <li key={u.id}>
                            <button
                              type="button"
                              onClick={() => { setUser(u); setResults([]); }}
                              className="w-full text-left px-3 py-2 hover:bg-zinc-900"
                            >
                              <p className="text-sm">{u.username} <span className="text-gray-500 text-xs">({u.role})</span></p>
                              <p className="text-xs text-gray-400">{u.email} · {formatNaira(u.walletBalance)}</p>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    {!searching && query.trim().length >= 2 && results.length === 0 && (
                      <p className="text-xs text-gray-500 mt-1">No users match.</p>
                    )}
                  </>
                )}
              </div>

              {/* Amount */}
              <div className="flex flex-col">
                <label htmlFor="credit-amount" className="text-sm mb-1">Amount (₦)</label>
                <input
                  id="credit-amount"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 20000"
                  className="p-2 bg-zinc-900 border border-zinc-700 rounded-md text-white"
                />
                {amountError && <p className="text-xs text-red-400 mt-1">{amountError}</p>}
              </div>

              {/* Reason */}
              <div className="flex flex-col">
                <label htmlFor="credit-reason" className="text-sm mb-1">Reason (shown to the user)</label>
                <textarea
                  id="credit-reason"
                  rows={3}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Bank transfer received 6 Dec, ref GTB-1234"
                  className="p-2 bg-zinc-900 border border-zinc-700 rounded-md text-white resize-none"
                />
              </div>

              {error && <p className="text-red-400 text-sm" role="alert">{error}</p>}
            </div>
          ) : (
            // Confirmation step: money moves only after this
            <div className="mt-2 rounded-md border border-zinc-800 bg-zinc-950 p-4 text-sm space-y-2">
              <div className="flex justify-between"><span className="text-gray-400">User</span><span>{user?.username}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Amount</span><span className="font-semibold">{formatNaira(value)}</span></div>
              <div className="flex justify-between">
                <span className="text-gray-400">New balance</span>
                <span>{formatNaira((user?.walletBalance ?? 0) + value)}</span>
              </div>
              <div><span className="text-gray-400">Reason</span><p className="mt-1">{reason.trim()}</p></div>
            </div>
          )}

          <DialogFooter className="gap-2">
            {confirming ? (
              <>
                <Button variant="outline" disabled={submitting} onClick={() => setConfirming(false)} className="border-zinc-700 bg-transparent text-white">
                  Back
                </Button>
                <Button disabled={submitting} onClick={submit} className="bg-[#A67102] hover:bg-[#8a5e02] flex-1">
                  {submitting ? "Adding..." : `Confirm & add ${formatNaira(value)}`}
                </Button>
              </>
            ) : (
              <Button disabled={!canReview} onClick={() => setConfirming(true)} className="w-full bg-[#A67102] hover:bg-[#8a5e02] disabled:opacity-50">
                Review
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default AddFundsDialog;
