import {loadNews} from "@/lib/newsServer";
import NewsClient from "./NewsClient";
export const dynamic="force-dynamic";
export const metadata={title:"Noticias internacionales de rugby — fuentes originales",description:"Titulares de rugby de Argentina, Francia, Inglaterra, Sudáfrica e Italia, y acceso a fuentes de Irlanda, Australia y Nueva Zelanda. Fecha, idioma y fuente original.",alternates:{canonical:"/news"}};
export default async function NewsPage(){return <NewsClient data={await loadNews()}/>;}
