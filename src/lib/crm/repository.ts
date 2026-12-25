import { listBookings, type BookingRow } from "@/lib/bookings-store";
import {
  archiveClient,
  createClient,
  getClient,
  getCurrentProfile,
  isSetupError,
  listClients,
  listPhotos,
  saveProfileVersion,
  signPhotoUrls,
  updateClient,
  uploadPhoto,
  deletePhoto,
  type ClientPhoto,
  type ClientRecord,
} from "@/lib/crm-store";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { EXAMPLE_EMAIL, exampleDocument, trialMailboxClient } from "@/lib/crm/example";
import {
  bookingsForClient,
  buildReminders,
  documentFromProfile,
  emailKey,
  encodePhotoMeta,
  londonToday,
  mergeCorrespondence,
  parsePhotoMeta,
  type BookingMatchInput,
  type ClientLetter,
  type CrmDocument,
  type AgreementForm,
  type InvoiceForm,
  type Order,
  type PhotoMeta,
  type Reminder,
} from "@/lib/crm/logic";
import {
  collectInvoiceNumbers,
  collectOrderReferences,
  nextInvoiceNumber,
  nextOrderReference,
  normalizeNumber,
  numberTaken,
} from "@/lib/crm/numbering";
import { buildOverviewClient, type OverviewClient } from "@/lib/crm/overview";
import { persistDecimal } from "@/lib/crm/decimal";

export interface CrmPhoto extends ClientPhoto {
  url: string | null;
  meta: PhotoMeta;
}

export interface ClientSummary {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  heightCm: number | null;
  weightKg: number | null;
  customerCode: string;
  isExample: boolean;
  updatedAt: string;
  thumbnailUrl: string | null;
  initials: string;
  orders: {
    id: string;
    type: Order["type"];
    orderNo: string;
    status: Order["status"];
    orderDate: string;
    deliveryDate: string;
    price: number | null;
    deposit: number | null;
    paidStatus: Order["payment"]["paidStatus"];
    invoiceAmountPaid: number | null;
  }[];
  nextBooking: { id: string; date: string; time: string; service: string } | null;
}

export function fixtureEnabled(): boolean {
  return process.env.CRM_FIXTURE === "1" && process.env.NODE_ENV !== "production";
}

interface FixtureRow {
  client: ClientRecord;
  doc: CrmDocument;
  photos: CrmPhoto[];
}

/** Shared across Next.js route modules so a local fixture save is visible on the next read. */
const fixtureHost = globalThis as typeof globalThis & { __janksCrmFixture?: Map<string, FixtureRow> };
const fixture = fixtureHost.__janksCrmFixture ?? new Map<string, FixtureRow>();
fixtureHost.__janksCrmFixture = fixture;

function ensureFixture() {
  if (fixture.size > 0) return;
  const seeded = exampleDocument();
  const id = "example-james-hart";
  const now = new Date().toISOString();
  fixture.set(id, {
    client: {
      id,
      created_at: now,
      updated_at: now,
      first_name: seeded.client.first_name,
      last_name: seeded.client.last_name,
      email: seeded.client.email,
      phone: seeded.client.phone,
      height_cm: seeded.client.height_cm,
      weight_kg: seeded.client.weight_kg,
      notes: seeded.client.notes,
      archived: false,
    },
    doc: seeded.doc,
    photos: [],
  });
  const trial = trialMailboxClient();
  fixture.set(trial.id, {
    client: {
      id: trial.id,
      created_at: now,
      updated_at: now,
      first_name: trial.client.first_name,
      last_name: trial.client.last_name,
      email: trial.client.email,
      phone: trial.client.phone || null,
      height_cm: trial.client.height_cm,
      weight_kg: trial.client.weight_kg,
      notes: trial.client.notes,
      archived: false,
    },
    doc: trial.doc,
    photos: [],
  });
}

function toBookingInput(row: BookingRow): BookingMatchInput {
  return {
    id: row.id,
    email: row.email,
    phone: row.phone,
    bookingDate: row.booking_date,
    bookingTime: row.booking_time,
    service: row.service,
    firstName: row.first_name,
    lastName: row.last_name,
    status: row.status,
    reference: row.reference,
    createdAt: row.created_at,
    details: row.details ?? {},
  };
}

