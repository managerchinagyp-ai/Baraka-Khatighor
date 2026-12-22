import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DELIVERY,
  FORM_ENDPOINT,
  ORDER,
  PRICES,
  PRODUCTS,
  ADDRESS_DATA_URL,
  QUICK_KG,
  type Product,
} from "@/config/site";
import {
  formatTaka,
  itemLabel,
  orderTotals,
  selectionToItems,
  sendOrderToEndpoint,
  toBengaliDigits,
  linePrice,
  priceFor,
  parseKg,
  formatKg,
  deliveryAreaFor,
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

/** Quantity in kg for one product line. */
function LineFields({ product, type, name, line, onChange }: {
  product: Product; type: string; name: string; line: OrderLine;
  onChange: (patch: Partial<OrderLine>) => void;
}) {
  const [typed, setTyped] = useState(String(line.kg));
  const [rounded, setRounded] = useState(false);
  useEffect(() => setTyped(String(line.kg)), [line.kg]);
  const change = (kg: number) => { setTyped(String(kg)); setRounded(false); onChange({ kg }); };
  return <div className="space-y-2">
    <label className="text-sm font-medium text-muted-foreground">{ORDER.quantity}</label>
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
      <Button type="button" variant="outline" aria-label={`${name} ${ORDER.quantityLess}`} disabled={line.kg <= 0.5} onClick={() => change(Math.max(0.5, line.kg - 0.5))}>−</Button>
      <input type="text" inputMode="decimal" aria-label={`${name} ${ORDER.quantity}`} value={typed} className={fieldClass}
        onChange={(e) => { setTyped(e.target.value); const result = parseKg(e.target.value); if (result) { onChange({ kg: result.kg }); setRounded(result.rounded); } }}
        onBlur={() => setTyped(String(line.kg))} />
      <Button type="button" variant="outline" aria-label={`${name} ${ORDER.quantityMore}`} onClick={() => change(line.kg + 0.5)}>+</Button>
    </div>
    <div className="flex flex-wrap gap-2">{QUICK_KG.map((kg) => <Button type="button" key={kg} variant="outline" aria-label={`${name} ${formatKg(kg)}`} onClick={() => change(kg)}>{formatKg(kg)}</Button>)}</div>
    {rounded && <p className="text-sm text-muted-foreground">{ORDER.quantityRounded.replace("{kg}", formatKg(line.kg))}</p>}
    <p className="text-sm font-semibold">{ORDER.linePrice} {formatTaka(linePrice(priceFor(PRICES, product.id, type), line.kg))}</p>
  </div>;
}

const emptyFields = {
  name: "",
  mobile: "",
  district: "",
  thana: "",
  area: "",
  note: "",
};

// Out-of-stock products are left out of the form.
const AVAILABLE = PRODUCTS.filter((product) => product.inStock !== false);


function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 ${strong ? "border-t border-border pt-3 text-lg font-bold" : ""}`}
    >
      <dt className="min-w-0">{label}</dt>
      <dd className={strong ? "text-primary" : "font-semibold"}>{value}</dd>
    </div>
  );
}

export function OrderForm({
  selection,
  setSelection,
}: {
  selection: Selection;
  setSelection: Dispatch<SetStateAction<Selection>>;
}) {
  const [fields, setFields] = useState(emptyFields);
  const [addresses, setAddresses] = useState<Record<string, Record<string, string[]>>>({});
  useEffect(() => {
    const controller = new AbortController();
    void fetch(ADDRESS_DATA_URL, { signal: controller.signal })
      .then((r) => { if (!r.ok) throw new Error("address list"); return r.json(); })
      .then((data: Record<string, Record<string, string[]>>) => setAddresses(data))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const thanas = [...new Set([
    ...Object.keys(addresses[fields.district] ?? {}),
    ...(fields.district === DELIVERY.dhakaDistrict ? DELIVERY.dhakaCityThanas : []),
  ])].sort((a, b) => a.localeCompare(b, "bn"));
  const areas = addresses[fields.district]?.[fields.thana] ?? [];

  const [errors, setErrors] = useState<OrderErrors>({});
  const [sent, setSent] = useState<{ items: string[]; total: number } | null>(null);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  const setField = (key: keyof typeof emptyFields, value: string) =>
    setFields((prev) => ({ ...prev, [key]: value }));

  const firstLine = (_product: Product): OrderLine => ({ kg: 1 });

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

  // What is ticked right now, priced — feeds both the live summary and the order that is sent.
  const items = selectionToItems(AVAILABLE, selection, PRICES);
  const summaryItems = items.filter((item) => !item.typeRequired || item.type);
  const area = deliveryAreaFor(fields.district, fields.thana, DELIVERY);
  const liveTotals = orderTotals(summaryItems, area);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setFailed(false);
    const result = validateOrder({ ...fields, items });
    if (!result.ok) {
      setErrors(result.errors);
      const first = Object.keys(result.errors)[0];
      if (first) document.getElementById(`order-${first}`)?.focus();
      return;
    }
    const totals = orderTotals(result.order.items, area);
    setErrors({});
    setSending(true);
    const delivered = await sendOrderToEndpoint(FORM_ENDPOINT, result.order, totals, area?.name ?? "");
    setSending(false);
    if (!delivered) {
      setFailed(true); // what the customer typed stays in the form
      return;
    }
    setSent({ items: result.order.items.map(itemLabel), total: totals.total });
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
          <p
            data-testid="thanks-total"
            className="mt-3 flex justify-between gap-3 border-t border-border pt-3 text-lg font-bold"
          >
            <span>{ORDER.total}</span>
            <span className="text-primary">{formatTaka(sent.total)}</span>
          </p>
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
        <div className="mt-3 grid gap-5">
          <div><label htmlFor="order-district" className={labelClass}>{ORDER.district}</label>
            <select id="order-district" value={fields.district} className={fieldClass} onChange={(e) => setFields((p) => ({ ...p, district: e.target.value, thana: "", area: "" }))}>
              <option value="">{ORDER.districtPlaceholder}</option>{Object.keys(addresses).map((district) => <option key={district}>{district}</option>)}
            </select><FieldError id="order-district-error" message={errors.district} />
          </div>
          <div><label htmlFor="order-thana" className={labelClass}>{ORDER.thana}</label>
            <select id="order-thana" disabled={!fields.district} value={fields.thana} className={fieldClass} onChange={(e) => setFields((p) => ({ ...p, thana: e.target.value, area: "" }))}>
              <option value="">{fields.district ? ORDER.thanaPlaceholder : ORDER.thanaWaiting}</option>{thanas.map((thana) => <option key={thana}>{thana}</option>)}
            </select><FieldError id="order-thana-error" message={errors.thana} />
          </div>
          <div><label htmlFor="order-area" className={labelClass}>{ORDER.area}</label>
            {areas.length ? <select id="order-area" value={fields.area} className={fieldClass} onChange={(e) => setField("area", e.target.value)}>
              <option value="">{ORDER.areaPlaceholder}</option>{areas.map((area) => <option key={area}>{area}</option>)}
            </select> : <input id="order-area" disabled={!fields.thana} value={fields.area} className={fieldClass} maxLength={200} placeholder={fields.thana ? ORDER.areaTyped : ORDER.areaWaiting} onChange={(e) => setField("area", e.target.value)} />}
            <FieldError id="order-area-error" message={errors.area} />
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend className={labelClass}>{ORDER.products}</legend>
        <ul className="mt-3 space-y-3">
          {AVAILABLE.map((product, index) => {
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
                      type=""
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
                                  type={type}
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
          {ORDER.note} {ORDER.optional}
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

      <section
        aria-labelledby="order-summary-title"
        data-testid="order-summary"
        className="rounded-2xl border border-border bg-secondary/50 p-4 sm:p-5"
      >
        <h3 id="order-summary-title" className="text-lg font-bold">
          {ORDER.summaryTitle}
        </h3>
        {summaryItems.length === 0 ? (
          <p className="mt-2 text-muted-foreground">{ORDER.summaryEmpty}</p>
        ) : (
          <>
            <ul className="mt-3 space-y-2">
              {summaryItems.map((item) => (
                <li
                  key={`${item.product}|${item.type}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3"
                >
                  <span className="min-w-0">{itemLabel(item)}</span>
                  <span className="font-semibold">{formatTaka(item.price)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-2 border-t border-border pt-3">
              <SummaryRow label={ORDER.subtotal} value={formatTaka(liveTotals.subtotal)} />
              <SummaryRow
                label={
                  area
                    ? `${ORDER.deliveryCharge} (${area.name}, ${toBengaliDigits(liveTotals.chargedKg)} ${ORDER.kg})`
                    : ORDER.deliveryCharge
                }
                value={area ? formatTaka(liveTotals.delivery) : ORDER.deliveryPending}
              />
              <SummaryRow label={ORDER.total} value={formatTaka(liveTotals.total)} strong />
            </dl>
          </>
        )}
      </section>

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
