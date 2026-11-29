import { useEffect } from "react";
import {
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";

import { useForm } from "react-hook-form";
import { zodResolver } from "../../utils/zodResolver.js";
import { Mail, AlertCircle, ArrowRight } from "lucide-react";

import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import PasswordInput from "../../components/auth/PasswordInput";

import useAuthStore from "../../stores/authStore";
import { loginSchema } from "../../validators/auth.validator";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const login = useAuthStore((state) => state.login);
  const error = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);
  const isLoading = useAuthStore((state) => state.isLoading);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    clearError();
  }, [clearError]);

  async function onSubmit(values) {
    const result = await login(values);

    if (!result.success) return;

    const from = location.state?.from;
    const isSafePath =
      typeof from === "string" &&
      from.startsWith("/") &&
      !from.startsWith("//") &&
      !from.includes("\\");

    if (result.user.role === "admin") {
      navigate("/admin", { replace: true });
      return;
    }

    const destination =
      isSafePath && !from.startsWith("/admin")
        ? from
        : "/account";

    navigate(destination, { replace: true });
  }

  return (
    <div className="space-y-7">
      <div>
        <p className="mb-2 text-xs font-semibold
          uppercase tracking-widest text-accent">
          Welcome back
        </p>

        <h1 className="text-3xl font-bold text-ink">
          Sign in to PrintForge
        </h1>

        <p className="mt-2 text-sm text-muted">
          Manage your designs, orders and print projects.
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
        className="space-y-5"
        noValidate
      >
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
          placeholder="Enter your password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-sm font-medium text-accent
              hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={isLoading}
        >
          Sign in
          <ArrowRight size={17} />
        </Button>
      </form>

      <div className="border-t border-line pt-5
        text-center text-sm text-muted">
        New to PrintForge?{" "}
        <Link
          to="/register"
          state={location.state}
          className="font-semibold text-accent hover:underline"
        >
          Create an account
        </Link>
      </div>
    </div>
  );
}
