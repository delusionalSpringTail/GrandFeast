"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Camera,
  LoaderCircle,
  Mail,
  Phone,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { signUp } from "@/lib/auth-client";
import { uploadImageToImgBB } from "@/lib/imgbb";
import {
  Divider,
  FieldError,
  FormAlert,
  PasswordInput,
  inputClassName,
  submitClassName,
} from "./auth-ui";
import {
  MIN_PASSWORD_LENGTH,
  PasswordChecklist,
  isValidPassword,
} from "./password-checklist";
import { authHref, safeCallbackUrl } from "./safe-callback-url";
import { SocialAuthButtons } from "./social-auth-buttons";

type FieldErrors = Partial<
  Record<"name" | "email" | "phone" | "password" | "confirmPassword", string>
>;

/** Loose international check, matching the server phone validator. */
function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!/^\+?[0-9\s\-()]+$/.test(trimmed)) return false;
  if (trimmed.length < 7 || trimmed.length > 20) return false;
  return trimmed.replace(/\D/g, "").length >= 7;
}

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = safeCallbackUrl(searchParams.get("callbackUrl"));

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Please choose a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image size must be 2MB or less.");
      event.target.value = "";
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function handleRemovePhoto() {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const errors: FieldErrors = {};
    if (!name.trim()) errors.name = "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (phone.trim() && !isValidPhone(phone)) {
      errors.phone = "Enter a valid phone number, e.g. +880 1XXX-XXXXXX.";
    }
    if (!isValidPassword(password)) {
      errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters with uppercase, lowercase, and a number.`;
    }
    if (confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setFormError(null);
    setLoading(true);
    let image: string | undefined;
    if (photoFile) {
      try {
        image = await uploadImageToImgBB(photoFile);
      } catch (err) {
        setLoading(false);
        const message =
          err instanceof Error
            ? err.message
            : "Profile photo upload failed. Please try again.";
        setFormError(message);
        toast.error(message);
        return;
      }
    }
    // No role is ever sent: everyone joins as "user" via server defaults.
    const { error } = await signUp.email({
      name: name.trim(),
      email: email.trim(),
      password,
      phone: phone.trim() || undefined,
      image,
      callbackURL: callbackUrl,
    });
    if (error) {
      setLoading(false);
      const message =
        error.message ?? "Account creation failed. Please try again.";
      setFormError(message);
      toast.error(message);
      return;
    }
    toast.success("Account created — log in to continue");
    // autoSignIn is off on the server, so send them to sign in.
    const params = new URLSearchParams({ registered: "1" });
    if (callbackUrl !== "/") params.set("callbackUrl", callbackUrl);
    router.push(`/login?${params.toString()}`);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {formError ? <FormAlert tone="error" message={formError} /> : null}

      <SocialAuthButtons callbackUrl={callbackUrl} />
      <Divider />

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/40 p-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChange}
            className="hidden"
            aria-label="Profile photo"
          />
          <div className="flex min-w-0 items-center gap-3">
            {photoPreview ? (
              // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
              <img
                src={photoPreview}
                alt="Selected profile preview"
                className="size-12 shrink-0 rounded-full border border-border object-cover"
              />
            ) : (
              <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Camera aria-hidden="true" className="size-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {photoFile ? photoFile.name : "Profile photo (optional)"}
              </p>
              <p className="text-xs text-muted-foreground">
                JPG, PNG or WebP, up to 2MB
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl border border-input bg-background px-3.5 py-1.5 text-xs font-semibold shadow-xs outline-none transition hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 motion-reduce:transition-none"
            >
              {photoFile ? "Change" : "Add"}
            </button>
            {photoFile ? (
              <button
                type="button"
                onClick={handleRemovePhoto}
                aria-label="Remove photo"
                className="rounded-xl border border-input bg-background p-1.5 text-muted-foreground shadow-xs outline-none transition hover:border-destructive/40 hover:text-destructive focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 motion-reduce:transition-none"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="relative space-y-1.5">
          <label htmlFor="register-name" className="text-sm font-medium">
            Full name
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="Alex Morgan"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? "register-name-error" : undefined}
            className={`${inputClassName} pr-10`}
          />
          <User aria-hidden="true" className="pointer-events-none absolute top-12 right-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" />
          <FieldError id="register-name-error" message={fieldErrors.name} />
        </div>

        <div className="relative space-y-1.5">
          <label htmlFor="register-email" className="text-sm font-medium">
            Email
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
            className={`${inputClassName} pr-10`}
          />
          <Mail aria-hidden="true" className="pointer-events-none absolute top-12 right-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" />
          <FieldError id="register-email-error" message={fieldErrors.email} />
        </div>

        <div className="relative space-y-1.5">
          <label htmlFor="register-phone" className="text-sm font-medium">
            Phone number{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            id="register-phone"
            type="tel"
            autoComplete="tel"
            placeholder="+880 1XXX-XXXXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={Boolean(fieldErrors.phone)}
            aria-describedby={fieldErrors.phone ? "register-phone-error" : undefined}
            className={`${inputClassName} pr-10`}
          />
          <Phone aria-hidden="true" className="pointer-events-none absolute top-12 right-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" />
          <FieldError id="register-phone-error" message={fieldErrors.phone} />
        </div>

        <div className="relative space-y-1.5">
          <label htmlFor="register-password" className="text-sm font-medium">
            Password
          </label>
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onFocus={() => setPasswordFocused(true)}
            onBlur={() => setPasswordFocused(false)}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "register-password-error" : undefined}
          />
          {passwordFocused ? <PasswordChecklist password={password} /> : null}
          <FieldError id="register-password-error" message={fieldErrors.password} />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-confirm-password" className="text-sm font-medium">
            Confirm password
          </label>
          <PasswordInput
            id="register-confirm-password"
            autoComplete="new-password"
            placeholder="Repeat your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            aria-describedby={
              fieldErrors.confirmPassword ? "register-confirm-password-error" : undefined
            }
          />
          <FieldError
            id="register-confirm-password-error"
            message={fieldErrors.confirmPassword}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className={submitClassName}
        >
          {loading ? (
            <LoaderCircle aria-hidden="true" className="size-4.5 animate-spin motion-reduce:animate-none" />
          ) : null}
          {loading ? "Creating account…" : "Create account"}
          {!loading ? <ArrowRight aria-hidden="true" className="size-4.5" /> : null}
        </button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={authHref("/login", callbackUrl)}
          className="font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          Sign in
        </Link>
      </p>

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        By creating an account you agree to GrandFeast&apos;s terms of service
        and privacy policy for catering bookings.
      </p>
    </div>
  );
}
