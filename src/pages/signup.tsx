import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/auth/AuthLayout";
import { AuthInput } from "../components/auth/AuthInput";
import { AuthButton } from "../components/auth/AuthButton";
import { SocialButton } from "../components/auth/SocialButton";
import { useAuth } from "../hooks/auth/useArtistAuth";
import { CountrySelect } from "@/components/auth/CountrySelect";


export const SignupPage: React.FC = () => {
  const { register, error } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data = await register({
      firstname: String(form.get("firstname")),
      surname: String(form.get("surname")),
      username: String(form.get("username")),
      email: String(form.get("email")),
      role: "artist",
      password: String(form.get("password")),
      password_confirmation: String(form.get("password_confirmation")),
    });
    navigate("/dashboard", {
      state: {
        signupSuccess: true,
        username: data.user?.username || String(form.get("username")),
      },
    });
  };
  return (
    <AuthLayout
      title="Create an Account"
      subtitle="Create an account with audora..."
      maxWidth="xl"
      diskwaveSize="92vw"
    >
      <div className="mt-6">
        <SocialButton>Sign Up with Google</SocialButton>
      </div>

      <div className="relative mt-6 flex items-center">
        <div className="flex-grow border-t border-white/15" />
        <span className="mx-3 text-[0.7rem] uppercase tracking-[0.25em] text-white/50">
          Or
        </span>
        <div className="flex-grow border-t border-white/15" />
      </div>

      <form className="mt-5 space-y-5" onSubmit={handleSubmit}>
        {error && <p className="text-red-500">{error}</p>}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <AuthInput
            label="First Name"
            type="text"
            placeholder="Enter first name"
            required
            name="firstname"
          />
          <AuthInput
            label="Surname"
            type="text"
            placeholder="Enter surname"
            required
            name="surname"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <AuthInput
            label="Username"
            type="text"
            placeholder="Choose a username"
            required
            name="username"
          />
          <AuthInput
            label="Email Address"
            type="email"
            placeholder="you@example.com"
            required
            name="email"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <AuthInput
            label="Password"
            type="password"
            placeholder="Enter password"
            required
            name="password"
          />
          <AuthInput
            label="Re-type Password"
            type="password"
            placeholder="Re-enter password"
            required
            name="password_confirmation"
          />
        </div>

        <AuthInput
          label="Promo code"
          type="text"
          placeholder="Enter promo code"
        />
         <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
           <CountrySelect
             label="Budget"
             name="budget"
             placeholder="Select Budget"
             required
           />
           <CountrySelect
             label="Genre"
             name="genre"
             placeholder="Select Genre"
             required
           />
         </div>
        <label className="flex items-start gap-3 text-xs font-medium text-white/70">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 rounded border-white/40 bg-transparent accent-[#f5b640]"
            required
          />
          <span>
            I have read agree to the{" "}
            <Link
              to="/terms"
              className="text-[#f5b640] transition hover:text-[#ffca52]"
            >
              Terms &amp; Condition.
            </Link>
          </span>
        </label>

        <AuthButton type="submit">Sign Up</AuthButton>
      </form>

      <p className="mt-5 text-center text-xs font-medium text-white/70">
        Already Have Account?{" "}
        <Link
          to="/login"
          className="text-[#f5b640] transition hover:text-[#ffca52]"
        >
          Login
        </Link>
      </p>
    </AuthLayout>
  );
};
