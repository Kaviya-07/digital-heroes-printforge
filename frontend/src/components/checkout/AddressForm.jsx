import Input from "../common/Input";

export default function AddressForm({
  title,
  address,
  errors = {},
  onChange,
  disabled = false,
}) {
  function field(
    key,
    label,
    options = {}
  ) {
    return (
      <Input
        label={label}
        name={key}
        value={address[key] || ""}
        error={errors[key]}
        disabled={disabled}
        onChange={(event) =>
          onChange(key, event.target.value)
        }
        {...options}
      />
    );
  }

  return (
    <section className="rounded-xl
      border border-line bg-white p-6">

      <h2 className="text-lg
        font-semibold text-primary">

        {title}
      </h2>

      <div className="mt-5 grid
        grid-cols-1 gap-4 sm:grid-cols-2">

        {field(
          "recipientName",
          "Full name",
          {
            required: true,
            autoComplete: "name",
            maxLength: 150,
          }
        )}

        {field(
          "companyName",
          "Company name",
          {
            autoComplete: "organization",
            maxLength: 150,
          }
        )}

        {field(
          "email",
          "Email address",
          {
            type: "email",
            required: true,
            autoComplete: "email",
          }
        )}

        {field(
          "phone",
          "Phone number",
          {
            type: "tel",
            required: true,
            autoComplete: "tel",
            maxLength: 20,
          }
        )}

        <div className="sm:col-span-2">
          {field(
            "addressLine1",
            "Address line 1",
            {
              required: true,
              autoComplete: "address-line1",
              maxLength: 200,
            }
          )}
        </div>

        <div className="sm:col-span-2">
          {field(
            "addressLine2",
            "Address line 2 (optional)",
            {
              autoComplete: "address-line2",
              maxLength: 200,
            }
          )}
        </div>

        {field(
          "city",
          "City / Town",
          {
            required: true,
            autoComplete: "address-level2",
          }
        )}

        {field(
          "state",
          "County / Region",
          {
            autoComplete: "address-level1",
          }
        )}

        {field(
          "postalCode",
          "Postcode",
          {
            required: true,
            autoComplete: "postal-code",
            maxLength: 10,
          }
        )}

        <div>
          <label className="mb-2 block
            text-sm font-medium text-ink">

            Country
          </label>

          <select
            value="GB"
            disabled
            className="w-full rounded-lg
              border border-line bg-background
              px-3 py-3 text-sm text-muted"
          >
            <option value="GB">
              United Kingdom
            </option>
          </select>
        </div>
      </div>
    </section>
  );
}