async function safeBookings(): Promise<BookingMatchInput[]> {
  if (fixtureEnabled()) {
    const today = londonToday();
    return [{
      id: "example-booking",
      email: EXAMPLE_EMAIL,
      phone: "07700900123",
      bookingDate: today,
      bookingTime: "14:00",
      service: "EXAMPLE home consultation",
      firstName: "James",
      lastName: "Hart",
      status: "confirmed",
      reference: "EX-BOOK",
      details: {},
    }];
  }
  const result = await listBookings();
  if (!result.ok) return [];
  return result.bookings.map(toBookingInput);
}

function summarise(client: ClientRecord, doc: CrmDocument, thumbnailUrl: string | null, bookings: BookingMatchInput[]): ClientSummary {
  const name = `${client.first_name} ${client.last_name ?? ""}`.trim();
  const matched = bookingsForClient(
    { email: client.email, phone: client.phone, links: doc.bookingLinks },
    bookings
  ).filter((item) => item.booking.status !== "cancelled" && item.booking.bookingDate >= londonToday());
  const next = matched[0]?.booking;
  return {
    id: client.id,
    firstName: client.first_name,
    lastName: client.last_name,
    email: client.email,
    phone: client.phone,
    heightCm: client.height_cm,
    weightKg: client.weight_kg,
    customerCode: doc.customerCode,
    isExample: doc.isExample || /EXAMPLE/i.test(client.notes ?? ""),
    updatedAt: client.updated_at,
    thumbnailUrl,
    initials: `${client.first_name.charAt(0)}${(client.last_name ?? "").charAt(0)}`.toUpperCase(),
    orders: doc.orders.map((order) => ({
      id: order.id,
      type: order.type,
      orderNo: order.orderNo,
      status: order.status,
      orderDate: order.orderDate,
      deliveryDate: order.deliveryDate,
      price: order.payment.price,
      deposit: order.payment.deposit,
      paidStatus: order.payment.paidStatus,
      invoiceAmountPaid: order.invoice?.amountPaid ?? null,
    })),
    nextBooking: next ? { id: next.id, date: next.bookingDate, time: next.bookingTime, service: next.service } : null,
  };
}

async function thumbsFor(clients: ClientRecord[]): Promise<Map<string, string | null>> {
  const urls = new Map<string, string | null>();
  if (clients.length === 0 || fixtureEnabled()) return urls;
  const { data, error } = await supabaseAdmin
    .from("crm_client_photos")
    .select("*")
    .in("client_id", clients.map((client) => client.id));
  if (error || !data) return urls;
  const chosen = new Map<string, ClientPhoto>();
  for (const photo of data as ClientPhoto[]) {
    const meta = parsePhotoMeta(photo.caption);
    const current = chosen.get(photo.client_id);
    if (!current || (meta.kind === "front" && parsePhotoMeta(current.caption).kind !== "front")) {
      chosen.set(photo.client_id, photo);
    }
  }
  const signed = await signPhotoUrls([...chosen.values()]);
  for (const photo of signed) urls.set(photo.client_id, photo.url);
  return urls;
}

export async function listWorkspace(): Promise<{ clients: ClientSummary[]; reminders: Reminder[]; error?: string }> {
  const bookings = await safeBookings();
  if (fixtureEnabled()) {
    ensureFixture();
    const clients = [...fixture.values()].filter((row) => !row.client.archived).map((row) => summarise(row.client, row.doc, null, bookings));
    return { clients, reminders: remindersFor(clients, fixtureDocs(), bookings) };
  }

  try {
    const records = await listClients();
    const ids = records.map((client) => client.id);
    const docs = new Map<string, CrmDocument>();
    if (ids.length) {
      const { data, error } = await supabaseAdmin.from("crm_profile_versions").select("*").in("client_id", ids).eq("is_current", true);
      if (error) throw new Error(error.message);
      for (const row of data ?? []) docs.set(row.client_id, documentFromProfile(row.data).doc);
    }
    const thumbs = await thumbsFor(records);
    const clients = records.map((client) => summarise(client, docs.get(client.id) ?? documentFromProfile(null).doc, thumbs.get(client.id) ?? null, bookings));
    const full = records.map((client) => ({
      id: client.id,
      name: `${client.first_name} ${client.last_name ?? ""}`.trim(),
      email: client.email,
      phone: client.phone,
      doc: docs.get(client.id) ?? documentFromProfile(null).doc,
    }));
    return { clients, reminders: buildReminders({ clients: full, bookings, today: londonToday() }) };
  } catch (err) {
    const message = String(err);
    return {
      clients: [],
      reminders: [],
      error: isSetupError(message)
        ? "The client tables haven't been created yet. Run docs/crm-clients-table.sql in the Supabase SQL editor, then refresh."
        : message,
    };
  }
}

