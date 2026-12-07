/**
 * Where the letter was tried before it became the home page. Kept so the
 * address still works: it now lives at /letter.
 */
import { redirect } from "next/navigation";

export default function LetterPreviewPage() {
  redirect("/letter");
}
