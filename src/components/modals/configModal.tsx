import { useState, useEffect, ReactNode } from "react";
import Modal from "./Modal";
import type { AngleUnit } from "@/lib/gateAngles";

/** Small "i" button that shows an explanation when hovered or focused. */
const InfoButton = ({ text }: { text: string }) => (
  <span className="relative inline-flex group align-middle ml-1.5">
    <span
      tabIndex={0}
      role="img"
      aria-label={text}
      className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-gray-400 text-[10px] font-semibold text-gray-500 cursor-help select-none hover:border-blue-500 hover:text-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
    >
      i
    </span>
    <span
      role="tooltip"
      className="pointer-events-none absolute left-0 top-full mt-2 w-72 rounded-md border border-gray-600 bg-gray-800 px-3 py-2 text-xs font-normal leading-snug text-white shadow-lg opacity-0 invisible transition-opacity group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible z-50"
    >
      {text}
    </span>
  </span>
);

/** A group of related settings with a heading. */
const Section = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) => (
  <section className="mb-5">
    <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-1">
      {title}
    </h3>
    {description && <p className="text-xs text-gray-500 mb-2">{description}</p>}
    <div className="rounded-lg border border-gray-200 divide-y divide-gray-200">
      {children}
    </div>
  </section>
);

/** One setting: label with info button on the left, control on the right. */
const Setting = ({
  label,
  info,
  children,
}: {
  label: string;
  info: string;
  children: ReactNode;
}) => (
  <div className="flex items-center gap-4 px-3 py-2.5">
    <div className="w-60 shrink-0 text-sm font-medium text-gray-700 flex items-center">
      {label}
      <InfoButton text={info} />
    </div>
    <div className="flex-1 min-w-0">{children}</div>
  </div>
);

const Toggle = ({
  checked,
  onChange,
  onLabel = "On",
  offLabel = "Off",
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  onLabel?: string;
  offLabel?: string;
}) => (
  <label className="inline-flex items-center gap-2 cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="w-4 h-4"
    />
    <span className="text-sm text-gray-600">
      {checked ? onLabel : offLabel}
    </span>
  </label>
);

const TextInput = ({
  value,
  onChange,
  placeholder,
  type = "text",
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "password";
  disabled?: boolean;
}) => (
  <input
    className="qwm-input"
    type={type}
    value={value}
    placeholder={placeholder}
    disabled={disabled}
    onChange={(e) => onChange(e.target.value)}
  />
);

const TABS: { key: string; label: string }[] = [
  { key: "editor", label: "General" },
  { key: "lowCodeEndpoints", label: "Execution" },
  { key: "ai", label: "AI Features" },
  { key: "patternEndpoints", label: "Knowledge Bases" },
  { key: "github", label: "GitHub" },
];

interface ConfigModalProps {
  open: boolean;
  experienceLevel: string;
  preferredAngleUnit: AngleUnit;
  compactVisualization: boolean;
  completionGuaranteed: boolean;
  autoConnectOnEdgeDrop: boolean;
  autoConnectOnSameLine: boolean;
  collaborationMode: boolean;
  onClose: () => void;
  onSave: (values: {
    experienceLevel: string;
    preferredAngleUnit: AngleUnit;
    compactVisualization: boolean;
    completionGuaranteed: boolean;
    autoConnectOnEdgeDrop: boolean;
    autoConnectOnSameLine: boolean;
    tempCamundaEndpoint: string;
    tempHostIp: string;
    tempWineryEndpoint: string;
    tempOpentoscaEndpoint: string;
    tempNisqAnalyzerEndpoint: string;
    tempQunicornEndpoint: string;
    tempOpenAIToken: string;
    tempLowcodeBackendEndpoint: string;
    tempPatternAtlasUiEndpoint: string;
    tempPatternAtlasApiEndpoint: string;
    tempQcAtlasEndpoint: string;
    tempGenerationBackendEndpoint: string;
    tempCollaborationEndpoint: string;
    tempGithubRepositoryOwner: string;
    tempGithubRepositoryName: string;
    tempGithubBranch: string;
    tempGithubToken: string;
    collaborationMode: boolean;
    userName: string;
    tempMistralToken: string;
  }) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  tempCamundaEndpoint: string;
  tempHostIp: string;
  tempWineryEndpoint: string;
  tempOpentoscaEndpoint: string;
  // Current App state values
  tempNisqAnalyzerEndpoint: string;
  tempQunicornEndpoint: string;
  tempLowcodeBackendEndpoint: string;
  tempOpenAIToken: string;
  tempPatternAtlasUiEndpoint: string;
  tempPatternAtlasApiEndpoint: string;
  tempQcAtlasEndpoint: string;
  tempGenerationBackendEndpoint: string;
  tempCollaborationEndpoint: string;
  tempGithubRepositoryOwner: string;
  tempGithubRepositoryName: string;
  tempGithubBranch: string;
  tempGithubToken: string;
  userName: string;
  tempMistralToken: string;
}