export async function listOverview(): Promise<{ clients: OverviewClient[]; error?: string }> {
  const bookings = await safeBookings();
  const today = londonToday();
  if (fixtureEnabled()) {
    ensureFixture();
    const clients = [...fixture.values()].filter((row) => !row.client.archived).map((row) => buildOverviewClient({
      id: row.client.id,
      firstName: row.client.first_name,
      lastName: row.client.last_name,
      email: row.client.email,
      phone: row.client.phone,
      customerCode: row.doc.customerCode,
      isExample: row.doc.isExample || /EXAMPLE/i.test(row.client.notes ?? ""),
      doc: row.doc,
      bookings: bookingsForClient(
        { email: row.client.email, phone: row.client.phone, links: row.doc.bookingLinks },
        bookings,
      ).map((item) => item.booking),
    }, today));
    return { clients };
  }

  try {
    const records = await listClients();
    const ids = records.map((client) => client.id);
    const docs = new Map<string, CrmDocument>();
    if (ids.length) {
      const { data, error } = await supabaseAdmin.from("crm_profile_versions").select("*").in("client_id", ids).eq("is_current", true);
      if (error) throw new Error(error.message);
      for (const row of data ?? []) docs.set(row.client_id, documentFromProfile(row.data).doc);
    }
    const clients = records.map((client) => {
      const doc = docs.get(client.id) ?? documentFromProfile(null).doc;
      return buildOverviewClient({
        id: client.id,
        firstName: client.first_name,
        lastName: client.last_name,
        email: client.email,
        phone: client.phone,
        customerCode: doc.customerCode,
        isExample: doc.isExample || /EXAMPLE/i.test(client.notes ?? ""),
        doc,
        bookings: bookingsForClient(
          { email: client.email, phone: client.phone, links: doc.bookingLinks },
          bookings,
        ).map((item) => item.booking),
      }, today);
    });
    return { clients };
  } catch (err) {
    const message = String(err);
    return {
      clients: [],
      error: isSetupError(message)
        ? "The client tables haven't been created yet. Run docs/crm-clients-table.sql in the Supabase SQL editor, then refresh."
        : message,
    };
  }
}

function fixtureDocs() {
  return [...fixture.values()].map((row) => ({
    id: row.client.id,
    name: `${row.client.first_name} ${row.client.last_name ?? ""}`.trim(),
    email: row.client.email,
    phone: row.client.phone,
    doc: row.doc,
  }));
}

function remindersFor(clients: ClientSummary[], full: ReturnType<typeof fixtureDocs>, bookings: BookingMatchInput[]) {
  void clients;
  return buildReminders({ clients: full, bookings, today: londonToday() });
}

export async function loadClientBundle(id: string) {
  const bookings = await safeBookings();
  if (fixtureEnabled()) {
    ensureFixture();
    const row = fixture.get(id);
    if (!row) return null;
    return { client: row.client, doc: row.doc, legacy: Boolean(row.doc.legacyProfile), photos: row.photos, bookings };
  }
  const client = await getClient(id);
  if (!client || client.archived) return null;
  const profile = await getCurrentProfile(id);
  const parsed = documentFromProfile(profile?.data);
  const photos = await signPhotoUrls(await listPhotos(id));
  return {
    client,
    doc: parsed.doc,
    legacy: parsed.legacy,
    photos: photos.map((photo) => ({ ...photo, meta: parsePhotoMeta(photo.caption) })),
    bookings,
  };
}

