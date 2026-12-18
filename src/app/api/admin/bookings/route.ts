import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { listBookings, updateBookingStatus, getBooking, deleteBooking } from "@/lib/bookings-store";
import { fixtureEnabled } from "@/lib/crm/repository";
import {
  sendBookingConfirmed,
  sendBookingCancelled,
  toEmailData,
} from "@/lib/booking-emails";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;

  if (fixtureEnabled()) {
    return NextResponse.json({ bookings: [fixtureBooking()] });
  }

  const result = await listBookings();

  // The table not existing yet is a setup step, not a server fault — say so
  // plainly rather than showing an empty dashboard that looks broken.
  if (!result.ok) {
    const missingTable = /relation .*bookings.* does not exist|schema cache/i.test(result.error ?? "");
    return NextResponse.json({
      bookings: [],
      error: missingTable
        ? "The bookings table hasn't been created yet. Run docs/bookings-table.sql in your Supabase SQL editor."
        : result.error,
    });
  }

  return NextResponse.json({ bookings: result.bookings });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;

  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  const status = body?.status;

  if (!id || !["pending", "confirmed", "cancelled"].includes(status)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const existing = await getBooking(id).catch(() => null);
  if (!existing) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

  // Nothing to do, and no email worth sending
  if (existing.status === status) return NextResponse.json({ success: true, emailed: false });

  const result = await updateBookingStatus(id, status);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });

  // Tell the customer. The status change is already saved, so a mail failure
  // must not report the whole action as failed — it's reported separately so
  // the dashboard can say "saved, but we couldn't email them".
  let emailed = false;
  let emailError: string | undefined;
  try {
    if (status === "confirmed") {
      await sendBookingConfirmed(toEmailData(existing));
      emailed = true;
    } else if (status === "cancelled") {
      await sendBookingCancelled(toEmailData(existing));
      emailed = true;
    }
  } catch (err) {
    emailError = String(err);
    console.error("[admin/bookings] Status saved but email failed:", emailError);
  }

  return NextResponse.json({ success: true, emailed, emailError });
}

/** Removes one booking. Does not email the customer. Admin only. */
export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response!;

  const id = req.nextUrl.searchParams.get("id")?.trim() ?? "";
  if (!id) return NextResponse.json({ error: "Missing booking" }, { status: 400 });

  // Local fixture checks must not delete a real booking.
  if (fixtureEnabled()) {
    return NextResponse.json({ success: true });
  }

  const existing = await getBooking(id).catch(() => null);
  if (!existing) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

  const result = await deleteBooking(id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ success: true });
}

function fixtureBooking() {
  return {
    id: "example-booking",
    created_at: new Date().toISOString(),
    reference: "EX-BOOK",
    service: "EXAMPLE home consultation",
    booking_date: new Date().toISOString().slice(0, 10),
    booking_time: "14:00",
    first_name: "James",
    last_name: "Hart",
    email: "example.james.hart@example.com",
    phone: "07700900123",
    details: {},
    calendar_choice: null,
    status: "confirmed" as const,
    shopify_draft_order_id: null,
  };
}
