import { useStore } from "@/config/store";
import { beginnerName } from "@/lib/explorer";
import {
  MIXED_VIEW_LEGEND,
  mixedLabel,
  mixedOption,
  useMixedView,
} from "@/lib/mixedView";

const selectIsExplorer = (state: { experienceLevel: string }) =>
  state.experienceLevel === "explorer";

interface Terms {
  expert: string;
  beginner: string;
}

/**
 * Shows beginners a simple label with the technical term as tooltip, experts the term, and
 * both if beginners and experts work together.
 */
export const ExperienceLabel = ({ expert, beginner }: Terms) => {
  const isExplorer = useStore(selectIsExplorer);
  const isMixed = useMixedView();
  if (beginner === expert) return <span>{expert}</span>;
  if (isMixed) {
    return (
      <span className="text-xs" title={MIXED_VIEW_LEGEND}>
        {mixedLabel(expert, beginner)}
      </span>
    );
  }
  return isExplorer ? (
    <span title={`Technical term: ${expert}`}>{beginner}</span>
  ) : (
    <span>{expert}</span>
  );
};

/** Text for the entries of a list, where no markup is possible. */
export const useExperienceOption = () => {
  const isExplorer = useStore(selectIsExplorer);
  const isMixed = useMixedView();
  return (expert: string, beginner: string) =>
    isMixed ? mixedOption(expert, beginner) : isExplorer ? beginner : expert;
};

/** Title of a block with separate terms; the mixed view shows them below each other. */
export const ExperienceTitle = ({ expert, beginner }: Terms) => {
  const isMixed = useMixedView();
  return isMixed && beginner !== expert ? (
    <span
      className="block whitespace-normal text-left text-xs leading-[1.2] text-blue-950"
      title={MIXED_VIEW_LEGEND}
      data-testid="mixed-title"
    >
      <span className="block">E: {beginner}</span>
      <span className="block">P: {expert}</span>
    </span>
  ) : (
    <ExperienceLabel expert={expert} beginner={beginner} />
  );
};

/** Title of a block: its name for beginners, or the technical term for experts. */
export const BlockTitle = ({
  label,
  expert = label,
}: {
  label: string;
  /** Technical term, if it differs from the label of the block. */
  expert?: string;
}) => (
  <ExperienceTitle expert={expert} beginner={beginnerName(label) ?? expert} />
);
