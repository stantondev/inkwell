import { redirect } from "next/navigation";
import { weeklyPrompt } from "@/lib/writing-prompts";

// The prompt changes with the calendar, so this can't be prerendered.
export const dynamic = "force-dynamic";

/** /prompts opens this week's writing prompt. */
export default function PromptsPage() {
  redirect(`/prompts/${weeklyPrompt().id}`);
}