export const ConfigModal = ({
  open,
  onClose,
  onSave,
  activeTab,
  setActiveTab,
  experienceLevel,
  preferredAngleUnit,
  compactVisualization,
  completionGuaranteed,
  autoConnectOnEdgeDrop,
  autoConnectOnSameLine,
  collaborationMode,
  tempCamundaEndpoint,
  tempHostIp,
  tempWineryEndpoint,
  tempOpentoscaEndpoint,
  tempNisqAnalyzerEndpoint,
  tempQunicornEndpoint,
  tempLowcodeBackendEndpoint,
  tempOpenAIToken,
  tempPatternAtlasUiEndpoint,
  tempPatternAtlasApiEndpoint,
  tempQcAtlasEndpoint,
  tempGenerationBackendEndpoint,
  tempCollaborationEndpoint,
  tempGithubRepositoryOwner,
  tempGithubRepositoryName,
  tempGithubBranch,
  tempGithubToken,
  userName,
  tempMistralToken,
}: ConfigModalProps) => {
  // Local state copies
  const [localExperienceLevel, setLocalExperienceLevel] =
    useState(experienceLevel);
  const [localPreferredAngleUnit, setLocalPreferredAngleUnit] =
    useState(preferredAngleUnit);
  const [localCompletionGuaranteed, setLocalCompletionGuaranteed] =
    useState(completionGuaranteed);
  const [localCompactVisualization, setLocalCompactVisualization] =
    useState(compactVisualization);
  const [localAutoConnectOnEdgeDrop, setLocalAutoConnectOnEdgeDrop] = useState(
    autoConnectOnEdgeDrop,
  );
  const [localAutoConnectOnSameLine, setLocalAutoConnectOnSameLine] = useState(
    autoConnectOnSameLine,
  );
  const [localCollaborationMode, setLocalCollaborationMode] =
    useState(collaborationMode);
  const [localUserName, setLocalUserName] = useState(userName);

  const [localNisq, setLocalNisq] = useState(tempNisqAnalyzerEndpoint);
  const [localCamunda, setLocalCamunda] = useState(tempCamundaEndpoint);
  const [localHostIp, setLocalHostIp] = useState(tempHostIp);
  const [localWinery, setLocalWinery] = useState(tempWineryEndpoint);
  const [localOpentosca, setLocalOpentosca] = useState(tempOpentoscaEndpoint);
  const [localQunicorn, setLocalQunicorn] = useState(tempQunicornEndpoint);
  const [localLowcode, setLocalLowcode] = useState(tempLowcodeBackendEndpoint);
  const [localOpenAIToken, setLocalOpenAIToken] = useState(tempOpenAIToken);
  const [localMistralToken, setLocalMistralToken] = useState(tempMistralToken);
  const [localPatternUI, setLocalPatternUI] = useState(
    tempPatternAtlasUiEndpoint,
  );
  const [localPatternAPI, setLocalPatternAPI] = useState(
    tempPatternAtlasApiEndpoint,
  );
  const [localQcAtlas, setLocalQcAtlas] = useState(tempQcAtlasEndpoint);
  const [localGeneration, setLocalGeneration] = useState(
    tempGenerationBackendEndpoint,
  );
  const [localCollaboration, setLocalCollaboration] = useState(
    tempCollaborationEndpoint,
  );
  const [localGitOwner, setLocalGitOwner] = useState(tempGithubRepositoryOwner);
  const [localGitRepo, setLocalGitRepo] = useState(tempGithubRepositoryName);
  const [localGitBranch, setLocalGitBranch] = useState(tempGithubBranch);
  const [localGitToken, setLocalGitToken] = useState(tempGithubToken);

  // Reset local state when modal opens
  useEffect(() => {
    if (open) {
      setLocalExperienceLevel(experienceLevel);
      setLocalPreferredAngleUnit(preferredAngleUnit);
      setLocalCompletionGuaranteed(completionGuaranteed);
      setLocalCompactVisualization(compactVisualization);
      setLocalAutoConnectOnEdgeDrop(autoConnectOnEdgeDrop);
      setLocalAutoConnectOnSameLine(autoConnectOnSameLine);
      setLocalCollaborationMode(collaborationMode);
      setLocalUserName(userName);
      setLocalOpenAIToken(tempOpenAIToken);
      setLocalMistralToken(tempMistralToken);

      setLocalNisq(tempNisqAnalyzerEndpoint);
      setLocalCamunda(tempCamundaEndpoint);
      setLocalHostIp(tempHostIp);
      setLocalWinery(tempWineryEndpoint);
      setLocalOpentosca(tempOpentoscaEndpoint);
      setLocalQunicorn(tempQunicornEndpoint);
      setLocalLowcode(tempLowcodeBackendEndpoint);
      setLocalPatternUI(tempPatternAtlasUiEndpoint);
      setLocalPatternAPI(tempPatternAtlasApiEndpoint);
      setLocalQcAtlas(tempQcAtlasEndpoint);
      setLocalGeneration(tempGenerationBackendEndpoint);
      setLocalCollaboration(tempCollaborationEndpoint);
      setLocalGitOwner(tempGithubRepositoryOwner);
      setLocalGitRepo(tempGithubRepositoryName);
      setLocalGitBranch(tempGithubBranch);
      setLocalGitToken(tempGithubToken);
    }
  }, [open]);

  const handleSave = () => {
    console.log("userName", localUserName);
    onSave({
      experienceLevel: localExperienceLevel,
      preferredAngleUnit: localPreferredAngleUnit,
      tempCamundaEndpoint: localCamunda,
      tempHostIp: localHostIp,
      tempWineryEndpoint: localWinery,
      tempOpentoscaEndpoint: localOpentosca,
      compactVisualization: localCompactVisualization,
      completionGuaranteed: localCompletionGuaranteed,
      autoConnectOnEdgeDrop: localAutoConnectOnEdgeDrop,
      autoConnectOnSameLine: localAutoConnectOnSameLine,
      tempNisqAnalyzerEndpoint: localNisq,
      tempQunicornEndpoint: localQunicorn,
      tempLowcodeBackendEndpoint: localLowcode,
      tempOpenAIToken: localOpenAIToken,
      tempPatternAtlasUiEndpoint: localPatternUI,
      tempPatternAtlasApiEndpoint: localPatternAPI,
      tempQcAtlasEndpoint: localQcAtlas,
      tempGenerationBackendEndpoint: localGeneration,
      tempCollaborationEndpoint: localCollaboration,
      tempGithubRepositoryOwner: localGitOwner,
      tempGithubRepositoryName: localGitRepo,
      tempGithubBranch: localGitBranch,
      tempGithubToken: localGitToken,
      collaborationMode: localCollaborationMode,
      userName: localUserName,
      tempMistralToken: localMistralToken,
    });
    onClose();
  };

  return (
    <Modal
      title="Configuration"
      tourId="configuration"
      open={open}
      onClose={onClose}
      footer={
        <div className="flex justify-end space-x-2">
          <button
            className="btn btn-primary"
            data-tour="config-save"
            onClick={handleSave}
          >
            Save
          </button>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
        </div>
      }
    >
      <div className="max-h-[70vh] overflow-y-auto pr-2">
        <div className="flex flex-wrap border-b mb-4" role="tablist">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              role="tab"
              data-tour={`config-tab-${tab.key}`}
              aria-selected={activeTab === tab.key}
              className={`px-4 py-2 text-sm ${
                activeTab === tab.key
                  ? "border-b-2 border-blue-500 font-semibold"
                  : "text-gray-600"
              }`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "editor" && (
          <div>
            <Section
              title="Modeling"
              description="Which blocks the editor offers and how it shows them."
            >
              <Setting
                label="Experience Level"
                info="Explorer: new to quantum computing, curious and starting the journey. Pioneer: advanced understanding, pushing the frontier of quantum computing."
              >
                <select
                  className="qwm-input"
                  value={localExperienceLevel}
                  onChange={(e) => setLocalExperienceLevel(e.target.value)}
                >
                  <option value="explorer">Explorer</option>
                  <option value="pioneer">Pioneer</option>
                </select>
              </Setting>
              <Setting
                label="Angle Unit"
                info="Unit in which newly added rotation gates start, e.g. RX or CRX. Gates that are already in the model keep their unit, which can be changed in the block. U1, U2 and U3 always use radians."
              >
                <select
                  className="qwm-input"
                  aria-label="Angle Unit"
                  value={localPreferredAngleUnit}
                  onChange={(e) =>
                    setLocalPreferredAngleUnit(e.target.value as AngleUnit)
                  }
                >
                  <option value="degree">Degree</option>
                  <option value="radian">Radian</option>
                </select>
              </Setting>
              <Setting
                label="Compact Visualization"
                info="Reduces visual space by compressing the blocks on the canvas. Recommended for advanced users."
              >
                <Toggle
                  checked={localCompactVisualization}
                  onChange={setLocalCompactVisualization}
                />
              </Setting>
              <Setting
                label="Completion Guaranteed"
                info="Only shows blocks for which the backend has a suitable implementation, so that the model can be compiled. All other blocks are hidden, and so are single options without an implementation, e.g. the operator *."
              >
                <Toggle
                  checked={localCompletionGuaranteed}
                  onChange={setLocalCompletionGuaranteed}
                  onLabel="Yes"
                  offLabel="No"
                />
              </Setting>
            </Section>

            <Section
              title="Automatic Connections"
              description="Connections the editor creates for you while you move blocks."
            >
              <Setting
                label="Connect dropped blocks to edges"
                info="When you drop a block onto an existing connection, the block is inserted into that connection."
              >
                <Toggle
                  checked={localAutoConnectOnEdgeDrop}
                  onChange={setLocalAutoConnectOnEdgeDrop}
                />
              </Setting>
              <Setting
                label="Connect blocks on the same line"
                info="When you drop a block on the same horizontal line as another block, the two blocks are connected automatically."
              >
                <Toggle
                  checked={localAutoConnectOnSameLine}
                  onChange={setLocalAutoConnectOnSameLine}
                />
              </Setting>
            </Section>

            <Section
              title="Collaboration"
              description="Edit a model together with others in real time."
            >
              <Setting
                label="Collaboration Mode"
                info="Shares the model with everyone connected to the same collaboration server: changes, cursors and selections are synchronised live."
              >
                <Toggle
                  checked={localCollaborationMode}
                  onChange={setLocalCollaborationMode}
                />
              </Setting>
              <Setting
                label="User Name"
                info="Name the other participants see next to your cursor and your selection. Only used in collaboration mode."
              >
                <TextInput
                  value={localUserName}
                  onChange={setLocalUserName}
                  disabled={!localCollaborationMode}
                />
              </Setting>
              <Setting
                label="Collaboration Server"
                info="WebSocket address of the collaboration server that synchronises the model, e.g. ws://127.0.0.1:1234."
              >
                <TextInput
                  value={localCollaboration}
                  onChange={setLocalCollaboration}
                  placeholder="ws://127.0.0.1:1234"
                />
              </Setting>
            </Section>
          </div>
        )}

        {activeTab === "lowCodeEndpoints" && (
          <div>
            <Section
              title="Compilation & Execution"
              description="Services that turn the model into code and run it."
            >
              <Setting
                label="Low-Code Backend"
                info="Backend that compiles the model into OpenQASM and Python code."
              >
                <TextInput value={localLowcode} onChange={setLocalLowcode} />
              </Setting>
              <Setting
                label="Qunicorn"
                info="Service that executes the generated quantum circuits on simulators or quantum hardware."
              >
                <TextInput value={localQunicorn} onChange={setLocalQunicorn} />
              </Setting>
              <Setting
                label="NISQ Analyzer"
                info="Service that analyses the generated circuits and recommends suitable quantum hardware for them."
              >
                <TextInput value={localNisq} onChange={setLocalNisq} />
              </Setting>
            </Section>

            <Section
              title="Workflow & Deployment"
              description="Services that run the generated workflow and deploy the services it needs."
            >
              <Setting
                label="Camunda 7 Endpoint"
                info="REST endpoint of the Camunda 7 engine that runs the generated workflows."
              >
                <TextInput value={localCamunda} onChange={setLocalCamunda} />
              </Setting>
              <Setting
                label="Winery Endpoint"
                info="Winery, the OpenTOSCA modeling tool, which stores the deployment models of the services."
              >
                <TextInput
                  value={localWinery}
                  onChange={setLocalWinery}
                  placeholder="http://localhost:8093/winery"
                />
              </Setting>
              <Setting
                label="OpenTOSCA Container"
                info="OpenTOSCA Container, which deploys the services described in the deployment models."
              >
                <TextInput
                  value={localOpentosca}
                  onChange={setLocalOpentosca}
                  placeholder="http://localhost:1337/csars"
                />
              </Setting>
              <Setting
                label="Host IP"
                info="Replaces localhost in the Winery and Camunda endpoints passed to the OpenTOSCA Container and the deployed services. Use the IP of your machine, not localhost."
              >
                <TextInput
                  value={localHostIp}
                  onChange={setLocalHostIp}
                  placeholder="e.g. 192.168.178.20"
                />
              </Setting>
            </Section>
          </div>
        )}

        {activeTab === "ai" && (
          <div>
            <Section
              title="AI Features"
              description="Model Generation and Algorithm Detection with language models."
            >
              <Setting
                label="Model Generation Backend"
                info="Backend that generates a model from a text description (Model Generation in the toolbar)."
              >
                <TextInput
                  value={localGeneration}
                  onChange={setLocalGeneration}
                />
              </Setting>
              <Setting
                label="OpenAI Token"
                info="API key for OpenAI models, used by the AI features. Leave it empty if you do not use OpenAI."
              >
                <TextInput
                  type="password"
                  value={localOpenAIToken}
                  onChange={setLocalOpenAIToken}
                />
              </Setting>
              <Setting
                label="Mistral Token"
                info="API key for Mistral models, used by the AI features. Leave it empty if you do not use Mistral."
              >
                <TextInput
                  type="password"
                  value={localMistralToken}
                  onChange={setLocalMistralToken}
                />
              </Setting>
            </Section>
          </div>
        )}

        {activeTab === "patternEndpoints" && (
          <div>
            <Section
              title="Pattern Atlas"
              description="Patterns for quantum computing that blocks link to."
            >
              <Setting
                label="Pattern Atlas UI"
                info="Web interface of the Pattern Atlas, opened when you look at the pattern solution of a block."
              >
                <TextInput
                  value={localPatternUI}
                  onChange={setLocalPatternUI}
                />
              </Setting>
              <Setting
                label="Pattern Atlas API"
                info="REST endpoint of the pattern language in the Pattern Atlas, used to look up patterns."
              >
                <TextInput
                  value={localPatternAPI}
                  onChange={setLocalPatternAPI}
                />
              </Setting>
            </Section>
            <Section
              title="QC Atlas"
              description="Knowledge base of quantum algorithms and their implementations."
            >
              <Setting
                label="QC Atlas Endpoint"
                info="Endpoint of the QC Atlas, which provides quantum algorithms and their implementations."
              >
                <TextInput value={localQcAtlas} onChange={setLocalQcAtlas} />
              </Setting>
            </Section>
          </div>
        )}

        {activeTab === "github" && (
          <div>
            <Section
              title="GitHub Repository"
              description="Repository that Upload to GitHub writes the model to."
            >
              <Setting
                label="Repository Owner"
                info="User or organization that owns the repository."
              >
                <TextInput value={localGitOwner} onChange={setLocalGitOwner} />
              </Setting>
              <Setting
                label="Repository Name"
                info="Name of the repository the model is uploaded to."
              >
                <TextInput value={localGitRepo} onChange={setLocalGitRepo} />
              </Setting>
              <Setting label="Branch" info="Branch the model is committed to.">
                <TextInput
                  value={localGitBranch}
                  onChange={setLocalGitBranch}
                />
              </Setting>
              <Setting
                label="Token"
                info="GitHub personal access token with write access to the repository."
              >
                <TextInput
                  type="password"
                  value={localGitToken}
                  onChange={setLocalGitToken}
                />
              </Setting>
            </Section>
          </div>
        )}
      </div>
    </Modal>
  );
};
