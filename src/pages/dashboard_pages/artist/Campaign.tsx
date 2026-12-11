import { Frown } from "lucide-react";
import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Campaign as CampaignType, CampaignPackage } from "@/types/artist/campaign";
import {
  cancelCampaign,
  checkoutCampaign,
  confirmCampaignCheckout,
  fetchCampaignPackages,
  fetchCampaigns,
} from "@/services/artist/campaigns";
import { getWallet } from "@/services/wallet";
import { getUserMedia } from "@/services/media";
import type { Media } from "@/types/media";
import { apiErrorMessage, formatNaira, platformIcon } from "@/lib/influencer";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CAMPAIGN_GOALS, GENRES } from "@/lib/genres";

const statusStyles: Record<CampaignType["status"], string> = {
  PENDING_REVIEW: "bg-blue-500/15 text-blue-300",
  DECLINED: "bg-red-500/15 text-red-400",
  ACTIVE: "bg-[#A67102]/20 text-[#A67102]",
  COMPLETED: "bg-gray-700/40 text-gray-300",
  CANCELLED: "bg-gray-800 text-gray-500",
};

const statusLabel: Record<CampaignType["status"], string> = {
  PENDING_REVIEW: "In review",
  DECLINED: "Declined",
  ACTIVE: "Active",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const Campaign: React.FC = () => {
  const [packages, setPackages] = React.useState<CampaignPackage[]>([]);
  const [campaigns, setCampaigns] = React.useState<CampaignType[]>([]);
  const [media, setMedia] = React.useState<Media[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const [tier, setTier] = React.useState<CampaignPackage["tier"] | "">("");
  const [mediaId, setMediaId] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [genre, setGenre] = React.useState("");
  const [goal, setGoal] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [balance, setBalance] = React.useState<number | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [cancelling, setCancelling] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [pkgs, list, wallet] = await Promise.all([
        fetchCampaignPackages(),
        fetchCampaigns(1, 50),
        getWallet().catch(() => null),
      ]);
      setPackages(pkgs);
      setCampaigns(list.data);
      if (wallet) setBalance(wallet.balance);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not load your campaigns"));
    } finally {
      setLoading(false);
    }
  }, []);

  // Back from Whop (?reference=...&payment=pay_...&status=...): confirm the
  // payment and submit the campaign it paid for before loading the list, so
  // it shows up straight away
  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const reference = params.get("reference");
    const paymentId = params.get("payment");
    const whopStatus = params.get("status");
    const run = async () => {
      if (reference) {
        navigate(location.pathname, { replace: true });
        try {
          if (whopStatus === "canceled" || whopStatus === "failed") {
            setError("Payment was not completed, so the campaign wasn't submitted. You have not been charged.");
          } else {
            const res = await confirmCampaignCheckout(reference, paymentId);
            if (res.pending) {
              setNotice(
                "Payment is processing. Your campaign will be submitted for review automatically once it clears; refresh in a minute."
              );
            } else {
              setNotice(
                `Payment received. ${formatNaira(res.campaign.budget)} is held from your wallet and your campaign is in review; it goes live once a strategist approves it. If it's declined you're refunded in full.`
              );
            }
          }
        } catch (err) {
          setError(
            apiErrorMessage(err, "We couldn't confirm that payment yet. If you were charged, refresh in a minute; the money will be in your wallet.")
          );
        }
      }
      await load();
    };
    run();
    // Only on first load: the reference is cleared from the URL above
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    getUserMedia()
      .then(setMedia)
      .catch(() => setMedia([]));
  }, []);

  const openDialog = (preselect?: CampaignPackage["tier"], preselectMedia?: string) => {
    setTier(preselect ?? "");
    setMediaId(preselectMedia ?? "");
    setMessage("");
    setGenre("");
    setGoal("");
    setError(null);
    setNotice(null);
    setOpen(true);
    getWallet()
      .then((w) => setBalance(w.balance))
      .catch(() => {});
  };

  // Arriving from the header's "Start Campaign" flow with a song and package picked
  // From the header (song + package) or My Songs / Song Details (song, maybe package)
  const handoff = (location.state as { startCampaign?: { tier?: CampaignPackage["tier"]; mediaId: string } } | null)?.startCampaign;
  React.useEffect(() => {
    if (!handoff) return;
    openDialog(handoff.tier, handoff.mediaId);
    navigate(location.pathname, { replace: true, state: null });
    // Run once per handoff
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handoff?.tier, handoff?.mediaId]);

  // Use the track's own genre when it has one
  const selectedMedia = media.find((m) => m.id === mediaId);

  const submit = async () => {
    if (!tier) {
      setError("Pick a package first.");
      return;
    }
    if (!mediaId) {
      setError("Pick the track you want to promote.");
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      const result = await checkoutCampaign({
        tier,
        mediaId,
        genre: genre || undefined,
        goal: goal || undefined,
        message: message.trim() || undefined,
      });
      if (result.paid === "whop") {
        // Whop brings the artist back here with ?reference=...&payment=...
        window.location.assign(result.authorization_url);
        return;
      }
      setOpen(false);
      setNotice(
        `Submitted for review. ${formatNaira(result.campaign.budget)} is held from your wallet; a strategist will review your track and the campaign goes live once approved. If it's declined you're refunded in full.`
      );
      await load();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not start the campaign"));
    } finally {
      setSubmitting(false);
    }
  };

  const onCancel = async (campaign: CampaignType) => {
    const question =
      campaign.status === "PENDING_REVIEW"
        ? `Withdraw this campaign? It hasn't been reviewed yet, so the full ${formatNaira(campaign.budget)} is refunded.`
        : "Cancel this campaign? Requests no influencer has accepted yet are refunded; accepted work keeps running.";
    if (!window.confirm(question)) return;
    try {
      setCancelling(campaign.id);
      setError(null);
      const res = await cancelCampaign(campaign.id);
      setNotice(res.message);
      await load();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not cancel the campaign"));
    } finally {
      setCancelling(null);
    }
  };

  const selected = packages.find((p) => p.tier === tier);
  // What Whop will charge if the wallet doesn't cover the package (min ₦100)
  const shortfall =
    selected && balance !== null && balance < selected.budget
      ? Math.max(Math.round((selected.budget - balance) * 100) / 100, 100)
      : 0;

  return (
    <div className="w-full pb-28 md:pb-0">
     
      <div className="rounded-2xl p-2 mb-2">
        <div className="flex justify-between items-start mb-5 flex-wrap gap-3">
          <div>
            <h3 className="text-white text-lg font-semibold mb-1">Start a new campaign</h3>
            <p className="text-gray-500 text-xs uppercase tracking-wide">
              A strategist reviews your track, then Audora assigns influencers based on your package.
            </p>
          </div>

        </div>

        {notice && <p className="text-green-500 text-sm mb-3">{notice}</p>}
        {error && !open && (
          <p className="text-red-400 text-sm mb-3" role="alert">
            {error}
          </p>
        )}

      </div>

      {/* Campaigns */}
      <div className="bg-[#0D0B07] rounded-2xl border border-gray-900 overflow-hidden">
        {loading ? (
          <p className="text-gray-400 text-sm px-6 py-10">Loading your campaigns...</p>
        ) : campaigns.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-6">
            <div className="w-16 h-16 rounded-full border-2 border-gray-700 flex items-center justify-center mb-5">
              <Frown size={28} className="text-gray-500" />
            </div>
            <p className="text-gray-400 text-sm mb-5">
              Oops!! Nothing to see here, Click the "Start Campaign" button to start
            </p>
            <button
              onClick={() => openDialog()}
              className="border border-[#A67102] text-[#A67102] hover:bg-[#A67102]/10 text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
            >
              Start Campaign
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-gray-500 text-xs uppercase tracking-wide border-b border-gray-900">
                  <th className="px-6 py-4 font-medium">Track</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium">Influencers</th>
                  <th className="px-6 py-4 font-medium">Progress</th>
                  <th className="px-6 py-4 font-medium">Budget</th>
                  <th className="px-6 py-4 font-medium">Started</th>
                  <th className="px-6 py-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b border-gray-900 last:border-0 hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-3">
                        <span className="text-white font-medium">
                          {c.media?.title ?? "No track attached"}
                        </span>
                      </div>
                      <span className="text-gray-500 text-xs">
                        {c.tier} &bull; {c.durationDays} days
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      <span
                        className={`text-[11px] px-3 py-1 rounded-full font-medium ${statusStyles[c.status]}`}
                      >
                        {statusLabel[c.status]}
                      </span>
                      {c.status === "DECLINED" && c.declineTitle && (
                        <p className="mt-1 max-w-[220px] text-[11px] text-gray-400" title={c.declineReason ?? undefined}>
                          {c.declineTitle}: {c.declineReason}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-1">
                        {c.requests.slice(0, 4).map((r) => (
                          <img
                            key={r.id}
                            src={platformIcon(r.platform)}
                            alt={r.platform}
                            title={`${r.influencer.username} — ${r.status}`}
                            className="w-4 h-4 object-contain"
                          />
                        ))}
                        <span className="text-gray-300 ml-1">{c.assigned}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#A67102]"
                            style={{ width: `${c.progress}%` }}
                          />
                        </div>
                        <span className="text-gray-400 text-xs">{c.progress}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-3 text-gray-300">{formatNaira(c.budget)}</td>
                    <td className="px-6 py-3 text-gray-300">
                      {c.status === "PENDING_REVIEW" || c.status === "DECLINED"
                        ? "—"
                        : new Date(c.startedAt).toLocaleDateString("en-GB")}
                    </td>
                    <td className="px-6 py-3 text-right">
                      {c.status === "ACTIVE" || c.status === "PENDING_REVIEW" ? (
                        <button
                          onClick={() => onCancel(c)}
                          disabled={cancelling === c.id}
                          className="text-xs text-gray-300 border border-zinc-700 rounded-md px-3 py-1.5 hover:bg-zinc-900 disabled:opacity-40"
                        >
                          {cancelling === c.id ? "Working..." : c.status === "PENDING_REVIEW" ? "Withdraw" : "Cancel"}
                        </button>
                      ) : (
                        <span className="text-gray-600 text-xs">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Start Campaign dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[500px] border-0 bg-black text-white shadow-lg shadow-white/20">
          <DialogHeader className="pt-4">
            <DialogTitle className="text-xl font-normal">Start a campaign</DialogTitle>
            <p className="text-sm text-gray-400">
              A strategist reviews your track first. Once approved, Audora picks the influencers.
            </p>
          </DialogHeader>

          <form className="space-y-4 mt-2 w-75 sm:w-full">
            <div className="flex flex-col">
              <label htmlFor="campaign-tier" className="text-sm mb-1">
                Package
              </label>
              <select
                id="campaign-tier"
                value={tier}
                onChange={(e) => setTier(e.target.value as CampaignPackage["tier"])}
                className="p-2 bg-zinc-900 border border-zinc-700 rounded-md text-white"
              >
                <option value="">Select a package</option>
                {packages.map((p) => (
                  <option key={p.tier} value={p.tier}>
                    {p.name} — {formatNaira(p.budget)} ({p.influencerCount} influencers,{" "}
                    {p.durationDays} days)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col">
              <label htmlFor="campaign-media" className="text-sm mb-1">
                Track
              </label>
              <select
                id="campaign-media"
                value={mediaId}
                onChange={(e) => setMediaId(e.target.value)}
                className="p-2 bg-zinc-900 border border-zinc-700 rounded-md text-white"
              >
                <option value="">Select a track</option>
                {media.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title || "Untitled"} ({m.type})
                  </option>
                ))}
              </select>
            </div>

            {media.length === 0 && (
              <p className="text-xs text-gray-400">Upload a track first (My Songs) to start a campaign.</p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col">
                <label htmlFor="campaign-genre" className="text-sm mb-1">Genre</label>
                <select
                  id="campaign-genre"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="p-2 bg-zinc-900 border border-zinc-700 rounded-md text-white"
                >
                  <option value="">{selectedMedia?.genre ? `Track genre (${selectedMedia.genre})` : "Select a genre"}</option>
                  {GENRES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col">
                <label htmlFor="campaign-goal" className="text-sm mb-1">Goal</label>
                <select
                  id="campaign-goal"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  className="p-2 bg-zinc-900 border border-zinc-700 rounded-md text-white"
                >
                  <option value="">Let influencers decide</option>
                  {CAMPAIGN_GOALS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col">
              <label htmlFor="campaign-message" className="text-sm mb-1">
                Brief (optional)
              </label>
              <textarea
                id="campaign-message"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="p-2 bg-zinc-900 border border-zinc-700 rounded-md text-white resize-none"
                placeholder="Tell the influencers what you want..."
              />
            </div>

            {selected && (
              <div className="rounded-md border border-zinc-800 bg-zinc-950 p-3 text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-400">Package price</span>
                  <span>{formatNaira(selected.budget)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Wallet balance</span>
                  <span>{balance === null ? "—" : formatNaira(balance)}</span>
                </div>
                {shortfall > 0 && (
                  <div className="flex justify-between border-t border-zinc-800 pt-1 font-medium text-[#A67102]">
                    <span>Pay now with Whop</span>
                    <span>{formatNaira(shortfall)}</span>
                  </div>
                )}
              </div>
            )}

            {selected && (
              <p className="text-xs text-gray-400">
                {shortfall > 0 &&
                  `You'll pay ${formatNaira(shortfall)} on Whop to cover the difference; it goes into your wallet and the campaign is submitted when you're brought back. `}
                {formatNaira(selected.budget)} comes out of your wallet and is held
                while a strategist reviews your track. If it's declined, or you withdraw
                before review, you get it all back. Once approved, it's held until each
                influencer finishes; if fewer than {selected.influencerCount} are available
                you're refunded the difference.
              </p>
            )}

            {error && (
              <p className="text-red-400 text-sm" role="alert">
                {error} <Link to="/dashboard/wallet" className="text-[#A67102] underline">Add funds</Link>
              </p>
            )}
          </form>

          <DialogFooter>
            <Button
              disabled={submitting || !tier || !mediaId}
              onClick={submit}
              className="w-full bg-[#A67102] h-[48px] disabled:opacity-50"
            >
              {submitting
                ? shortfall > 0
                  ? "Opening Whop..."
                  : "Submitting..."
                : shortfall > 0
                ? `Pay ${formatNaira(shortfall)} & submit`
                : selected
                ? `Pay ${formatNaira(selected.budget)} from wallet & submit`
                : "Submit for review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Campaign;