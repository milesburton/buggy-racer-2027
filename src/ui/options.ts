import type { Plan } from "../engine/autopilot.ts";
import type { Side } from "../engine/route.ts";

// What the address bar can ask for, mostly to watch and to test the game.
//   ?course=redrock     start on a course
//   ?autopilot=lr       let the computer drive, taking left then right at the forks
//   &pace=0.5           at half speed

type Options = { readonly course: string; readonly autopilot: Plan | null };

const sidesFrom = (letters: string): readonly Side[] =>
  [...letters.toLowerCase()].flatMap((c): Side[] => {
    if (c === "l") return ["left"];
    return c === "r" ? ["right"] : [];
  });

export const options = (search: string): Options => {
  const params = new URLSearchParams(search);
  const letters = params.get("autopilot");
  const pace = Number(params.get("pace"));
  return {
    course: params.get("course") ?? "",
    autopilot:
      letters === null
        ? null
        : { sides: sidesFrom(letters), pace: pace > 0 && pace <= 1 ? pace : 1 },
  };
};
