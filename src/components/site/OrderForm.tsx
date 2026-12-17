import { useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  FORM_ENDPOINT,
  ORDER,
  PRICES,
  PRODUCTS,
  type Product,
} from "@/config/site";
import {
  itemLabel,
  selectionToItems,
  sendOrderToEndpoint,
  validateOrder,
  type OrderErrors,
  type OrderLine,
  type OrderSelection,
} from "@/lib/order";

export type Selection = OrderSelection;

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

/** Size and quantity pickers for one order line; `name` labels them for screen readers. */
function LineFields({
  product,
  name,
  line,
  onChange,
}: {
  product: Product;
  name: string;
  line: OrderLine;
  onChange: (patch: Partial<OrderLine>) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <label className="text-sm font-medium text-muted-foreground">
        {ORDER.size}
        <select
          aria-label={`${name} ${ORDER.size}`}
          value={line.size}
          onChange={(e) => onChange({ size: e.target.value })}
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
          aria-label={`${name} ${ORDER.quantity}`}
          value={line.quantity}
          onChange={(e) => {
            const parsed = Math.trunc(Number(e.target.value));
            onChange({
              quantity: Number.isFinite(parsed) ? Math.min(99, Math.max(1, parsed)) : 1,
            });
          }}
          className={fieldClass}
        />
      </label>
    </div>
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
  const [sent, setSent] = useState<{ items: string[] } | null>(null);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  const setField = (key: keyof typeof emptyFields, value: string) =>
    setFields((prev) => ({ ...prev, [key]: value }));

  const firstLine = (product: Product): OrderLine => ({
    size: product.sizes[0] ?? "",
    quantity: 1,
  });

  const toggleProduct = (product: Product) =>
    setSelection((prev) => {
      if (prev[product.id]) {
        const next = { ...prev };
        delete next[product.id];
        return next;
      }
      return { ...prev, [product.id]: product.types ? {} : { "": firstLine(product) } };
    });

  const toggleType = (product: Product, type: string) =>
    setSelection((prev) => {
      const lines = { ...prev[product.id] };
      if (lines[type]) delete lines[type];
      else lines[type] = firstLine(product);
      return { ...prev, [product.id]: lines };
    });

  const updateLine = (id: string, key: string, patch: Partial<OrderLine>) =>
    setSelection((prev) => {
      const current = prev[id]?.[key];
      return current ? { ...prev, [id]: { ...prev[id], [key]: { ...current, ...patch } } } : prev;
    });

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setFailed(false);
    const result = validateOrder({ ...fields, items: selectionToItems(PRODUCTS, selection) });
    if (!result.ok) {
      setErrors(result.errors);
      const first = Object.keys(result.errors)[0];
      if (first) document.getElementById(`order-${first}`)?.focus();
      return;
    }
    setErrors({});
    setSending(true);
    const delivered = await sendOrderToEndpoint(FORM_ENDPOINT, result.order);
    setSending(false);
    if (!delivered) {
      setFailed(true); // what the customer typed stays in the form
      return;
    }
    setSent({ items: result.order.items.map(itemLabel) });
    setFields(emptyFields);
    setSelection({});
  };

  if (sent) {
    return (
      <div
        role="status"
        className="rounded-3xl border border-leaf/30 bg-card p-8 text-center shadow-soft sm:p-10"
      >
        <CircleCheck className="mx-auto size-14 text-leaf" aria-hidden="true" />
        <h3 className="mt-4 text-2xl font-bold">{ORDER.thanksTitle}</h3>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">{ORDER.thanksText}</p>
        <div className="mx-auto mt-5 max-w-md rounded-2xl bg-secondary/60 p-4 text-left">
          <p className="font-semibold">{ORDER.thanksSummary}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {sent.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="mt-6 flex justify-center">
          <Button type="button" variant="outline" size="xl" onClick={() => setSent(null)}>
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
            const single = chosen?.[""];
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
                    onChange={() => toggleProduct(product)}
                    className="size-5 shrink-0 accent-primary"
                  />
                  {product.name}
                </label>
                {chosen && !product.types && single && (
                  <div className="px-4 pb-4">
                    <LineFields
                      product={product}
                      name={product.name}
                      line={single}
                      onChange={(patch) => updateLine(product.id, "", patch)}
                    />
                  </div>
                )}
                {chosen && product.types && (
                  <fieldset className="px-4 pb-4">
                    <legend className="text-sm font-semibold text-foreground">{ORDER.type}</legend>
                    <ul className="mt-2 space-y-2">
                      {product.types.map((type) => {
                        const line = chosen[type];
                        return (
                          <li
                            key={type}
                            className={`rounded-xl border bg-background ${line ? "border-primary" : "border-input"}`}
                          >
                            <label className="flex cursor-pointer items-center gap-3 px-3.5 py-3 text-base font-medium">
                              <input
                                type="checkbox"
                                checked={Boolean(line)}
                                onChange={() => toggleType(product, type)}
                                className="size-5 shrink-0 accent-primary"
                              />
                              {type}
                            </label>
                            {line && (
                              <div className="px-3.5 pb-3.5">
                                <LineFields
                                  product={product}
                                  name={type}
                                  line={line}
                                  onChange={(patch) => updateLine(product.id, type, patch)}
                                />
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </fieldset>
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

      {failed && (
        <p
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-base font-medium text-destructive"
        >
          {ORDER.errorText}
        </p>
      )}

      <Button type="submit" size="xl" className="w-full" disabled={sending} aria-busy={sending}>
        {sending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        {sending ? ORDER.sending : ORDER.submit}
      </Button>
    </form>
  );
}
