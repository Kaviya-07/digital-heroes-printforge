import {
  useState,
} from "react";

import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Save,
} from "lucide-react";

import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Loader from "../../components/common/Loader";

import useAccountData from "../../hooks/useAccountData";

import {
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  extractList,
} from "../../services/account.service";

import {
  getErrorMessage,
} from "../../utils/checkoutUtils";

function emptyAddress() {
  return {
    addressType: "shipping",
    recipientName: "",
    companyName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "GB",
  };
}

const fields = [
  ["recipientName", "Recipient name", true],
  ["companyName", "Company name", false],
  ["phone", "Phone number", false],
  ["addressLine1", "Address line 1", true],
  ["addressLine2", "Address line 2", false],
  ["city", "City / Town", true],
  ["state", "County / Region", false],
  ["postalCode", "Postcode", true],
];

export default function AddressesPage() {
  const {
    data,
    loading,
    error,
    reload,
  } = useAccountData(getAddresses);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyAddress);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");

  const addresses = extractList(data, "addresses");

  function openCreate() {
    setEditingId(null);
    setForm(emptyAddress());
    setActionError("");
    setMessage("");
    setShowForm(true);
  }

  function openEdit(address) {
    setEditingId(address.id);

    setForm({
      addressType: address.address_type,
      recipientName: address.recipient_name || "",
      companyName: address.company_name || "",
      phone: address.phone || "",
      addressLine1: address.address_line_1 || "",
      addressLine2: address.address_line_2 || "",
      city: address.city || "",
      state: address.state || "",
      postalCode: address.postal_code || "",
      country: "GB",
    });

    setActionError("");
    setMessage("");
    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setBusy(true);
    setActionError("");
    setMessage("");

    try {
      if (editingId) {
        await updateAddress(editingId, form);
      } else {
        await createAddress(form);
      }

      setShowForm(false);
      setEditingId(null);

      setMessage("Address saved successfully.");

      reload();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    if (
      !window.confirm(
        "Delete this saved address?"
      )
    ) {
      return;
    }

    setBusy(true);
    setActionError("");
    setMessage("");

    try {
      await deleteAddress(id);

      if (editingId === id) {
        setShowForm(false);
        setEditingId(null);
      }

      setMessage("Address deleted successfully.");

      reload();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap
        items-center justify-between gap-4">

        <div>
          <h1 className="text-3xl font-bold text-primary">
            Saved addresses
          </h1>

          <p className="mt-2 text-muted">
            Manage your billing and shipping addresses.
          </p>
        </div>

        <Button
          disabled={busy}
          onClick={openCreate}
        >
          <Plus size={17} />
          Add address
        </Button>
      </div>

      {message && (
        <p className="rounded-lg bg-accent-light
          p-4 text-accent">

          {message}
        </p>
      )}

      {actionError && (
        <p className="rounded-lg bg-red-50
          p-4 text-danger">

          {actionError}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border
            border-line bg-white p-6"
        >
          <h2 className="text-lg font-semibold text-primary">
            {editingId ? "Edit address" : "Add address"}
          </h2>

          <div className="mt-5 grid grid-cols-1
            gap-4 sm:grid-cols-2">

            <div>
              <label className="mb-2 block
                text-sm font-medium">

                Address type
              </label>

              <select
                value={form.addressType}
                disabled={busy}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    addressType: event.target.value,
                  }))
                }
                className="w-full rounded-lg
                  border border-line px-3 py-3"
              >
                <option value="billing">Billing</option>
                <option value="shipping">Shipping</option>
              </select>
            </div>

            <Input
              label="Country"
              value="United Kingdom"
              disabled
            />

            {fields.map(([key, label, required]) => (
              <Input
                key={key}
                label={label}
                required={required}
                value={form[key]}
                disabled={busy}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    [key]: event.target.value,
                  }))
                }
              />
            ))}
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              loading={busy}
            >
              <Save size={17} />
              Save address
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <Loader message="Loading addresses..." />
      ) : error ? (
        <div className="rounded-lg bg-red-50 p-4">
          <p className="text-danger">{error}</p>

          <button
            onClick={reload}
            className="mt-2 text-accent underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1
          gap-4 sm:grid-cols-2">

          {addresses.map((address) => (
            <article
              key={address.id}
              className="rounded-xl border
                border-line bg-white p-5"
            >
              <div className="flex items-center gap-2">
                <MapPin
                  size={19}
                  className="text-accent"
                />

                <h2 className="font-semibold
                  capitalize text-primary">

                  {address.address_type} address
                </h2>
              </div>

              <div className="mt-4 space-y-1
                text-sm text-muted">

                <p className="font-medium text-ink">
                  {address.recipient_name}
                </p>

                <p>{address.company_name}</p>
                <p>{address.address_line_1}</p>
                <p>{address.address_line_2}</p>
                <p>{address.city}</p>
                <p>{address.state}</p>
                <p>{address.postal_code}</p>
                <p>United Kingdom</p>
                <p>{address.phone}</p>
              </div>

              <div className="mt-5 flex gap-3
                border-t border-line pt-4">

                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    openEdit(address)
                  }
                >
                  <Pencil size={15} />
                  Edit
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() =>
                    handleDelete(address.id)
                  }
                >
                  <Trash2
                    size={15}
                    className="text-danger"
                  />
                  Delete
                </Button>
              </div>
            </article>
          ))}

          {!addresses.length && (
            <div className="rounded-xl border
              border-dashed border-line bg-white
              p-8 text-center sm:col-span-2">

              <MapPin
                size={32}
                className="mx-auto text-muted"
              />

              <p className="mt-3 text-muted">
                No saved addresses.
              </p>

              <Button
                className="mt-4"
                variant="outline"
                onClick={openCreate}
              >
                Add your first address
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}