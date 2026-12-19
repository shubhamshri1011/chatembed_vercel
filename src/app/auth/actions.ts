"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

function getSafeValue(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim();
}

export async function signInAction(formData: FormData) {
  const email = getSafeValue(formData, "email");
  const password = getSafeValue(formData, "password");

  if (!email || !password) {
    redirect("/auth/sign-in?error=Email%20and%20password%20are%20required");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/auth/sign-in?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/dashboard");
}

export async function signUpAction(formData: FormData) {
  const email = getSafeValue(formData, "email");
  const password = getSafeValue(formData, "password");
  const fullName = getSafeValue(formData, "full_name");

  if (!email || !password) {
    redirect("/auth/sign-up?error=Email%20and%20password%20are%20required");
  }

  if (password.length < 6) {
    redirect("/auth/sign-up?error=Password%20must%20be%20at%20least%206%20characters");
  }

  const supabase = await createSupabaseServerClient();
  const serviceSupabase = createSupabaseServiceClient();

  const { error } = await serviceSupabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
    },
  });

  if (error) {
    redirect(`/auth/sign-up?error=${encodeURIComponent(error.message)}`);
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    redirect(`/auth/sign-in?message=${encodeURIComponent("Account created. Please sign in.")}`);
  }

  redirect("/dashboard");
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/");
}
