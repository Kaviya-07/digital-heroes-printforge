import {
  useEffect,
  useState,
} from "react";

import {
  UserRound,
  Save,
} from "lucide-react";

import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";

import useAccountData from "../../hooks/useAccountData";

import {
  getProfile,
  updateProfile,
} from "../../services/account.service";

import {
  getErrorMessage,
} from "../../utils/checkoutUtils";

export default function ProfilePage() {
  const {
    data,
    loading,
    error,
    reload,
  } = useAccountData(getProfile);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    companyName: "",
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (!data) return;

    const profile = data.profile || data;

    setForm({
      fullName: profile.full_name || "",
      phone: profile.phone || "",
      companyName: profile.company_name || "",
    });
  }, [data]);

  function updateField(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setMessage("");
    setSaveError("");

    try {
      if (form.fullName.trim().length < 2) {
        throw new Error(
          "Enter a valid full name."
        );
      }

      await updateProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        companyName: form.companyName.trim(),
      });

      setMessage("Profile updated successfully.");

      reload();
    } catch (error) {
      setSaveError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Loader message="Loading profile..." />;
  }

  if (error) {
    return (
      <div className="rounded-xl bg-white p-6">
        <p className="text-danger">{error}</p>

        <button
          onClick={reload}
          className="mt-3 text-accent underline"
        >
          Try again
        </button>
      </div>
    );
  }

  const profile = data?.profile || data || {};

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-3xl font-bold text-primary">
          My profile
        </h1>

        <p className="mt-2 text-muted">
          Manage your personal and business details.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border
          border-line bg-white p-6"
      >
        <div className="mb-6 flex items-center
          gap-4 border-b border-line pb-6">

          <div className="flex h-16 w-16
            items-center justify-center
            rounded-full bg-primary-light">

            <UserRound
              size={30}
              className="text-primary"
            />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-primary">
              {profile.full_name || "Customer account"}
            </h2>

            <p className="text-sm text-muted">
              PrintForge customer
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1
          gap-5 sm:grid-cols-2">

          <Input
            label="Full name"
            required
            value={form.fullName}
            onChange={(event) =>
              updateField("fullName", event.target.value)
            }
          />

          <Input
            label="Email address"
            value={
              data?.email ||
              data?.user?.email ||
              profile.email ||
              "Managed by authentication"
            }
            disabled
          />

          <Input
            label="Phone number"
            type="tel"
            value={form.phone}
            onChange={(event) =>
              updateField("phone", event.target.value)
            }
          />

          <Input
            label="Company name"
            value={form.companyName}
            onChange={(event) =>
              updateField(
                "companyName",
                event.target.value
              )
            }
          />
        </div>

        {message && (
          <p className="mt-5 rounded-lg
            bg-accent-light p-3 text-accent">

            {message}
          </p>
        )}

        {saveError && (
          <p className="mt-5 rounded-lg
            bg-red-50 p-3 text-danger">

            {saveError}
          </p>
        )}

        <div className="mt-6 flex justify-end">
          <Button
            type="submit"
            loading={saving}
          >
            <Save size={17} />
            Save changes
          </Button>
        </div>
      </form>
    </div>
  );
}