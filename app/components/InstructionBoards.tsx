import { type ReactNode } from "react";
import Image from "next/image";
import { dinoPictureSrc } from "@/app/lib/dinoPictures";
import { ARCHAEOLOGIST_DIETS, SHEETS_TO_READ } from "@/app/lib/fixedData";
import { DietTag } from "./DietTag";
import { BlankSheet, FlowArrow, ProgramBox } from "./ProgramPictures";
import { GiniDiagram, type StepNumber } from "./StepVisuals";

// What the board shows while Prof. Morel gives a step's instructions (C4 to
// C7): one picture and its captions, never the sentences, which are in the
// bubble. The same in the four conditions, except the labels at step 1.

const captionClassName = "text-center text-[clamp(16px,1.3vw,21px)] font-medium leading-[1.3] text-[#5c4a3c]";

function Row({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full items-center justify-center gap-[clamp(14px,2vw,36px)] text-[#2b1d14]">{children}</div>
  );
}

function Arrow() {
  return <FlowArrow className="-rotate-90 scale-150" isOn={false} />;
}

function Captioned({ caption, children }: { caption: ReactNode; children: ReactNode }) {
  return (
    <figure className="flex min-w-0 flex-col items-center gap-[12px]">
      {children}
      <figcaption className={captionClassName}>{caption}</figcaption>
    </figure>
  );
}

// No name and no picture: only that a sheet goes in.
function Sheet() {
  return (
    <Captioned caption="La fiche d'un dinosaure">
      <div className="h-[clamp(120px,20dvh,200px)] w-[clamp(180px,16vw,270px)] overflow-hidden rounded-[16px] border-[2.5px] border-[#2b1d14] bg-[#f7f5f1] px-[clamp(14px,1.5vw,24px)]">
        <BlankSheet name="Dinosaure" />
      </div>
    </Captioned>
  );
}

// The possible answers, without a caption: what comes out is clear.
function Diets() {
  return (
    <div className="flex flex-col items-center gap-[8px] text-[18px]">
      <DietTag diet="carnivore" />
      ou
      <DietTag diet="herbivore" />
    </div>
  );
}

// Names, not drawings: a drawing would suggest that the program looks at pictures.
function Dinos({ names, caption }: { names: string[]; caption: string }) {
  return (
    <Captioned caption={caption}>
      <ul className="flex flex-col gap-[8px]">
        {names.map((name) => (
          <li
            className="rounded-[12px] border-[2.5px] border-[#2b1d14] bg-white px-[16px] py-[6px] text-center text-[clamp(16px,1.3vw,21px)] font-semibold"
            key={name}
          >
            {name}
          </li>
        ))}
        <li aria-hidden="true" className="text-center text-[20px] font-bold leading-none">
          …
        </li>
      </ul>
    </Captioned>
  );
}

export function SheetIntoProgram() {
  return (
    <Row>
      <Sheet />
      <Arrow />
      <ProgramBox isRunning={false} />
      <Arrow />
      <Diets />
    </Row>
  );
}

// Step 1: the 10 dinosaurs the team labelled, the ones whose sheet the
// group is about to read standing out. C4 and C6 see the team's labels;
// C5 and C7 only that there is one.
export function TeamSheets({ showsDiets }: { showsDiets: boolean }) {
  const names = [
    ...SHEETS_TO_READ,
    ...Object.keys(ARCHAEOLOGIST_DIETS).filter((name) => !SHEETS_TO_READ.includes(name)),
  ];

  return (
    <ul className="grid w-full max-w-[1100px] grid-cols-5 gap-[clamp(10px,1.1vw,18px)]">
      {names.map((name) => {
        const picture = dinoPictureSrc(name);
        const isRead = SHEETS_TO_READ.includes(name);

        return (
          <li
            className={`flex flex-col items-center gap-[clamp(3px,0.8dvh,8px)] rounded-[14px] border-[2.5px] bg-white px-[6px] py-[clamp(6px,1.2dvh,14px)] text-center text-[#2b1d14] transition duration-500 ${
              isRead
                ? "scale-[1.04] border-[#0b5fc4] shadow-[0_4px_0_#0b5fc4]"
                : "border-[#2b1d14] shadow-[0_3px_0_#2b1d14]"
            } ${isRead ? "" : "opacity-60"}`}
            key={name}
          >
            {picture && (
              <Image
                alt=""
                className="h-[clamp(36px,7dvh,84px)] w-auto max-w-full object-contain mix-blend-multiply"
                height={84}
                src={picture}
                width={140}
              />
            )}
            <span className="w-full truncate text-[clamp(15px,1.2vw,20px)] font-semibold">{name}</span>
            {showsDiets ? (
              <DietTag diet={ARCHAEOLOGIST_DIETS[name]} size="sm" />
            ) : (
              <span className="inline-flex min-h-[22px] items-center rounded-[6px] bg-[#ece6dc] px-[8px] text-[13px] font-semibold text-[#6b5844]">
                régime connu
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// The line's number, from 0, within the step's own instructions.
export function InstructionBoard({ step, line }: { step: StepNumber | undefined; line: number }) {
  if (step === 3) {
    return (
      <Row>
        <Dinos caption="Les 10 dinosaures d'entraînement" names={["Tyrannosaurus", "Stegosaurus", "Utahraptor"]} />
        <Arrow />
        <ProgramBox isRunning={false} />
        {line > 0 && (
          <>
            <Arrow />
            <Diets />
          </>
        )}
      </Row>
    );
  }

  if (step === 4) {
    return line === 0 ? (
      <Row>
        <Dinos caption="10 nouveaux dinosaures" names={["Allosaurus", "Lambeosaurus", "Tarbosaurus"]} />
        <Arrow />
        <ProgramBox isRunning={false} />
        <Arrow />
        <Diets />
      </Row>
    ) : (
      <Row>
        <Unknown caption="La réponse du programme" />
        <span className="text-[clamp(17px,1.4vw,23px)] font-semibold">comparée à</span>
        <Unknown caption="Le vrai régime" />
        <Arrow />
        <Captioned caption="Le score du programme">
          <p className="rounded-[16px] border-[2.5px] border-[#2b1d14] bg-white px-[22px] py-[16px] text-[clamp(20px,1.8vw,30px)] font-semibold">
            ? sur 10
          </p>
        </Captioned>
      </Row>
    );
  }

  return <GiniDiagram />;
}

function Unknown({ caption }: { caption: string }) {
  return (
    <Captioned caption={caption}>
      <span className="grid size-[clamp(72px,12dvh,110px)] place-items-center rounded-[16px] border-[2.5px] border-[#2b1d14] bg-white text-[34px] font-bold">
        ?
      </span>
    </Captioned>
  );
}
