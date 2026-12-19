import { BlochSandbox } from "@/components/BlochSandbox";
import { ChipExplorer } from "@/components/ChipExplorer";
import { ChshLab } from "@/components/ChshLab";
import { HeaderNav } from "@/components/HeaderNav";
import { HeroCommandDeck } from "@/components/HeroCommandDeck";
import { MissionFooter } from "@/components/MissionFooter";
import { QuantumFieldCanvas } from "@/components/QuantumFieldCanvas";
import { ReceiptsArchive } from "@/components/ReceiptsArchive";

export default function Home() {
  return (
    <>
      <QuantumFieldCanvas />
      <div className="relative z-10">
      <HeaderNav />
      <HeroCommandDeck />
      <main className="relative z-10 space-y-10 px-4 pb-8 md:px-6">
        <ChshLab />
        <BlochSandbox />
        <ChipExplorer />
        <ReceiptsArchive />
      </main>
      <MissionFooter />
      </div>
    </>
  );
}