async function currentDocuments(): Promise<CrmDocument[]> {
  if (fixtureEnabled()) {
    ensureFixture();
    return [...fixture.values()].map((row) => row.doc);
  }
  const { data, error } = await supabaseAdmin
    .from("crm_profile_versions")
    .select("data")
    .eq("is_current", true);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => documentFromProfile(row.data).doc);
}

export async function allocateOrderReference(now = new Date()): Promise<string> {
  return nextOrderReference(collectOrderReferences(await currentDocuments()), now);
}

export async function allocateInvoiceNumber(now = new Date()): Promise<string> {
  return nextInvoiceNumber(collectInvoiceNumbers(await currentDocuments()), now);
}

export async function orderReferenceInUse(orderNo: string, exceptOrderId?: string): Promise<boolean> {
  return numberTaken(orderNo, await currentDocuments(), "order", exceptOrderId);
}

export async function invoiceNumberInUse(invoiceNumber: string, exceptOrderId?: string): Promise<boolean> {
  return numberTaken(invoiceNumber, await currentDocuments(), "invoice", exceptOrderId);
}

/** Fill blank order references on this client. Saved references are left as they are. */
export async function ensureClientOrderReferences(clientId: string, email: string): Promise<CrmDocument | null> {
  const bundle = await loadClientBundle(clientId);
  if (!bundle) return null;
  const missing = bundle.doc.orders.filter((order) => !normalizeNumber(order.orderNo));
  if (missing.length === 0) return bundle.doc;
  const used = collectOrderReferences(await currentDocuments());
  for (const order of missing) {
    const next = nextOrderReference(used);
    order.orderNo = next;
    used.push(next);
  }
  await persist(clientId, bundle.doc, email, "Order references");
  return bundle.doc;
}

/**
 * Reserve an invoice number when the invoice is opened.
 * A saved invoice number is kept. Resetting the invoice reuses the reserved number.
 */
export async function ensureOrderInvoiceNumber(clientId: string, orderId: string, email: string): Promise<Order> {
  await ensureClientOrderReferences(clientId, email);
  const bundle = await loadClientBundle(clientId);
  if (!bundle) throw new Error("Client not found");
  const order = bundle.doc.orders.find((item) => item.id === orderId);
  if (!order) throw new Error("Order not found");

  const savedNumber = normalizeNumber(order.invoice?.invoiceNumber);
  if (savedNumber) {
    if (normalizeNumber(order.invoiceNo) !== savedNumber) {
      order.invoiceNo = savedNumber;
      order.updatedAt = new Date().toISOString();
      await persist(clientId, bundle.doc, email, `Invoice ${order.orderNo || order.type}`);
    }
    return order;
  }

  const reserved = normalizeNumber(order.invoiceNo);
  if (reserved) {
    if (order.invoice && !normalizeNumber(order.invoice.invoiceNumber)) {
      order.invoice = { ...order.invoice, invoiceNumber: reserved };
      order.updatedAt = new Date().toISOString();
      await persist(clientId, bundle.doc, email, `Invoice ${order.orderNo || order.type}`);
    }
    return order;
  }

  const used = collectInvoiceNumbers(await currentDocuments());
  const next = nextInvoiceNumber(used);
  order.invoiceNo = next;
  if (order.invoice) order.invoice = { ...order.invoice, invoiceNumber: next };
  order.updatedAt = new Date().toISOString();
  await persist(clientId, bundle.doc, email, `Invoice ${order.orderNo || order.type}`);
  return order;
}

async function persist(id: string, doc: CrmDocument, email: string, label: string) {
  if (fixtureEnabled()) {
    const row = fixture.get(id);
    if (!row) throw new Error("Client not found");
    row.doc = doc;
    row.client.updated_at = new Date().toISOString();
    return;
  }
  await saveProfileVersion(id, doc as unknown as Record<string, unknown>, email, label);
}

