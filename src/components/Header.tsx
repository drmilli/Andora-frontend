import React, { useState, useContext, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { getPageTitle } from "../lib/pageTitles";

import { Bell, Wallet, Menu, ChevronLeft,  Upload, Search } from "lucide-react";

import { AppContext } from "@/Context/AppContext";
import { isCampaignStrategist } from "@/lib/roles";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { GetMedia, uploadMedia } from "@/services/artist/media";
import type { GetMediaResponse } from "@/types/artist/media";


type HeaderProps = {
  title?: string;
  placeholder?: string;
  showSearch?: boolean;
  onSearch?: (query: string) => void;
  onMenuClick?: () => void;
};

// ---- Campaign flow types ----
type CampaignStep = "method" | "selectSong" | "package" | "uploadSong";



type PackageOption = {
  id: string;
  name: string;
  duration: string;
  influencers: number;
  price: string;
};



const genre = [
  { name: "Rock" },
  { name: "Pop" },
  { name: "Hip-Hop" },
  { name: "R&B" },
  { name: "Country" },
  { name: "Afrobeat" },
  { name: "Electronic" },
  { name: "Gospel" },
  { name: "Amapiano" },
  { name: "House" },
  { name: "Hiphop" },
  { name: "Reggae" },
  { name: "Soul" },
  { name: "Folk" },
  { name: "Blues" },
  { name: "Jazz" },
  { name: "Classical" },
  { name: "Country" },
  { name: "Dancehall" }
];
const packages: PackageOption[] = [
  { id: "starter", name: "Starter Push", duration: "14 days", influencers: 2, price: "₦ 32,000.00" },
  { id: "medium", name: "Medium Push", duration: "30 days", influencers: 4, price: "₦ 50,000.00" },
  { id: "pro", name: "Pro Push", duration: "60 days", influencers: 6, price: "₦ 100,000.00" },
];

export const Header: React.FC<HeaderProps> = ({ showSearch = true, onMenuClick, }) => {
  const context = useContext(AppContext);
  const role = context?.user?.role?.toLowerCase();
  const navigate = useNavigate();

  const { pathname } = useLocation();
  // Campaign modal state
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<CampaignStep>("method");
  const [loading, setLoading] = useState(false);
  const [medias, setMedia] = useState<GetMediaResponse[]>([]);
  const [selectedSong, setSelectedSong] = useState<GetMediaResponse | null>(null);
  const [selectedPackage, setSelectedPackage] = useState<PackageOption | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    artist_name: "",
    genre: "",
    file: null as File | null,
    description: "",

  });


