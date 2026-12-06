import { ChristmasLights, ChristmasSkinArt, ChristmasSnow } from "./ChristmasArt";

export const ChristmasDecorations = () => (
  <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
    <ChristmasSnow count={30} />
    <div className="christmas-fog bottom-[4%] left-[-8%]" />
    <div className="christmas-fog bottom-[18%] right-[-12%] opacity-50" />
    <div className="absolute inset-x-0 top-0 border-t border-border/20 bg-card/20 px-6 py-2 backdrop-blur-sm">
      <ChristmasLights count={20} />
    </div>
    <ChristmasSkinArt
      skinId="all-skin-2"
      alt=""
      className="absolute bottom-5 left-4 hidden w-24 rounded-2xl opacity-70 shadow-2xl lg:block xl:w-28"
    />
    <ChristmasSkinArt
      skinId="all-skin-3"
      alt=""
      className="absolute bottom-5 right-4 hidden w-24 rounded-2xl opacity-70 shadow-2xl lg:block xl:w-28"
    />
  </div>
);
