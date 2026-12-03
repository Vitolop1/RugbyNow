import { buildStaticMetadata } from "@/lib/seo";
import AgendaPageView from "./AgendaPageView";

export const dynamic = "force-dynamic";
// Calendar is a distinct surface from the today-focused home.
export const metadata = buildStaticMetadata({title:"Agenda de rugby: partidos, resultados y TV",description:"Consultá la agenda de rugby por día, competición y país de transmisión. Guardá tus partidos y agregalos al calendario.",path:"/agenda"});
export default async function CalendarPage({searchParams}:{searchParams:Promise<{date?:string;event?:string}>}){return AgendaPageView({searchParams,fullCalendar:true});}