export async function saveDocument(id: string, doc: CrmDocument, email: string, label: string) {
  await persist(id, doc, email, label);
}

export async function saveClientDetails(id: string, input: {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  height_cm?: number | null;
  weight_kg?: number | null;
  notes?: string;
  doc: CrmDocument;
}, email: string) {
  if (fixtureEnabled()) {
    ensureFixture();
    const row = fixture.get(id);
    if (!row) throw new Error("Client not found");
    if (input.first_name) row.client.first_name = input.first_name;
    if (input.last_name !== undefined) row.client.last_name = input.last_name || null;
    if (input.email !== undefined) row.client.email = input.email || null;
    if (input.phone !== undefined) row.client.phone = input.phone || null;
    if (input.height_cm !== undefined) row.client.height_cm = persistDecimal(input.height_cm, "measure");
    if (input.weight_kg !== undefined) row.client.weight_kg = persistDecimal(input.weight_kg, "measure");
    if (input.notes !== undefined) row.client.notes = input.notes;
    row.doc = mergeCorrespondence(input.doc, row.doc);
    return row.client;
  }
  const client = await updateClient(id, {
    first_name: input.first_name,
    last_name: input.last_name,
    email: input.email,
    phone: input.phone,
    height_cm: input.height_cm === undefined ? undefined : persistDecimal(input.height_cm, "measure") ?? undefined,
    weight_kg: input.weight_kg === undefined ? undefined : persistDecimal(input.weight_kg, "measure") ?? undefined,
    notes: input.notes,
  });
  const current = await loadClientBundle(id);
  const doc = current ? mergeCorrespondence(input.doc, current.doc) : input.doc;
  await persist(id, doc, email, "Client details");
  return client;
}

export async function recordClientLetter(clientId: string, letter: ClientLetter, email: string) {
  const bundle = await loadClientBundle(clientId);
  if (!bundle) throw new Error("Client not found");
  bundle.doc.correspondence = [...(bundle.doc.correspondence ?? []), letter];
  await persist(clientId, bundle.doc, email, "Email to client");
  return bundle.doc.correspondence;
}