console.log(loading)
  function openCampaignModal() {
    setStep("method");
    setSelectedSong(null);
    setSelectedPackage(null);
    setOpen(true);
  }

  function goBack() {
    if (step === "selectSong") setStep("method");
    else if (step === "package") setStep("selectSong");
  }

  function handleSelectSong(media: GetMediaResponse) {
    setSelectedSong(media);
    setStep("package");
  }

  // Hand off to the Campaigns page, which collects genre, goal and brief,
  // shows the cost and submits the campaign for strategist review
  function handleLaunchCampaign() {
    if (!selectedSong || !selectedPackage) return;
    setOpen(false);
    navigate("/dashboard/campaigns", {
      state: { startCampaign: { tier: selectedPackage.id.toUpperCase(), mediaId: selectedSong.id } },
    });
  }

  const [strategistSearch, setStrategistSearch] = useState("");

  useEffect(() => {
    const loadMedia = async () => {
      try {
        setLoading(true);
        const response = await GetMedia();
        console.log("Media API response:", response);
        setMedia(response);
      } catch (error) {
        console.error("Error fetching requests:", error);
      } finally {
        setLoading(false);
      }
    };

    loadMedia();
  }, []);

  const handleUploadMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    try{
    const res = await uploadMedia(formData);
    console.log("res:", res);
    navigate("/dashboard");
    }catch(err){
      console.log(err);

    }
  };
  return (
    <header
      className="flex items-center justify-between p-6 pb-3 border-b border-gray-900 bg-black"
      role="banner"
      aria-label="Page header"
    >
      <div className="flex items-center gap-4 sm:gap-6">
        <button
          type="button"
          className="md:hidden text-gray-400 hover:text-white focus:outline-none"
          onClick={onMenuClick}
          aria-label="Toggle menu"
        >
          <Menu size={24} />
        </button>

        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-wide uppercase truncate max-w-[200px] sm:max-w-none">
          {getPageTitle(pathname)}
        </h1>

        <div className="hidden sm:block text-sm text-gray-400" />
      </div>

      <div className="flex items-center gap-4">
        {isCampaignStrategist(role) ? (
          <form
            role="search"
            className="relative hidden sm:block"
            onSubmit={(e) => {
              e.preventDefault();
              const q = strategistSearch.trim();
              if (!q) return;
              // Search every submission (any status) by song or artist
              navigate("/dashboard/song-submissions", { state: { search: q, view: "all" } });
            }}
          >
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
            <label htmlFor="strategist-search" className="sr-only">Search submissions</label>
            <input
              id="strategist-search"
              type="search"
              value={strategistSearch}
              onChange={(e) => setStrategistSearch(e.target.value)}
              placeholder="Search songs or artists"
              className="w-56 rounded-lg border border-gray-800 bg-[#0D0B07] py-2 pl-9 pr-3 text-sm text-gray-200 placeholder:text-gray-500 focus:border-[#A67102] focus:outline-none"
            />
          </form>
        ) : (
          showSearch &&
          role !== "influencer" &&
          role !== "station" &&  pathname == "/dashboard" &&  (
            <div className="hidden sm:block">
              <button
                onClick={openCampaignModal}
                className="bg-[#A67102] hover:bg-[#8a5e02] transition-colors text-white px-5 py-2 rounded-lg text-sm font-medium"
              >
                Start Campaign
              </button>
            </div>
          )
        )}

        <Link
          to="/dashboard/notifications"
          aria-label="Notifications"
          className="p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-900 focus:outline-none md:hidden"
        >
          <Bell size={18} />
        </Link>

        {!isCampaignStrategist(role) && (
          <Link
            to="/dashboard/wallet"
            aria-label="Wallet"
            className="p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-900 focus:outline-none md:hidden"
          >
            <Wallet size={18} />
          </Link>
        )}
      </div>

      {/* ----------- START CAMPAIGN MODAL ----------- */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[#0D0B07] border border-gray-800 text-white sm:max-w-md p-0 overflow-hidden">
          <div className="p-4">
            {/* Back button (hidden on first step) */}
            {step !== "method" ? (
              <button
                onClick={goBack}
                className="flex items-center gap-1 text-gray-400 hover:text-white text-sm mb-4"
              >
                <ChevronLeft size={16} />
                Back
              </button>
            ) : (
              <div className="h-5 mb-4" />
            )}

            <DialogHeader className="mb-1">
              <DialogTitle className="text-white text-xl font-semibold">
                {step === "uploadSong" ? "Upload a new song" : "Start a new campaign"}
              </DialogTitle>
            </DialogHeader>
            <p className="text-gray-500 text-xs uppercase tracking-wide mb-6">
              {step === "uploadSong" ? "Please fill the form below " : "A strategist reviews your track, then Audora assigns influencers based on your package."}
            </p>

            {/* upload a new song */}
            {step === "uploadSong" && (
              <div className="flex flex-col gap-3  max-h-80 overflow-y-auto pr-1">
                <form action="" className="flex flex-col gap-3" onSubmit={handleUploadMedia}>
                  <div className="space-y-2">
                    <label htmlFor="artist_name">Artist Name</label>
                    <input type="text" id="artist_name" name="artist_name" className="w-full mt-2  bg-transparent border border-gray-700 rounded-lg px-4 py-3 text-gray-400 focus:outline-none focus:border-[#A67102]" onChange={(e) => setFormData((prev) => ({ ...prev, artist_name: e.target.value }))} />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="song_name">Song Title</label>
                    <input type="text" id="song_title" name="title" className="w-full  mt-2 bg-transparent border border-gray-700 rounded-lg px-4 py-3 text-gray-400 focus:outline-none focus:border-[#A67102]" onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))} />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="artist_name">Genre</label>
                    <select
                      name="genre"
                      defaultValue={""}
                      className="w-full bg-transparent mt-2 border border-gray-700 rounded-lg px-4 py-3 text-gray-400 focus:outline-none focus:border-[#A67102]"
                      onChange={(e) => setFormData((prev) => ({ ...prev, genre: e.target.value }))}
                    >
                      {genre.map((item, idx) => (
                        <option key={idx} value={item.name} className="bg-[#12131e] font-normal text-white/40">
                          {item.name}
                        </option>
                      ))}

                    </select>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="artist_name">Description</label>
                    <input type="text" id="song_title" name="description" className="w-full mt-2  bg-transparent border border-gray-700 rounded-lg px-4 py-3 text-gray-400 focus:outline-none focus:border-[#A67102]" onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))} />
                  </div>


                  <div className="space-y-2">
                    <label className="text-white text-sm mb-1 ">Upload Song
                      <div className="relative border-2 border-dashed border-gray-600 mt-2 rounded-lg p-6 text-center hover:border-[#A67102] transition-colors">
                        {/* Hidden file input */}
                        <input
                          type="file"
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          accept="audio/*,video/*"
                          name="file"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setFormData((prev) => ({ ...prev, file: file }));
                              console.log("Selected file:", file);
                            }
                          }}
                        />

                        {/* Visual upload area */}
                        <div className="space-y-3">
                          <div className="w-12 h-12 bg-[#1A1A1A] rounded-full flex items-center justify-center mx-auto">
                            <Upload size={24} className="text-[#A67102]" />
                          </div>

                          <p className="text-sm text-white font-medium">
                            Click to upload your song
                          </p>

                          <p className="text-xs text-gray-500">
                            MP3 or WAV (Max 200MB)
                          </p>
                        </div>
                      </div>
                    </label>
                  </div>

                  <button className="w-full bg-[#A67102] hover:bg-[#8B6001] transition-colors text-white font-semibold rounded-lg py-3 mt-4">
                    Continue
                  </button>

                </form>

              </div>
            )}
            {step === "method" && (
              <div className="grid grid-cols-1 gap-4">

                {/* Select existing song */}
                {/* <button
                  onClick={() => setStep("selectSong")}
                  className="border border-gray-800 hover:border-[#A67102] rounded-xl p-4 text-left transition-colors"
                >
                  <Music size={20} className="text-[#A67102] mb-3" />

                  <p className="text-white font-medium text-sm mb-1">
                    Select from my songs
                  </p>

                  <p className="text-gray-500 text-xs">
                    Promote a track you've already uploaded.
                  </p>
                </button> */}

                {/* Upload new song */}
                <button
                  onClick={() => {
                    // TODO: open upload flow instead
                    setStep("uploadSong");
                  }}
                  className="border border-gray-800 hover:border-[#A67102] rounded-xl p-4 text-left transition-colors"
                >
                  <Upload size={20} className="text-[#A67102] mb-3" />
                  <p className="text-white font-medium text-sm mb-1">Upload new song</p>
                  <p className="text-gray-500 text-xs">Add a new track and promote it.</p>
                </button>
              </div>
            )}

            {step === "selectSong" && (
              <div className="flex flex-col gap-3 max-h-80 overflow-y-auto pr-1">
                {medias.map((media) => (
                  <button
                    key={media.id}
                    onClick={() => handleSelectSong(media)}
                    className="flex items-center gap-3 border border-gray-800 hover:border-[#A67102] rounded-xl p-3 text-left transition-colors"
                  >
                    {/* <img
                      src={media.image}
                      alt={media.title}
                      className="w-10 h-10 rounded-lg object-cover"
                    /> */}
                    <div>
                      <p className="text-white text-sm font-medium">{media.title}</p>
                      {/* <p className="text-gray-500 text-xs">
                        {media.genre} • {media.duration}
                      </p> */}
                    </div>
                  </button>
                ))}
              </div>
            )}

           
            {step === "package" && (
              <div className="flex flex-col gap-3">
                {packages.map((pkg) => (
                  <button
                    key={pkg.id}
                    onClick={() => setSelectedPackage(pkg)}
                    className={`flex items-center justify-between border rounded-xl p-4 text-left transition-colors ${selectedPackage?.id === pkg.id
                      ? "border-[#A67102] bg-[#A67102]/10"
                      : "border-gray-800 hover:border-[#A67102]"
                      }`}
                  >
                    <div>
                      <p className="text-white text-sm font-medium">
                        {pkg.name}{" "}
                        <span className="text-gray-500 font-normal">{pkg.duration}</span>
                      </p>
                      <p className="text-gray-500 text-xs">Influencer ({pkg.influencers})</p>
                    </div>
                    <p className="text-white text-sm font-semibold whitespace-nowrap">
                      {pkg.price}
                    </p>
                  </button>
                ))}

                <button
                  onClick={handleLaunchCampaign}
                  disabled={!selectedPackage}
                  className="mt-2 bg-[#A67102] hover:bg-[#8a5e02] disabled:opacity-40 disabled:cursor-not-allowed text-white py-3 rounded-lg font-medium text-sm transition-colors"
                >
                  Continue
                </button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
};

export default Header;