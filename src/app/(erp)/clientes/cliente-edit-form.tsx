"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  CUSTOMER_TYPE_OPTIONS,
  EC_PHONE_PREFIX,
  EC_PHONE_SUFFIX_LEN,
  ecuadorMobilePhoneFromSuffix,
  isCompleteEcuadorMobileSuffix,
  isPlausibleEmail,
  parseFormIdKind,
  phoneSuffixFromStored,
} from "@/lib/cliente-contact-form";
import { ID_KIND_LENGTH, normalizeIdDigits, validateIdDocument } from "@/lib/id-document";
import { updateCustomer } from "@/services/cliente.service";

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 text-sm text-brand-inkStrong placeholder:text-brand-inkSubtle outline-none focus:border-slate-300 focus:bg-white focus:ring-2 focus:ring-primary/20";

const requiredMark = <span className="ml-1 text-red-500" aria-hidden>*</span>;

const ID_KIND_OPTIONS = [
  { value: "Cedula", label: "Cédula" },
  { value: "Ruc", label: "RUC" },
];

export type ClienteEditFormInitial = {
  idKind: string;
  idNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  customerType: string;
  birthday: string;
};

export function ClienteEditForm({
  customerId,
  initial,
}: {
  customerId: number;
  initial: ClienteEditFormInitial;
}) {
  const router = useRouter();
  const initialPhoneSuffix = useMemo(() => phoneSuffixFromStored(initial.phone), [initial.phone]);
  const [idKind, setIdKind] = useState(initial.idKind);
  const [idNumber, setIdNumber] = useState(initial.idNumber);
  const [firstName, setFirstName] = useState(initial.firstName);
  const [lastName, setLastName] = useState(initial.lastName);
  const [phoneSuffix, setPhoneSuffix] = useState(() => phoneSuffixFromStored(initial.phone));
  const [email, setEmail] = useState(initial.email);
  const [city, setCity] = useState(initial.city);
  const [address, setAddress] = useState(initial.address);
  const [customerType, setCustomerType] = useState(initial.customerType);
  const [birthday, setBirthday] = useState(initial.birthday);

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idNumberError, setIdNumberError] = useState<string | null>(null);
  const [firstNameError, setFirstNameError] = useState<string | null>(null);
  const [lastNameError, setLastNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [cityError, setCityError] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);

  const customerTypeOptions = useMemo((): Array<{ value: string; label: string }> => {
    const opts: Array<{ value: string; label: string }> = CUSTOMER_TYPE_OPTIONS.map((o) => ({
      value: String(o.value),
      label: o.label,
    }));
    if (customerType && !opts.some((o) => o.value === customerType)) {
      opts.unshift({ value: customerType, label: customerType });
    }
    return opts;
  }, [customerType]);

  function validateIdNumberOrSetError(): boolean {
    const kind = parseFormIdKind(idKind);
    if (!kind) {
      setIdNumberError("Tipo de documento inválido.");
      return false;
    }
    const res = validateIdDocument(kind, idNumber);
    if (!res.ok) {
      setIdNumberError(res.error);
      return false;
    }
    setIdNumberError(null);
    return true;
  }

  function validateFormFields(): boolean {
    setFirstNameError(null);
    setLastNameError(null);
    setPhoneError(null);
    setEmailError(null);
    setCityError(null);
    setAddressError(null);

    let ok = true;
    if (!firstName.trim()) {
      setFirstNameError("Indica los nombres.");
      ok = false;
    }
    if (!lastName.trim()) {
      setLastNameError("Indica los apellidos.");
      ok = false;
    }
    if (!validateIdNumberOrSetError()) {
      ok = false;
    }
    if (!isCompleteEcuadorMobileSuffix(phoneSuffix)) {
      setPhoneError("El celular debe tener 10 dígitos: 09 y otros 8 números.");
      ok = false;
    }
    if (!email.trim()) {
      setEmailError("Indica el correo.");
      ok = false;
    } else if (!isPlausibleEmail(email)) {
      setEmailError("Indica un correo válido.");
      ok = false;
    }
    if (!city.trim()) {
      setCityError("Indica la ciudad.");
      ok = false;
    }
    if (!address.trim()) {
      setAddressError("Indica la dirección.");
      ok = false;
    }
    return ok;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!validateFormFields()) return;
    setPending(true);
    try {
      const res = await updateCustomer(customerId, {
        idKind,
        idNumber,
        firstName,
        lastName,
        phone: ecuadorMobilePhoneFromSuffix(phoneSuffix),
        email,
        city,
        address,
        customerType,
        birthday,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push(`/clientes/${customerId}`);
    } finally {
      setPending(false);
    }
  }

  const fieldErrorInput = (hasError: boolean) =>
    hasError ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200/40" : "";

  const canSave = useMemo(() => {
    if (!firstName.trim() || !lastName.trim() || !isCompleteEcuadorMobileSuffix(phoneSuffix)) return false;
    if (!email.trim() || !isPlausibleEmail(email) || !city.trim() || !address.trim()) return false;
    if (!customerType.trim()) return false;
    const kind = parseFormIdKind(idKind);
    if (!kind) return false;
    return validateIdDocument(kind, idNumber).ok;
  }, [firstName, lastName, phoneSuffix, email, city, address, customerType, idKind, idNumber]);

  const isDirty = useMemo(() => {
    const norm = (v: string | null | undefined) => (v ?? "").trim();
    if (norm(idKind) !== norm(initial.idKind)) return true;
    if (normalizeIdDigits(idNumber) !== normalizeIdDigits(initial.idNumber)) return true;
    if (norm(firstName) !== norm(initial.firstName)) return true;
    if (norm(lastName) !== norm(initial.lastName)) return true;
    if (normalizeIdDigits(phoneSuffix) !== normalizeIdDigits(initialPhoneSuffix)) return true;
    if (norm(email) !== norm(initial.email)) return true;
    if (norm(city) !== norm(initial.city)) return true;
    if (norm(address) !== norm(initial.address)) return true;
    if (norm(customerType) !== norm(initial.customerType)) return true;
    if (norm(birthday) !== norm(initial.birthday)) return true;
    return false;
  }, [
    idKind,
    idNumber,
    firstName,
    lastName,
    phoneSuffix,
    email,
    city,
    address,
    customerType,
    birthday,
    initialPhoneSuffix,
    initial.idKind,
    initial.idNumber,
    initial.firstName,
    initial.lastName,
    initial.email,
    initial.city,
    initial.address,
    initial.customerType,
    initial.birthday,
  ]);

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <label className="block text-sm font-medium text-brand-ink" htmlFor="edit-firstName">
            Nombres
            {requiredMark}
          </label>
          <input
            id="edit-firstName"
            name="firstName"
            className={`${inputClassName} ${fieldErrorInput(Boolean(firstNameError))}`}
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => {
              setFirstName(e.target.value);
              if (firstNameError) setFirstNameError(null);
            }}
            aria-invalid={firstNameError ? true : undefined}
            aria-describedby={firstNameError ? "edit-firstName-hint" : undefined}
          />
          {firstNameError ? (
            <p id="edit-firstName-hint" className="text-sm text-rose-700" role="alert">
              {firstNameError}
            </p>
          ) : null}
        </div>
        <div className="space-y-2 sm:col-span-2">
          <label className="block text-sm font-medium text-brand-ink" htmlFor="edit-lastName">
            Apellidos
            {requiredMark}
          </label>
          <input
            id="edit-lastName"
            name="lastName"
            className={`${inputClassName} ${fieldErrorInput(Boolean(lastNameError))}`}
            autoComplete="family-name"
            value={lastName}
            onChange={(e) => {
              setLastName(e.target.value);
              if (lastNameError) setLastNameError(null);
            }}
            aria-invalid={lastNameError ? true : undefined}
            aria-describedby={lastNameError ? "edit-lastName-hint" : undefined}
          />
          {lastNameError ? (
            <p id="edit-lastName-hint" className="text-sm text-rose-700" role="alert">
              {lastNameError}
            </p>
          ) : null}
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-brand-ink" htmlFor="edit-idKind">
            Tipo de documento
            {requiredMark}
          </label>
          <Select
            ariaLabel="Tipo de documento (obligatorio)"
            options={ID_KIND_OPTIONS}
            value={idKind}
            onChange={(v) => {
              setIdKind(v);
              const k = parseFormIdKind(v);
              if (k) {
                setIdNumber((prev) => normalizeIdDigits(prev).slice(0, ID_KIND_LENGTH[k]));
              }
              setIdNumberError(null);
            }}
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-brand-ink" htmlFor="edit-idNumber">
            Número de documento
            {requiredMark}
          </label>
          <input
            id="edit-idNumber"
            name="idNumber"
            className={`${inputClassName} ${fieldErrorInput(Boolean(idNumberError))}`}
            inputMode="numeric"
            autoComplete="off"
            value={idNumber}
            onChange={(e) => {
              const k = parseFormIdKind(idKind);
              const max = k ? ID_KIND_LENGTH[k] : 13;
              setIdNumber(normalizeIdDigits(e.target.value).slice(0, max));
              if (idNumberError) setIdNumberError(null);
            }}
            onBlur={() => {
              if (!idNumber.trim()) {
                setIdNumberError(null);
                return;
              }
              validateIdNumberOrSetError();
            }}
            placeholder={idKind === "Ruc" ? "13 dígitos, termina en 001" : "10 dígitos"}
            maxLength={idKind === "Ruc" ? 13 : 10}
            aria-invalid={idNumberError ? true : undefined}
            aria-describedby={idNumberError ? "edit-idNumber-hint" : undefined}
          />
          {idNumberError ? (
            <p id="edit-idNumber-hint" className="text-sm text-rose-700" role="alert">
              {idNumberError}
            </p>
          ) : null}
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-brand-ink" htmlFor="edit-phone">
            Celular
            {requiredMark}
          </label>
          <div
            className={`flex h-11 w-full overflow-hidden rounded-xl border bg-slate-50/80 text-sm transition-colors focus-within:border-slate-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/20 ${
              phoneError
                ? "border-rose-300 focus-within:border-rose-400 focus-within:ring-rose-200/40"
                : "border-slate-200/90"
            }`}
          >
            <span
              className="flex shrink-0 items-center border-r border-slate-200/90 px-3 font-semibold tabular-nums text-brand-inkStrong"
              aria-hidden
            >
              {EC_PHONE_PREFIX}
            </span>
            <input
              id="edit-phone"
              name="phone"
              className="min-w-0 flex-1 border-0 bg-transparent px-3 text-brand-inkStrong outline-none placeholder:text-brand-inkSubtle"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={EC_PHONE_SUFFIX_LEN}
              placeholder="12345678"
              value={phoneSuffix}
              onChange={(e) => {
                setPhoneSuffix(normalizeIdDigits(e.target.value).slice(0, EC_PHONE_SUFFIX_LEN));
                if (phoneError) setPhoneError(null);
              }}
              aria-invalid={phoneError ? true : undefined}
              aria-describedby={phoneError ? "edit-phone-hint" : undefined}
            />
          </div>
          {phoneError ? (
            <p id="edit-phone-hint" className="text-sm text-rose-700" role="alert">
              {phoneError}
            </p>
          ) : null}
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-brand-ink" htmlFor="edit-email">
            Correo
            {requiredMark}
          </label>
          <input
            id="edit-email"
            name="email"
            type="email"
            className={`${inputClassName} ${fieldErrorInput(Boolean(emailError))}`}
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(null);
            }}
            placeholder="ejemplo@correo.com"
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? "edit-email-hint" : undefined}
          />
          {emailError ? (
            <p id="edit-email-hint" className="text-sm text-rose-700" role="alert">
              {emailError}
            </p>
          ) : null}
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-brand-ink" htmlFor="edit-customerType">
            Tipo de cliente
            {requiredMark}
          </label>
          <Select
            ariaLabel="Tipo de cliente"
            options={customerTypeOptions}
            value={customerType}
            onChange={(v) => setCustomerType(v)}
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <label className="block text-sm font-medium text-brand-ink" htmlFor="edit-city">
            Ciudad
            {requiredMark}
          </label>
          <input
            id="edit-city"
            name="city"
            className={`${inputClassName} ${fieldErrorInput(Boolean(cityError))}`}
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              if (cityError) setCityError(null);
            }}
            placeholder="Ej. Quito"
            autoComplete="address-level2"
            aria-invalid={cityError ? true : undefined}
            aria-describedby={cityError ? "edit-city-hint" : undefined}
          />
          {cityError ? (
            <p id="edit-city-hint" className="text-sm text-rose-700" role="alert">
              {cityError}
            </p>
          ) : null}
        </div>
        <div className="space-y-2 sm:col-span-2">
          <label className="block text-sm font-medium text-brand-ink" htmlFor="edit-address">
            Dirección
            {requiredMark}
          </label>
          <input
            id="edit-address"
            name="address"
            className={`${inputClassName} ${fieldErrorInput(Boolean(addressError))}`}
            autoComplete="street-address"
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              if (addressError) setAddressError(null);
            }}
            placeholder="Calle principal N123 y secundaria"
            aria-invalid={addressError ? true : undefined}
            aria-describedby={addressError ? "edit-address-hint" : undefined}
          />
          {addressError ? (
            <p id="edit-address-hint" className="text-sm text-rose-700" role="alert">
              {addressError}
            </p>
          ) : null}
        </div>
        <div className="space-y-2 sm:col-span-2">
          <label className="block text-sm font-medium text-brand-ink" htmlFor="edit-birthday">
            Fecha de nacimiento
          </label>
          <input
            id="edit-birthday"
            name="birthday"
            type="date"
            className={inputClassName}
            value={birthday}
            onChange={(e) => setBirthday(e.target.value)}
          />
          <p className="text-sm text-brand-inkMuted">Opcional. Déjala vacía si no aplica.</p>
        </div>
      </div>

      {error ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm text-rose-800" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex w-full flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          className="h-11 rounded-xl"
          disabled={pending}
          onClick={() => router.push(`/clientes/${customerId}`)}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={pending || !canSave || !isDirty}
          title={
            pending
              ? undefined
              : !isDirty
                ? "No hay cambios que guardar."
                : !canSave
                  ? "Completa todos los campos obligatorios para habilitar el guardado."
                  : undefined
          }
          className="ml-auto h-11 rounded-xl bg-brand-cyan px-6 text-brand-ink shadow-[0_0_24px_rgba(0,229,255,0.35)]"
        >
          {pending ? "Guardando…" : "Guardar cambios"}
        </Button>
      </div>
    </form>
  );
}
