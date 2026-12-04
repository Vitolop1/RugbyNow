import { isAgendaDate } from "@/lib/dailyAgenda";
import { loadDailyAgenda } from "@/lib/dailyAgendaServer";
import { getISODateInTimeZone } from "@/lib/timeZoneDate";
import { DEFAULT_TZ } from "@/lib/timeZones";
import DailyAgendaClient from "./DailyAgendaClient";

export default async function AgendaPageView({searchParams,fullCalendar=false}:{fullCalendar?:boolean;searchParams:Promise<{date?:string;event?:string}>}) {
  const params = await searchParams;
  const explicitDate = isAgendaDate(params.date);
  const serverToday = getISODateInTimeZone(new Date(), DEFAULT_TZ);
  const date = explicitDate ? params.date! : serverToday;
  const initialData = await loadDailyAgenda(date);
  return <DailyAgendaClient fullCalendar={fullCalendar} key={`${date}:${params.event || ""}`} initialData={initialData} initialDate={date} serverToday={serverToday} explicitDate={explicitDate} initialEventId={params.event}/>;
}
