import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "../../utils/zodResolver.js";

import {
  UserRound,
  Mail,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  MailCheck,
} from "lucide-react";

import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import PasswordInput from "../../components/auth/PasswordInput";

import useAuthStore from "../../stores/authStore";
import { registerSchema } from "../../validators/auth.validator";

export default function RegisterPage() {
  const navigate = useNavigate();

  const [verificationRequired, setVerificationRequired] =
    useState(false);

  const [registeredEmail, setRegisteredEmail] = useState("");

  const registerUser = useAuthStore((state) => state.register);
  const isLoading = useAuthStore((state) => state.isLoading);
  const error = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  const password = watch("password") || "";

  const requirements = [
    {
      label: "At least 8 characters",
      valid: password.length >= 8,
    },
    {
      label: "Uppercase and lowercase letters",
      valid:
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password),
    },
    {
      label: "At least one number",
      valid: /[0-9]/.test(password),
    },
    {
      label: "At least one special character",
      valid: /[^A-Za-z0-9]/.test(password),
    },
  ];

  useEffect(() => {
    clearError();
  }, [clearError]);

  async function onSubmit(values) {
    const result = await registerUser({
      fullName: values.fullName,
      email: values.email,
      password: values.password,
    });

    if (!result.success) return;

    if (result.requiresVerification) {
      setRegisteredEmail(values.email);
      setVerificationRequired(true);
      return;
    }

    navigate(
      result.user.role === "admin"
        ? "/admin"
        : "/account",
      { replace: true }
    );
  }

  if (verificationRequired) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-16 w-16
          items-center justify-center rounded-full
          bg-accent-light text-accent">
          <MailCheck size={30} />
        </div>

        <h1 className="text-2xl font-bold text-ink">
          Verify your email
        </h1>

        <p className="text-sm text-muted">
          A verification email has been requested for
        </p>

        <p className="break-all font-semibold text-ink">
          {registeredEmail}
        </p>

        <p className="text-sm text-muted">
          Follow the verification link before signing in.
          Check your spam folder if necessary.
        </p>

        <Button
          fullWidth
          onClick={() => navigate("/login")}
        >
          Back to sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-xs font-semibold
          uppercase tracking-widest text-accent">
          Get started
        </p>

        <h1 className="text-3xl font-bold text-ink">
          Create your account
        </h1>

        <p className="mt-2 text-sm text-muted">
          Start creating personalised print products.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg
            border border-red-200 bg-red-50 p-3
            text-sm text-danger"
        >
          <AlertCircle size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        noValidate
      >
        <Input
          label="Full name"
          placeholder="Enter your full name"
          autoComplete="name"
          icon={UserRound}
          error={errors.fullName?.message}
          {...register("fullName")}
        />

        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          icon={Mail}
          error={errors.email?.message}
          {...register("email")}
        />

        <PasswordInput
          label="Password"
          placeholder="Create a strong password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />

        <div className="grid grid-cols-1 gap-2
          rounded-lg bg-background p-3">
          {requirements.map((requirement) => (
            <div
              key={requirement.label}
              className={`flex items-center gap-2 text-xs
                ${
                  requirement.valid
                    ? "text-accent"
                    : "text-muted"
                }`}
            >
              <CheckCircle2 size={14} />
              {requirement.label}
            </div>
          ))}
        </div>

        <PasswordInput
          label="Confirm password"
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <div>
          <label className="flex items-start gap-2
            text-sm text-muted">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 accent-primary"
              {...register("acceptTerms")}
            />

            <span>
              I agree to the{" "}
              <Link
                to="/terms"
                target="_blank"
                className="font-medium text-accent"
              >
                Terms & Conditions
              </Link>
              {" "}and{" "}
              <Link
                to="/privacy"
                target="_blank"
                className="font-medium text-accent"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>

          {errors.acceptTerms && (
            <p className="mt-1 text-xs text-danger">
              {errors.acceptTerms.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={isLoading}
        >
          Create account
          <ArrowRight size={17} />
        </Button>
      </form>

      <div className="border-t border-line pt-5
        text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-accent hover:underline"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}
