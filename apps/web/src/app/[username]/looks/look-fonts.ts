import {
  Caveat,
  Cormorant_Garamond,
  Courier_Prime,
  Fredoka,
  IM_Fell_English,
  IM_Fell_English_SC,
  Jost,
  Karla,
  Lobster_Two,
  Nunito,
  Oleo_Script,
  Pirata_One,
  Rubik_Mono_One,
  Shrikhand,
  Special_Elite,
  VT323,
  Work_Sans,
  Young_Serif,
} from "next/font/google";

// The type the Looks are set in (looks.css). None is preloaded: a browser
// downloads a font only when something on the page uses it, so a page costs
// the two or three its own Look needs, and a page without a Look none.
const caveat = Caveat({ subsets: ["latin"], variable: "--lkf-caveat", display: "swap", preload: false });
const cormorant = Cormorant_Garamond({ weight: ["600", "700"], style: ["normal", "italic"], subsets: ["latin"], variable: "--lkf-cormorant", display: "swap", preload: false });
const courier = Courier_Prime({ weight: ["400", "700"], subsets: ["latin"], variable: "--lkf-courier", display: "swap", preload: false });
const fredoka = Fredoka({ subsets: ["latin"], variable: "--lkf-fredoka", display: "swap", preload: false });
const fell = IM_Fell_English({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], variable: "--lkf-fell", display: "swap", preload: false });
const fellSc = IM_Fell_English_SC({ weight: "400", subsets: ["latin"], variable: "--lkf-fell-sc", display: "swap", preload: false });
const jost = Jost({ subsets: ["latin"], variable: "--lkf-jost", display: "swap", preload: false });
const karla = Karla({ subsets: ["latin"], variable: "--lkf-karla", display: "swap", preload: false });
const lobster = Lobster_Two({ weight: "700", subsets: ["latin"], variable: "--lkf-lobster", display: "swap", preload: false });
const nunito = Nunito({ subsets: ["latin"], variable: "--lkf-nunito", display: "swap", preload: false });
const oleo = Oleo_Script({ weight: "700", subsets: ["latin"], variable: "--lkf-oleo", display: "swap", preload: false });
const pirata = Pirata_One({ weight: "400", subsets: ["latin"], variable: "--lkf-pirata", display: "swap", preload: false });
const rubik = Rubik_Mono_One({ weight: "400", subsets: ["latin"], variable: "--lkf-rubik", display: "swap", preload: false });
const shrikhand = Shrikhand({ weight: "400", subsets: ["latin"], variable: "--lkf-shrikhand", display: "swap", preload: false });
const elite = Special_Elite({ weight: "400", subsets: ["latin"], variable: "--lkf-elite", display: "swap", preload: false });
const vt323 = VT323({ weight: "400", subsets: ["latin"], variable: "--lkf-vt323", display: "swap", preload: false });
const work = Work_Sans({ subsets: ["latin"], variable: "--lkf-work", display: "swap", preload: false });
const young = Young_Serif({ weight: "400", subsets: ["latin"], variable: "--lkf-young", display: "swap", preload: false });

export const lookFontVars = [
  caveat, cormorant, courier, fredoka, fell, fellSc, jost, karla, lobster,
  nunito, oleo, pirata, rubik, shrikhand, elite, vt323, work, young,
].map((f) => f.variable).join(" ");
