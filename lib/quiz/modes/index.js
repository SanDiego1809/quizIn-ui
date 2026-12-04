import ClassicModeView from "@/components/quiz/modes/classic/ClassicModeView";
import GeographyModeView from "@/components/quiz/modes/geography/GeographyModeView";
import UndercoverModeView from "@/components/quiz/modes/undercover/UndercoverModeView";

const MODE_VIEWS = {
  classic: ClassicModeView,
  geography: GeographyModeView,
  undercover: UndercoverModeView,
};

export function getModeView(modeId) {
  return MODE_VIEWS[modeId] ?? MODE_VIEWS.classic;
}
