import { useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BRAND, CONTACT, FORM_ENDPOINT, ORDER, PRICES, PRODUCTS } from "@/config/site";
import {
  buildOrderMessage,
  sendOrderToEndpoint,
  validateOrder,
  whatsAppLink,
  type OrderErrors,
} from "@/lib/order";
import { WhatsAppIcon } from "./icons";

export type Selection = Record<string, { size: string; quantity: number }>;

const fieldClass =
  "mt-1.5 block w-full rounded-xl border border-input bg-background px-4 py-3 text-base text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";
const labelClass = "block text-base font-semibold text-foreground";

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm font-medium text-destructive">
      {message}
    </p>
  );
}

const emptyFields = { name: "", mobile: "", district: "", thana: "", area: "", note: "" };

export function OrderForm({
  selection,
  setSelection,
}: {
  selection: Selection;
  setSelection: Dispatch<SetStateAction<Selection>>;
}) {
  const [fields, setFields] = useState(emptyFields);
  const [errors, setErrors] = useState<OrderErrors>({});
  const [sentLink, setSentLink] = useState<string | null>(null);

  const setField = (key: keyof typeof emptyFields, value: string) =>
    setFields((prev) => ({ ...prev, [key]: value }));

  const toggleProduct = (id: string, firstSize: string) =>
    setSelection((prev) => {
      if (prev[id]) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: { size: firstSize, quantity: 1 } };
    });

  const updateProduct = (id: string, patch: Partial<{ size: string; quantity: number }>) =>
    setSelection((prev) => {
      const current = prev[id];
      return current ? { ...prev, [id]: { ...current, ...patch } } : prev;
    });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const items = PRODUCTS.flatMap((product) => {
      const chosen = selection[product.id];
      return chosen
        ? [{ product: product.name, size: chosen.size, quantity: chosen.quantity }]
        : [];
    });
    const result = validateOrder({ ...fields, items });
    if (!result.ok) {
      setErrors(result.errors);
      const first = Object.keys(result.errors)[0];
      if (first) document.getElementById(`order-${first}`)?.focus();
      return;
    }
    const link = whatsAppLink(CONTACT.phone, buildOrderMessage(result.order, BRAND.name));
    setErrors({});
    setSentLink(link);
    window.open(link, "_blank", "noopener,noreferrer");
    if (FORM_ENDPOINT) void sendOrderToEndpoint(FORM_ENDPOINT, result.order);
  };

  if (sentLink) {
    return (
      <div
        role="status"
        className="rounded-3xl border border-leaf/30 bg-card p-8 text-center shadow-soft sm:p-10"
      >
        <CircleCheck className="mx-auto size-14 text-leaf" aria-hidden="true" />
        <h3 className="mt-4 text-2xl font-bold">{ORDER.thanksTitle}</h3>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">{ORDER.thanksText}</p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild variant="whatsapp" size="xl">
            <a href={sentLink} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon /> {ORDER.thanksWhatsapp}
            </a>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xl"
            onClick={() => {
              setSentLink(null);
              setFields(emptyFields);
              setSelection({});
            }}
          >
            {ORDER.thanksAgain}
          </Button>
        </div>
      </div>
    );
  }

  const text = (
    key: "name" | "mobile" | "district" | "thana" | "area",
    label: string,
    extra: { type?: string; inputMode?: "numeric"; autoComplete?: string; placeholder?: string; maxLength: number },
  ) => (
    <div>
      <label htmlFor={`order-${key}`} className={labelClass}>
        {label}
      </label>
      <input
        id={`order-${key}`}
        name={key}
        value={fields[key]}
        onChange={(e) => setField(key, e.target.value)}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={errors[key] ? `order-${key}-error` : undefined}
        className={fieldClass}
        {...extra}
      />
      <FieldError id={`order-${key}-error`} message={errors[key]} />
    </div>
  );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-6 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {text("name", ORDER.name, { autoComplete: "name", maxLength: 100 })}
        {text("mobile", ORDER.mobile, {
          type: "tel",
          inputMode: "numeric",
          autoComplete: "tel",
          placeholder: "01XXXXXXXXX",
          maxLength: 20,
        })}
      </div>

      <fieldset>
        <legend className={labelClass}>{ORDER.address}</legend>
        <div className="mt-3 grid gap-5 sm:grid-cols-3">
          {text("district", ORDER.district, { maxLength: 60 })}
          {text("thana", ORDER.thana, { maxLength: 60 })}
          {text("area", ORDER.area, { maxLength: 200 })}
        </div>
      </fieldset>

      <fieldset>
        <legend className={labelClass}>{ORDER.products}</legend>
        <ul className="mt-3 space-y-3">
          {PRODUCTS.map((product, index) => {
            const chosen = selection[product.id];
            const firstSize = product.sizes[0] ?? "";
            return (
              <li
                key={product.id}
                className={`rounded-2xl border transition-colors ${chosen ? "border-primary bg-secondary/60" : "border-input bg-background"}`}
              >
                <label className="flex cursor-pointer items-center gap-3 px-4 py-3.5 text-base font-medium">
                  <input
                    id={index === 0 ? "order-items" : undefined}
                    type="checkbox"
                    checked={Boolean(chosen)}
                    onChange={() => toggleProduct(product.id, firstSize)}
                    className="size-5 shrink-0 accent-primary"
                  />
                  {product.name}
                </label>
                {chosen && (
                  <div className="grid grid-cols-2 gap-3 px-4 pb-4">
                    <label className="text-sm font-medium text-muted-foreground">
                      {ORDER.size}
                      <select
                        aria-label={`${product.name} ${ORDER.size}`}
                        value={chosen.size}
                        onChange={(e) => updateProduct(product.id, { size: e.target.value })}
                        className={fieldClass}
                      >
                        {product.sizes.map((size) => {
                          const price = PRICES[product.id]?.[size];
                          return (
                            <option key={size} value={size}>
                              {price ? `${size} — ${price}` : size}
                            </option>
                          );
                        })}
                      </select>
                    </label>
                    <label className="text-sm font-medium text-muted-foreground">
                      {ORDER.quantity}
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={99}
                        aria-label={`${product.name} ${ORDER.quantity}`}
                        value={chosen.quantity}
                        onChange={(e) => {
                          const parsed = Math.trunc(Number(e.target.value));
                          updateProduct(product.id, {
                            quantity: Number.isFinite(parsed) ? Math.min(99, Math.max(1, parsed)) : 1,
                          });
                        }}
                        className={fieldClass}
                      />
                    </label>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <FieldError id="order-items-error" message={errors.items} />
      </fieldset>

      <div>
        <label htmlFor="order-note" className={labelClass}>
          {ORDER.note}
        </label>
        <textarea
          id="order-note"
          name="note"
          rows={3}
          maxLength={500}
          value={fields.note}
          onChange={(e) => setField("note", e.target.value)}
          placeholder={ORDER.notePlaceholder}
          className={fieldClass}
        />
        <FieldError id="order-note-error" message={errors.note} />
      </div>

      <Button type="submit" size="xl" className="w-full">
        {ORDER.submit}
      </Button>
    </form>
  );
}
