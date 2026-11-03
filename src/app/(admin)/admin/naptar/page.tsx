import { type Metadata } from "next";
import { CalendarPage } from "@/features/calendar/calendar-page";

export const metadata: Metadata = { title: "Naptár" };

export default function Page() {
  return <CalendarPage />;
}