/** Save a contact-form message on the client who already has this email. No client is created. */
export async function recordContactForMatchingClient(input: { email: string; subject: string; body: string; from: string }): Promise<boolean> {
  const want = emailKey(input.email);
  if (!want) return false;
  let clientId: string | null = null;
  if (fixtureEnabled()) {
    ensureFixture();
    for (const [id, row] of fixture) {
      if (emailKey(row.client.email) === want) { clientId = id; break; }
    }
  } else {
    const { data, error } = await supabaseAdmin.from("crm_clients").select("id,email").ilike("email", want).eq("archived", false).limit(5);
    if (error) throw new Error(error.message);
    clientId = (data ?? []).find((row) => emailKey(row.email) === want)?.id ?? null;
  }
  if (!clientId) return false;
  await recordClientLetter(clientId, {
    id: `contact-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
    to: "JANKS Tailoring",
    from: input.from,
    subject: input.subject,
    body: input.body,
    orderId: null,
    direction: "in",
    source: "contact",
  }, "contact-form");
  return true;
}

export async function createClientRecord(input: {
  first_name: string;
  last_name?: string;
  email?: string;
  phone?: string;
  notes?: string;
  doc?: CrmDocument;
}, email: string) {
  const doc = input.doc ?? documentFromProfile(null).doc;
  if (fixtureEnabled()) {
    ensureFixture();
    const id = `fixture-${Date.now()}`;
    const now = new Date().toISOString();
    const client: ClientRecord = {
      id,
      created_at: now,
      updated_at: now,
      first_name: input.first_name,
      last_name: input.last_name ?? null,
      email: input.email ?? null,
      phone: input.phone ?? null,
      height_cm: null,
      weight_kg: null,
      notes: input.notes ?? null,
      archived: false,
    };
    fixture.set(id, { client, doc, photos: [] });
    return client;
  }
  const client = await createClient({
    first_name: input.first_name,
    last_name: input.last_name,
    email: input.email,
    phone: input.phone,
    notes: input.notes,
  });
  await persist(client.id, doc, email, "Client opened");
  return client;
}

/**
 * Stores the agreement party lines on this order inside the client record.
 * Passing null clears a saved edit so the agreement follows the client and the order again.
 * The client profile and the order number are left as they are.
 */
export async function saveOrderAgreement(clientId: string, orderId: string, agreement: AgreementForm | null, email: string): Promise<Order> {
  const bundle = await loadClientBundle(clientId);
  if (!bundle) throw new Error("Client not found");
  const order = bundle.doc.orders.find((item) => item.id === orderId);
  if (!order) throw new Error("Order not found");
  if (agreement) order.agreement = agreement;
  else delete order.agreement;
  order.updatedAt = new Date().toISOString();
  await persist(clientId, bundle.doc, email, `Agreement ${order.orderNo || order.type}`);
  return order;
}

/**
 * Stores the invoice on this order inside the client record.
 * Passing null clears a saved invoice so the page fills from the client and the order again.
 * The client profile, the order number, and the order payment are left as they are.
 */
export async function saveOrderInvoice(clientId: string, orderId: string, invoice: InvoiceForm | null, email: string): Promise<Order> {
  const bundle = await loadClientBundle(clientId);
  if (!bundle) throw new Error("Client not found");
  const order = bundle.doc.orders.find((item) => item.id === orderId);
  if (!order) throw new Error("Order not found");
  if (invoice) {
    order.invoice = invoice;
    if (normalizeNumber(invoice.invoiceNumber)) order.invoiceNo = normalizeNumber(invoice.invoiceNumber);
  } else {
    delete order.invoice;
  }
  order.updatedAt = new Date().toISOString();
  await persist(clientId, bundle.doc, email, `Invoice ${order.orderNo || order.type}`);
  return order;
}

export async function upsertOrder(clientId: string, order: Order, email: string) {
  const bundle = await loadClientBundle(clientId);
  if (!bundle) throw new Error("Client not found");
  const previous = bundle.doc.orders.find((item) => item.id === order.id);
  if (previous?.invoice && order.invoice === undefined) order.invoice = previous.invoice;
  if (previous?.invoiceNo && !normalizeNumber(order.invoiceNo)) order.invoiceNo = previous.invoiceNo;
  if (previous?.orderNo && !normalizeNumber(order.orderNo)) order.orderNo = previous.orderNo;
  const orders = bundle.doc.orders.filter((item) => item.id !== order.id);
  orders.unshift(order);
  bundle.doc.orders = orders;
  bundle.doc.measurements = { ...bundle.doc.measurements, ...order.measurements };
  if (Object.keys(order.bodyShape).length) {
    bundle.doc.bodyShape = { ...bundle.doc.bodyShape, ...order.bodyShape };
  }
  await persist(clientId, bundle.doc, email, `Order ${order.orderNo || order.type}`);
  return bundle.doc;
}

export async function removeOrder(clientId: string, orderId: string, email: string) {
  const bundle = await loadClientBundle(clientId);
  if (!bundle) throw new Error("Client not found");
  bundle.doc.orders = bundle.doc.orders.filter((order) => order.id !== orderId);
  await persist(clientId, bundle.doc, email, "Order removed");
  return bundle.doc;
}

export async function seedExampleClient(email: string) {
  if (!fixtureEnabled()) {
    const existing = await listClients();
    const found = existing.find((client) => (client.email ?? "").toLowerCase() === EXAMPLE_EMAIL);
    if (found) return found;
  } else {
    ensureFixture();
    const found = [...fixture.values()].find((row) => row.client.email === EXAMPLE_EMAIL);
    if (found) return found.client;
  }
  const seeded = exampleDocument();
  return createClientRecord({ ...seeded.client, doc: seeded.doc }, email);
}

export async function dismissReminder(clientId: string, key: string, email: string) {
  const bundle = await loadClientBundle(clientId);
  if (!bundle) throw new Error("Client not found");
  if (!bundle.doc.reminderAcks.includes(key)) bundle.doc.reminderAcks.push(key);
  await persist(clientId, bundle.doc, email, "Reminder dismissed");
}

export async function linkBooking(clientId: string, bookingId: string, orderId: string | undefined, email: string) {
  const bundle = await loadClientBundle(clientId);
  if (!bundle) throw new Error("Client not found");
  bundle.doc.bookingLinks = bundle.doc.bookingLinks.filter((link) => link.bookingId !== bookingId);
  bundle.doc.bookingLinks.push({ bookingId, orderId });
  await persist(clientId, bundle.doc, email, "Booking linked");
}

export async function unlinkBooking(clientId: string, bookingId: string, email: string) {
  const bundle = await loadClientBundle(clientId);
  if (!bundle) throw new Error("Client not found");
  bundle.doc.bookingLinks = bundle.doc.bookingLinks.filter((link) => link.bookingId !== bookingId);
  await persist(clientId, bundle.doc, email, "Booking unlinked");
}

export async function addClientPhoto(clientId: string, file: Buffer, mime: string, extension: string, meta: PhotoMeta) {
  if (fixtureEnabled()) {
    ensureFixture();
    const row = fixture.get(clientId);
    if (!row) throw new Error("Client not found");
    const photo: CrmPhoto = {
      id: `photo-${Date.now()}`,
      client_id: clientId,
      created_at: new Date().toISOString(),
      storage_path: "fixture",
      caption: encodePhotoMeta(meta),
      url: `data:${mime};base64,${file.toString("base64")}`,
      meta,
    };
    row.photos.unshift(photo);
    return photo;
  }
  const photo = await uploadPhoto(clientId, file, mime, extension, encodePhotoMeta(meta));
  const [signed] = await signPhotoUrls([photo]);
  return { ...signed, meta };
}

export async function removeClientPhoto(clientId: string, photoId: string) {
  if (fixtureEnabled()) {
    const row = fixture.get(clientId);
    if (row) row.photos = row.photos.filter((photo) => photo.id !== photoId);
    return;
  }
  await deletePhoto(clientId, photoId);
}

export async function archiveClientRecord(id: string) {
  if (fixtureEnabled()) {
    const row = fixture.get(id);
    if (row) row.client.archived = true;
    return;
  }
  await archiveClient(id);
}

export async function bookingIndex() {
  const workspace = await listWorkspace();
  const index: { bookingId: string; clientId: string; clientName: string }[] = [];
  if (fixtureEnabled()) {
    ensureFixture();
    const bookings = await safeBookings();
    for (const row of fixture.values()) {
      for (const match of bookingsForClient({ email: row.client.email, phone: row.client.phone, links: row.doc.bookingLinks }, bookings)) {
        index.push({
          bookingId: match.booking.id,
          clientId: row.client.id,
          clientName: `${row.client.first_name} ${row.client.last_name ?? ""}`.trim(),
        });
      }
    }
    return index;
  }
  for (const client of workspace.clients) {
    if (client.nextBooking) {
      index.push({ bookingId: client.nextBooking.id, clientId: client.id, clientName: `${client.firstName} ${client.lastName ?? ""}`.trim() });
    }
  }
  // Also include linked bookings that are not the next upcoming one.
  try {
    const records = await listClients();
    const bookings = await safeBookings();
    const { data } = await supabaseAdmin.from("crm_profile_versions").select("client_id,data").in("client_id", records.map((c) => c.id)).eq("is_current", true);
    for (const row of data ?? []) {
      const doc = documentFromProfile(row.data).doc;
      const client = records.find((item) => item.id === row.client_id);
      if (!client) continue;
      for (const match of bookingsForClient({ email: client.email, phone: client.phone, links: doc.bookingLinks }, bookings)) {
        if (!index.some((item) => item.bookingId === match.booking.id && item.clientId === client.id)) {
          index.push({
            bookingId: match.booking.id,
            clientId: client.id,
            clientName: `${client.first_name} ${client.last_name ?? ""}`.trim(),
          });
        }
      }
    }
  } catch {
    /* the list above is enough when the profile query fails */
  }
  return index;
}

export async function clientsForDigest() {
  const workspace = await listWorkspace();
  return workspace.reminders.filter((reminder) => reminder.severity !== "info");
}
