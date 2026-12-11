import React, { useState, useRef, useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Cover from "../../../assets/influencer/cover.png";
import Nopic from "../../../assets/influencer/nopic.png";
import { Plus } from "lucide-react";
import { fetchProfile, updateProfile, uploadProfileImages } from "@/services/influencer/profile/ProfileService";
import { apiErrorMessage } from "@/lib/influencer";
import type { GetInfluencerProfileResponse, UpdateInfluencerProfilePayload } from "@/types/influencer/profile";


const tabs = [{ value: "Info" }, { value: "Edit" }];

function InfluencerProfile() {
  const [banner, setBanner] = useState<string | null>(null);
  const [profilePreview, setProfilePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<GetInfluencerProfileResponse | null>(null);
  const [formData, setFormData] = useState<UpdateInfluencerProfilePayload>({
    phone: "",
    email: "",
    instagram: "",
    tiktok: "",
    snapchat: "",
    twitter: "",
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  // Files picked but not yet uploaded — sent on Save alongside the text fields
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setBannerFile(file);
    setBanner(URL.createObjectURL(file)); // instant preview
  };

  const handleProfileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProfileFile(file);
    setProfilePreview(URL.createObjectURL(file));
  };


  useEffect(() => {
    const getProfile = async () => {
      try {
        setLoading(true);
        const data = await fetchProfile();
        setProfile(data);
        setFormData({
          phone: data.phone || "",
          email: data.email || "",
          followerCount: data.followerCount ?? "",
          rate: data.rate ?? "",
          instagram: data.instagram || "",
          tiktok: data.tiktok || "",
          snapchat: data.snapchat || "",
          twitter: data.twitter || "",
        });
      } catch (error) {
        console.error("Failed to get profile:", error);
      } finally {
        setLoading(false);
      }
    };
    getProfile();
  }, []);


  //handle submit
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      let updatedProfile = await updateProfile(formData);

      // Images go to a separate multipart endpoint; only call it if one changed
      if (bannerFile || profileFile) {
        updatedProfile = await uploadProfileImages({
          ...(profileFile ? { profilePicture: profileFile } : {}),
          ...(bannerFile ? { coverPicture: bannerFile } : {}),
        });
        setBannerFile(null);
        setProfileFile(null);
      }

      setProfile(updatedProfile);
      setSuccess("Profile updated successfully");
    } catch (err) {
      setError(apiErrorMessage(err, "Failed to update profile"));
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="w-full overflow-x-hidden">
      <div className="flex  max-w-full lg:max-w-sm flex-col gap-6 mt-10">
        <Tabs defaultValue="Info" className="w-full sm:w-[2000px]">
          <TabsList className="flex bg-transparent p-2 gap-2 lg:gap-25">
            {tabs.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="
                  w-auto h-auto px-6 py-3
                  md:w-[50px] md:h-[50px]
                  lg:w-[450px] lg:h-[52px]
                  rounded-none
                  bg-transparent
                  text-white
                  data-[state=active]:bg-transparent
                  data-[state=active]:border-b-amber-500"
              >
                {tab.value}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="Info" className="w-full max-w-5xl">
            <div className="relative w-full mt-10 flex justify-center">
              <div className="relative rounded-lg overflow-hidden shadow-2xl w-full">
                <img src={Cover} alt="" className="w-full max-w-[1032px]" />
              </div>

              {/* Profile section */}
              <div className="absolute bottom-0 left-4 sm:left-8 transform translate-y-1/2 flex items-end gap-4">
                {/* Profile image */}
                <div className="relative">
                  <div className="w-20 h-20 sm:h-32 sm:w-32 rounded-full overflow-hidden border-4 border-gray-900 shadow-xl bg-gray-700">
                    <img
                      src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop"
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Name badge */}
                <div className="px-4 mb-2 rounded shadow-lg">
                  <h2 className="text-white font-bold text-lg whitespace-nowrap">
                    {profile?.username}
                  </h2>
                </div>
              </div>
            </div>

            {/* profile info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 w-full max-w-[1032px] gap-6 sm:gap-10 mt-20 mb-10 p-4">
              <div>
                <div className="mt-6 sm:mt-10">
                  <div>Followers</div>
                  <div>{profile?.followerCount?.toLocaleString("en-NG") ?? "Not set"}</div>
                </div>
                <div className="mt-6 sm:mt-10">
                  <div>Rate per promotion</div>
                  <div>{profile?.rate != null ? `₦${profile.rate.toLocaleString("en-NG")}` : "Negotiable"}</div>
                </div>
                <div className="mt-6 sm:mt-10">
                  <div>Phone Number</div>
                  <div>{profile?.phone}</div>
                </div>
                <div className="mt-6 sm:mt-10">
                  <div>Instagram link</div>
                  <div>{profile?.instagram}</div>
                </div>
                <div className="mt-6 sm:mt-10">
                  <div>TikTok link</div>
                  <div>{profile?.tiktok}</div>
                </div>
              </div>
              <div>
                <div className="mt-6 sm:mt-10">
                  <div>Email</div>
                  <div>{profile?.email}</div>
                </div>
                <div className="mt-6 sm:mt-10">
                  <div>Snapchat link</div>
                  <div>{profile?.snapchat}</div>
                </div>
                <div className="mt-6 sm:mt-10">
                  <div>Twitter link</div>
                  <div>{profile?.twitter}</div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="Edit" className="w-full max-w-5xl">
            <form onSubmit={handleSubmit}>
              <div className="relative w-full mt-10 flex justify-center">
                <div className="relative rounded-lg overflow-hidden shadow-2xl w-full">
                  <img
                    src={banner ?? profile?.coverPicture ?? Nopic}
                    alt=""
                    className="w-full max-w-[1032px] h-30 sm:h-90 object-cover"
                  />

                  <div className="absolute sm:bottom-25 bottom-5 right-10 sm:right-90 m-4">
                    <label>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        ref={fileInputRef}
                        onChange={handleBannerUpload}
                      />
                      <div className="text-center align-middle m-auto">
                        <Plus className="hidden sm:block w-10 h-10 text-[#B88D35] hover:text-gray-300 cursor-pointer text-center m-auto sm:w-20 sm:h-20" />
                        <p className="hidden sm:block mb-3 text-black sm:text-sm text-xs font-medium">
                          Click the button to upload Image
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          className="sm:hidden block bg-[#B88D35] text-white sm:w-[297px] w-30 border-0"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          Upload Image
                        </Button>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Profile section */}
                <div className="absolute bottom-0 left-4 sm:left-8 transform translate-y-1/2 flex items-end gap-4">
                  {/* Profile image */}
                  <div className="relative">
                    <div className="w-20 h-20 sm:h-32 sm:w-32 rounded-full overflow-hidden border-4 border-gray-900 shadow-xl bg-gray-700">
                      <img
                        src={profilePreview ?? profile?.profilePicture ?? Nopic}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
<div className=" w-full h-full flex items-center justify-center">
  <label className="absolute inset-0 right-35 flex items-center justify-center cursor-pointer">
    <input
      type="file"
      accept="image/*"
      className="hidden"
      onChange={handleProfileUpload}
    />

    <Plus className="w-8 h-8 sm:w-10 sm:h-10 text-[#B88D35] hover:text-gray-300 transition-colors" />
  </label>
</div>


                  {/* Name badge */}
                  <div className="px-4 mb-2 rounded shadow-lg">
                    <h2 className="text-white font-bold text-lg whitespace-nowrap">
                      {profile?.username}
                    </h2>
                  </div>
                </div>
              </div>

              {/* profile form for ful name,phone number and email intsagram link*/}
              <div className="w-full max-w-[1032px] mt-20 mb-10 p-4">
                <div>
                  <div className="mt-6 sm:mt-10">
                    <div className="mb-2">Followers</div>
                    <input
                      type="number"
                      min={0}
                      className="border border-gray-300 rounded px-4 py-2 w-full"
                      value={formData.followerCount ?? ""}
                      onChange={(e) => setFormData((prev) => ({ ...prev, followerCount: e.target.value }))}
                      placeholder="e.g. 346000"
                    />
                    <p className="text-xs text-gray-400 mt-1">Shown to artists browsing for promoters.</p>
                  </div>
                  <div className="mt-6 sm:mt-10">
                    <div className="mb-2">Rate per promotion (₦)</div>
                    <input
                      type="number"
                      min={0}
                      className="border border-gray-300 rounded px-4 py-2 w-full"
                      value={formData.rate ?? ""}
                      onChange={(e) => setFormData((prev) => ({ ...prev, rate: e.target.value }))}
                      placeholder="e.g. 20000"
                    />
                    <p className="text-xs text-gray-400 mt-1">Leave blank to show "Negotiable".</p>
                  </div>
                  <div className="mt-6 sm:mt-10">
                    <div className="mb-2">Phone Number</div>
                    <input
                      type="text"
                      className="border border-gray-300 rounded px-4 py-2 w-full"
                      value={formData.phone || ""}
                      name="phone"
                      onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="mt-6 sm:mt-10">
                    <div className="mb-2">Email</div>
                    <input
                      type="text"
                      className="border border-gray-300 rounded px-4 py-2 w-full"
                      value={formData.email || ""}
                      name="email"
                      onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="mt-6 sm:mt-10">
                    <div className="mb-2">Instagram link</div>
                    <input
                      type="text"
                      className="border border-gray-300 rounded px-4 py-2 w-full"
                      value={formData.instagram || ""}
                      name="instagram"
                      onChange={(e) => setFormData((prev) => ({ ...prev, instagram: e.target.value }))}
                    />
                  </div>
                  <div className="mt-6 sm:mt-10">
                    <div className="mb-2">TikTok link</div>
                    <input
                      type="text"
                      className="border border-gray-300 rounded px-4 py-2 w-full"
                      value={formData.tiktok || ""}
                      name="tiktok"
                      onChange={(e) => setFormData((prev) => ({ ...prev, tiktok: e.target.value }))}
                    />
                  </div>
                  <div className="mt-6 sm:mt-10">
                    <div className="mb-2">Snapchat link</div>
                    <input
                      type="text"
                      className="border border-gray-300 rounded px-4 py-2 w-full"
                      value={formData.snapchat || ""}
                      name="snapchat"
                      onChange={(e) => setFormData((prev) => ({ ...prev, snapchat: e.target.value }))}
                    />
                  </div>

                  <div className="mt-6 sm:mt-10">
                    <div className="mb-2">Twitter link</div>
                    <input
                      type="text"
                      className="border border-gray-300 rounded px-4 py-2 w-full"
                      value={formData.twitter || ""}
                      name="twitter"
                      onChange={(e) => setFormData((prev) => ({ ...prev, twitter: e.target.value }))}
                    />
                  </div>

                  <div className="mt-6 sm:mt-10 mb-10">
                    {error && (
                      <p className="text-red-400 text-sm mb-3" role="alert">{error}</p>
                    )}
                    {success && (
                      <p className="text-green-500 text-sm mb-3">{success}</p>
                    )}
                    <Button
                      type="submit"
                      disabled={loading}
                      variant="outline"
                      className="bg-[#B88D35] text-white w-full border-0"
                    >
                      {loading ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>

                </div>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default InfluencerProfile;
