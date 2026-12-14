import { Game } from "@/components/Game";
import { PRACTICE_WORDS } from "@/lib/practice-words";

export default function Home() {
  return <Game practiceWords={PRACTICE_WORDS} />;
}
