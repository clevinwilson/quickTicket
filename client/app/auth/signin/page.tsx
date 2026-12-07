import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth-card";
import { SigninForm } from "./signin-form";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function SigninPage() {
  return (
    <AuthCard
      title="Sign in to your account"
      subtitle="Enter your email and password to access your account."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link href="/auth/signup" className="font-medium text-primary hover:underline">
            Sign up 
          </Link>
        </>
      }
    >
      <SigninForm />
    </AuthCard>
  );
}
