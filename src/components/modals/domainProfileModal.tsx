import { useState, useRef, useEffect, useId } from "react";
import Modal from "./Modal";
import { EXAMPLE_PROFILE } from "../tours/exampleData";
import { categories, CategoryEntry } from "../panels/categories";
import {
  ImageIcon,
  Plus,
  Trash2,
  ChevronDown,
  Check,
  GripVertical,
  X,
  FileDown,
  FileUp,
  Boxes,
  ListPlus,
} from "lucide-react";
import { EditableNode, templates } from "@/constants";
import {
  domainBlockHeaderIcon,
  uploadedHeaderIcon,
} from "@/lib/domainBlockIcon";
import { DomainProfileRepositoryPicker } from "./domainProfileRepositoryPicker";
import { BlockImplementationEditor } from "./blockImplementationEditor";
import { ResultsFormEditor } from "./resultsFormEditor";
import { ProfileTemplatesEditor } from "./profileTemplatesEditor";
import type { ProfileTemplate } from "@/lib/profileTemplates";
import { flowSchematic } from "@/lib/templatePreview";
import { DOMAIN_BLOCK_FIELDS } from "@/lib/domainBlockFields";
import { RepositoryDomainProfile } from "../../services/domainProfileRepository";
import { createPortal } from "react-dom";
import { v4 as uuid } from "uuid";
import {
  CLASSICAL_OPERATORS_CATEGORY,
  DATA_TYPES_CATEGORY,
  DomainProfileValidation,
  EditableEnumProfile,
  EditableNodeProfile,
  NodeProfileConstraint,
  NodeProfilePort,
  NodeProfileProperty,
  PortKind,
  PROPERTY_TYPES,
  PortIssues,
  ProfileIssue,
  PropertyIssues,
  QUANTUM_OPERATORS_CATEGORY,
  QUANTUM_REGISTER_TYPE,
  constraintTargets,
  isOperatorCategory,
  profileEnumTypes,
  profileTypes,
  validateDomainProfile,
} from "@/lib/domainProfileValidation";

/** Border and background of a field with an error. */
const errorInputClass = (error: string | null | undefined) =>
  error ? "border-red-500 bg-red-50" : "";

/** Message below a field with an error. */
function ErrorText({ error }: { error: string | null | undefined }) {
  if (!error) return null;

  return <span className="block text-[10px] text-red-600 mt-0.5">{error}</span>;
}

/** Message below a field with a warning. */
function WarningText({ warning }: { warning: string | null | undefined }) {
  if (!warning) return null;

  return (
    <span className="block text-[10px] text-amber-700 mt-0.5">{warning}</span>
  );
}

/** Summary of the errors or warnings of the profile, above the tables. */
function IssueList({
  issues,
  warning = false,
}: {
  issues: ProfileIssue[];
  warning?: boolean;
}) {
  if (issues.length === 0) return null;

  return (
    <div
      className={`rounded-lg border p-4 ${
        warning ? "border-amber-300 bg-amber-50" : "border-red-300 bg-red-50"
      }`}
    >
      <h3
        className={`text-sm font-semibold ${
          warning ? "text-amber-900" : "text-red-900"
        }`}
      >
        {warning
          ? "Please check (saving is still possible)"
          : "Fix these problems before saving"}
      </h3>

      <ul
        className={`mt-1 list-disc pl-5 text-sm ${
          warning ? "text-amber-800" : "text-red-800"
        }`}
      >
        {issues.map((issue, i) => (
          <li key={i}>
            <strong>{issue.subject}</strong> {issue.message}
          </li>
        ))}
      </ul>
    </div>
  );
}

// profiles created before the quantum/classical split used this category
const LEGACY_OPERATORS_CATEGORY = "Operators";

export {
  CLASSICAL_OPERATORS_CATEGORY,
  DATA_TYPES_CATEGORY,
  PROPERTY_TYPES,
  QUANTUM_OPERATORS_CATEGORY,
};
export type {
  EditableEnumProfile,
  EditableNodeProfile,
  NodeProfilePort,
  PortKind,
};

export type DomainProfile = {
  name: string;
  domainBlocks: Record<string, CategoryEntry>;
  domainEnums: Record<string, string[]>;
  /** HTML of the form that shows the results of a workflow, see lib/resultsForm.ts. */
  resultsForm?: string;
};

/** Fields of a block that the editor keeps (the implementation is edited in its own column). */
const PASSTHROUGH_BLOCK_FIELDS = [...DOMAIN_BLOCK_FIELDS, "files"] as const;

const defaultPortKind = (category: string): PortKind =>
  category === QUANTUM_OPERATORS_CATEGORY ? "quantum" : "classical";

// palette icons, the same ones the built-in custom nodes use
const DEFAULT_CATEGORY_ICONS: Record<string, string> = {
  [DATA_TYPES_CATEGORY]: "PaletteIcon_CustomDataType.svg",
  [QUANTUM_OPERATORS_CATEGORY]: "PaletteIcon_CustomQuantumOperator.png",
  [CLASSICAL_OPERATORS_CATEGORY]: "PaletteIcon_CustomClassicalOperator.png",
};

const PLACEHOLDER_ICON = "QAOA.png";

/** True if the icon was not chosen by the user (no upload). */
const isDefaultIcon = (icon: string | string[] | undefined) =>
  !icon ||
  icon === PLACEHOLDER_ICON ||
  Object.values(DEFAULT_CATEGORY_ICONS).includes(icon as string);

const defaultIcon = (category: string) =>
  DEFAULT_CATEGORY_ICONS[category] ?? PLACEHOLDER_ICON;

function normalizeCategory(category: string): string {
  return category === LEGACY_OPERATORS_CATEGORY
    ? CLASSICAL_OPERATORS_CATEGORY
    : category;
}

function normalizePorts(
  ports: any[] | undefined,
  category: string,
): NodeProfilePort[] {
  return (ports ?? []).map((port: any) => ({
    name: port?.name ?? "",
    type: port?.type ?? "",
    kind:
      category === CLASSICAL_OPERATORS_CATEGORY
        ? "classical"
        : (port?.kind ?? defaultPortKind(category)),
    optional: !!port?.optional,
  }));
}

/**
 * Convert a stored block (domain profile entry, repository block or imported
 * JSON node) into the editor's representation.
 */
function toEditableNode(raw: any, fallbackCategory = ""): EditableNodeProfile {
  const category = normalizeCategory(raw?.category || fallbackCategory || "");

  // older profiles only stored a list of output type names
  const legacyOutputs = (
    Array.isArray(raw?.outputType) ? raw.outputType : [raw?.outputType]
  )
    .filter(Boolean)
    .map((type: string) => ({ name: "", type, optional: false }));

  return {
    label: raw?.label ?? "",
    description: raw?.description ?? "",
    icon: isDefaultIcon(raw?.icon) ? defaultIcon(category) : raw.icon,
    visible: raw?.visible ?? true,
    category,
    inputs: normalizePorts(raw?.inputPorts ?? raw?.inputs, category),
    outputs: normalizePorts(
      raw?.outputPorts ?? raw?.outputs ?? legacyOutputs,
      category,
    ),
    properties: raw?.properties ?? [],
    constraints: raw?.constraints ?? [],
    mapping: raw?.mapping ?? [[]],
    // not edited here, but kept when the profile is saved
    ...Object.fromEntries(
      PASSTHROUGH_BLOCK_FIELDS.filter((key) => raw?.[key]).map((key) => [
        key,
        raw[key],
      ]),
    ),

    originalLabel: raw?.originalLabel || raw?.label || "",
    originalDescription: raw?.originalDescription || raw?.description || "",
    originalIcon: raw?.originalIcon || raw?.icon || "QAOA.png",
  };
}

/**
 * Convert a profile revision from the repository into the editor's flat node
 * list.
 */
function toEditableNodes(
  profile: RepositoryDomainProfile,
): EditableNodeProfile[] {
  return Object.entries(profile.domainBlocks ?? {}).flatMap(
    ([category, blocks]) =>
      (blocks ?? []).map((block) =>
        toEditableNode({ ...block, category }, category),
      ),
  );
}

/** Templates of a saved profile or of an imported (exported) profile file. */
function toProfileTemplates(content: any): ProfileTemplate[] {
  return (Array.isArray(content) ? content : [])
    .filter((t: any) => t?.label && t?.flowData)
    .map((t: any) => ({
      label: t.label,
      description: t.description ?? "",
      flowData: t.flowData,
    }));
}

function toTemplateCategoryEntry(
  profileTemplates: ProfileTemplate[],
): CategoryEntry {
  return {
    description: "Ready-made models of the domain.",
    content: profileTemplates.map((t) => ({
      label: t.label,
      type: templates,
      icon: flowSchematic(t.flowData) ?? "Templates.png",
      description: t.description,
      completionGuaranteed: true,
      compactOptions: [true, false],
      flowData: t.flowData,
    })) as any,
  };
}

function toEditableNodesFromDomainProfile(
  profile: DomainProfile,
): EditableNodeProfile[] {
  return Object.entries(profile.domainBlocks ?? {}).flatMap(
    ([category, entry]: any) => {
      // templates of a profile are models, not blocks
      if (category === templates) return [];
      const content = entry?.content ?? [];

      return (Array.isArray(content) ? content : []).map((node: any) =>
        toEditableNode(node, category),
      );
    },
  );
}

/**
 * Convert stored enums (of a saved profile, a repository profile or an
 * imported file) into the editor's representation.
 */
function toEditableEnums(
  domainEnums: Record<string, string[]> | undefined,
): EditableEnumProfile[] {
  // older profiles have no enums (or if not used at all)
  return Object.entries(domainEnums ?? {}).map(([name, values]) => ({
    id: uuid(),
    name,
    referencedName: name.trim(),
    values: Array.isArray(values) ? values : [],
  }));
}

/**
 * Convert the editor's enums into the stored format (enum name -> values),
 * used for saving and exporting.
 */
function toDomainEnums(
  enums: EditableEnumProfile[],
): Record<string, string[]> {
  return enums.reduce(
    (acc, domainEnum) => {
      acc[domainEnum.name.trim()] = domainEnum.values.map((value) =>
        value.trim(),
      );

      return acc;
    },
    {} as Record<string, string[]>,
  );
}

function extractNodeLabels(content: any): Record<string, string> {
  const labels: Record<string, string> = {};

  const walk = (value: any) => {
    if (Array.isArray(value)) {
      value.forEach((n) => {
        if (n?.label && n?.description) {
          labels[n.label] = n.description;
        }
      });
    } else if (typeof value === "object" && value !== null) {
      Object.values(value).forEach(walk);
    }
  };

  walk(content);

  return labels;
}

function PropertyEditor({
  properties,
  issues,
  definedEnumTypes,
  deletedEnumTypes,
  onChange,
}: {
  properties: NodeProfileProperty[];
  /** Problems of the properties, aligned with properties. */
  issues: PropertyIssues[];
  definedEnumTypes: string[];
  deletedEnumTypes: string[];
  onChange: (props: NodeProfileProperty[]) => void;
}) {
  const addProperty = () => {
    onChange([
      ...properties,
      {
        name: "",
        type: "",
        required: true,
      },
    ]);
  };

  const updateProperty = (
    index: number,
    field: keyof NodeProfileProperty,
    value: any,
  ) => {
    const newProps = [...properties];

    newProps[index] = {
      ...newProps[index],
      [field]: value,
    };

    onChange(newProps);
  };

  const removeProperty = (index: number) => {
    onChange(properties.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3 min-w-[200px]">
      {properties.map((prop, idx) => (
        <div
          key={idx}
          className={`p-2 border rounded relative group ${
            prop.required
              ? "bg-gray-50"
              : "border-dashed border-gray-400 bg-white"
          }`}
        >
          <button
            type="button"
            onClick={() => removeProperty(idx)}
            className="absolute -top-2 -right-2 bg-red-100 text-red-600 rounded-full p-1 hover:bg-red-200"
          >
            <Trash2 size={12} />
          </button>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase">
                Name
              </label>

              <input
                className={`w-full border rounded px-1 py-0.5 text-xs ${errorInputClass(
                  issues[idx]?.name,
                )}`}
                value={prop.name}
                onChange={(e) => updateProperty(idx, "name", e.target.value)}
              />

              <ErrorText error={issues[idx]?.name} />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase">
                Type
              </label>

              <select
                className={`w-full border rounded px-1 py-0.5 text-xs ${
                  errorInputClass(issues[idx]?.type) || "bg-white"
                }`}
                value={prop.type}
                onChange={(e) => updateProperty(idx, "type", e.target.value)}
              >
                <option value="" disabled>
                  Select...
                </option>
                <optgroup label="Types">
                  {PROPERTY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </optgroup>
                {definedEnumTypes.length > 0 && (
                  <optgroup label="Enums">
                    {definedEnumTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </optgroup>
                )}
                {/* a type of an older profile stays selectable, a deleted enum
                    is only shown until another type is chosen */}
                {prop.type &&
                  !PROPERTY_TYPES.includes(prop.type) &&
                  !definedEnumTypes.includes(prop.type) &&
                  (deletedEnumTypes.includes(prop.type) ? (
                    <option value={prop.type} disabled>
                      {prop.type}
                    </option>
                  ) : (
                    <option value={prop.type}>{prop.type} (not in list)</option>
                  ))}
              </select>

              <ErrorText error={issues[idx]?.type} />
            </div>
          </div>

          <label className="mt-2 flex items-center justify-end gap-1 text-[10px] text-gray-600 cursor-pointer">
            <input
              type="checkbox"
              checked={!!prop.required}
              onChange={(e) =>
                updateProperty(idx, "required", e.target.checked)
              }
            />
            Required
          </label>
        </div>
      ))}

      <button
        type="button"
        onClick={addProperty}
        className="flex items-center justify-center gap-1 w-full py-1 border-2 border-dashed border-gray-300 rounded text-gray-500 hover:border-blue-400 hover:text-blue-500 text-xs font-medium transition-colors"
      >
        <Plus size={14} />
        Add Property
      </button>
    </div>
  );
}

function ConstraintEditor({
  constraints,
  propertyOptions,
  issues,
  warnings,
  onChange,
}: {
  constraints: NodeProfileConstraint[];
  /** Properties a constraint can refer to (see constraintTargets). */
  propertyOptions: string[];
  /** Problems of the constraints, aligned with constraints. */
  issues: (string | null)[];
  /** Warnings of the constraints, aligned with constraints. */
  warnings: (string | null)[];
  onChange: (props: NodeProfileConstraint[]) => void;
}) {
  const constraintOptions = ["==", "!=", "<", ">", "<=", ">="];

  const addConstraint = () => {
    onChange([
      ...constraints,
      {
        propertyName: "",
        constraint: "",
        value: "",
      },
    ]);
  };

  const updateConstraint = (
    index: number,
    field: keyof NodeProfileConstraint,
    value: any,
  ) => {
    const newConstraints = [...constraints];

    newConstraints[index] = {
      ...newConstraints[index],
      [field]: value,
    };

    onChange(newConstraints);
  };

  const removeConstraint = (index: number) => {
    onChange(constraints.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3 min-w-[200px]">
      {constraints.map((con, idx) => {
        return (
          <div
            key={idx}
            className={`p-2 border rounded relative group ${
              issues[idx]
                ? "border-red-500 bg-red-50"
                : warnings[idx]
                  ? "border-amber-500 bg-amber-50"
                  : "bg-gray-50"
            }`}
          >
            <button
              type="button"
              onClick={() => removeConstraint(idx)}
              className="absolute -top-2 -right-2 bg-red-100 text-red-600 rounded-full p-1 hover:bg-red-200"
            >
              <Trash2 size={12} />
            </button>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase">
                  Property
                </label>

                <select
                  className="w-full border rounded px-1 py-0.5 text-xs bg-white"
                  value={con.propertyName}
                  onChange={(e) =>
                    updateConstraint(idx, "propertyName", e.target.value)
                  }
                >
                  <option value="">Select...</option>

                  {propertyOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}

                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase">
                  Constraint
                </label>

                <select
                  className="w-full border rounded px-1 py-0.5 text-xs bg-white"
                  value={con.constraint}
                  onChange={(e) =>
                    updateConstraint(idx, "constraint", e.target.value)
                  }
                >
                  <option value="">Select...</option>

                  {constraintOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-500 uppercase">
                  Value
                </label>

                <input
                  className="w-full border rounded px-1 py-0.5 text-xs bg-white"
                  value={con.value}
                  placeholder="Value..."
                  onChange={(e) =>
                    updateConstraint(idx, "value", e.target.value)
                  }
                />
              </div>
            </div>

            {issues[idx] && (
              <span className="block text-[10px] text-red-600 mt-1 text-left">
                {issues[idx]}
              </span>
            )}

            {!issues[idx] && warnings[idx] && (
              <span className="block text-[10px] text-amber-700 mt-1 text-left">
                {warnings[idx]}
              </span>
            )}
          </div>
        );
      })}

      <button
        type="button"
        onClick={addConstraint}
        className="flex items-center justify-center gap-1 w-full py-1 border-2 border-dashed border-gray-300 rounded text-gray-500 hover:border-blue-400 hover:text-blue-500 text-xs font-medium transition-colors"
      >
        <Plus size={14} />
        Add Constraint
      </button>
    </div>
  );
}

function ValuesEditor({
  values,
  duplicateValues,
  onChange,
}: {
  values: string[];
  duplicateValues: Set<string>;
  onChange: (values: string[]) => void;
}) {
  const valueError = (value: string) => {
    if (!value.trim()) return "Value must not be empty";

    if (duplicateValues.has(value.trim())) return "Value must be unique";

    return null;
  };

  const addValue = () => {
    onChange([...values, ""]);
  };

  const updateValue = (index: number, value: string) => {
    const newValues = [...values];

    newValues[index] = value;

    onChange(newValues);
  };

  const removeValue = (index: number) => {
    onChange(values.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2 min-w-[200px]">
      {values.map((value, idx) => (
        <div key={idx}>
          <div className="flex items-center gap-1">
            <input
              className={`w-full border rounded px-1 py-0.5 text-xs ${
                valueError(value) ? "border-red-500 bg-red-50" : ""
              }`}
              value={value}
              placeholder="Value..."
              onChange={(e) => updateValue(idx, e.target.value)}
            />

            <button
              type="button"
              onClick={() => removeValue(idx)}
              className="bg-red-100 text-red-600 rounded-full p-1 hover:bg-red-200"
            >
              <Trash2 size={12} />
            </button>
          </div>

          {valueError(value) && (
            <span className="block text-[10px] text-red-600 mt-0.5">
              {valueError(value)}
            </span>
          )}
        </div>
      ))}

      {values.length === 0 && (
        <span className="block text-[10px] text-red-600">
          Add at least one value
        </span>
      )}

      <button
        type="button"
        onClick={addValue}
        className="flex items-center justify-center gap-1 w-full py-1 border-2 border-dashed border-gray-300 rounded text-gray-500 hover:border-blue-400 hover:text-blue-500 text-xs font-medium transition-colors"
      >
        <Plus size={14} />
        Add Value
      </button>
    </div>
  );
}


const staticMappingOptions = {
  Number: "Number",
  Array: "Array",
  QUBO: "QUBO",
  QAOA: "QAOA",
  VQE: "VQE",
  QAE: "QAE",
};

const dynamicMappingOptions = extractNodeLabels(categories);

const mappingOptions: Record<string, string> = {
  ...staticMappingOptions,
  ...dynamicMappingOptions,
};

function PortEditor({
  ports,
  category,
  addLabel,
  duplicateNames,
  issues,
  listError,
  listWarning,
  definedTypes,
  onChange,
}: {
  ports: NodeProfilePort[];
  category: string;
  addLabel: string;
  duplicateNames: Set<string>;
  /** Problems of the ports, aligned with ports. */
  issues: PortIssues[];
  /** Error of the ports as a whole (e.g. none defined). */
  listError?: string | null;
  /** Warning of the ports as a whole (e.g. none defined). */
  listWarning?: string | null;
  /** Types defined in the profile (output types of its blocks), offered as types. */
  definedTypes: string[];
  onChange: (ports: NodeProfilePort[]) => void;
}) {
  // only quantum operators can mix quantum and classical ports
  const kindSelectable = category === QUANTUM_OPERATORS_CATEGORY;
  const listId = useId();
  const suggestions = (kind: PortKind) =>
    kind === "quantum"
      ? [QUANTUM_REGISTER_TYPE]
      : [
          ...definedTypes,
          ...PROPERTY_TYPES.filter((t) => !definedTypes.includes(t)),
        ];

  const addPort = () => {
    const kind = defaultPortKind(category);

    onChange([
      ...ports,
      {
        name: "",
        type: kind === "quantum" ? "quantum register" : "",
        kind,
        optional: false,
      },
    ]);
  };

  const updatePort = (
    index: number,
    field: keyof NodeProfilePort,
    value: any,
  ) => {
    const newPorts = [...ports];

    newPorts[index] = {
      ...newPorts[index],
      [field]: value,
    };

    if (field === "kind") {
      const { type } = newPorts[index];
      newPorts[index].type =
        value === "quantum"
          ? QUANTUM_REGISTER_TYPE
          : type === QUANTUM_REGISTER_TYPE
            ? ""
            : type;
    }

    onChange(newPorts);
  };

  const removePort = (index: number) => {
    onChange(ports.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3 min-w-[200px]">
      {ports.map((port, idx) => (
        <div
          key={idx}
          className={`p-2 border rounded relative group ${
            port.optional
              ? "border-dashed border-gray-400 bg-white"
              : "bg-gray-50"
          }`}
        >
          <button
            type="button"
            onClick={() => removePort(idx)}
            className="absolute -top-2 -right-2 bg-red-100 text-red-600 rounded-full p-1 hover:bg-red-200"
          >
            <Trash2 size={12} />
          </button>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase">
                Name
              </label>

              <input
                className={`w-full border rounded px-1 py-0.5 text-xs ${errorInputClass(
                  duplicateNames.has(port.name.trim())
                    ? "Name must be unique"
                    : issues[idx]?.name,
                )}`}
                value={port.name}
                onChange={(e) => updatePort(idx, "name", e.target.value)}
              />

              <ErrorText
                error={
                  duplicateNames.has(port.name.trim())
                    ? "Name must be unique"
                    : issues[idx]?.name
                }
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase">
                Type
              </label>

              {/* a type of the profile, or a new one */}
              <input
                className={`w-full border rounded px-1 py-0.5 text-xs ${errorInputClass(
                  issues[idx]?.type,
                )}`}
                list={`${listId}-${port.kind}`}
                placeholder="Select or type..."
                value={port.type}
                onChange={(e) => updatePort(idx, "type", e.target.value)}
              />

              <ErrorText error={issues[idx]?.type} />
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            {kindSelectable ? (
              <select
                className="border rounded px-1 py-0.5 text-xs bg-white"
                value={port.kind}
                onChange={(e) => updatePort(idx, "kind", e.target.value)}
              >
                <option value="quantum">Quantum</option>
                <option value="classical">Classical</option>
              </select>
            ) : (
              <span className="text-[10px] text-gray-500 uppercase">
                Classical
              </span>
            )}

            <label className="flex items-center gap-1 text-[10px] text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                checked={port.optional}
                onChange={(e) => updatePort(idx, "optional", e.target.checked)}
              />
              Optional
            </label>
          </div>
        </div>
      ))}

      <ErrorText error={listError} />

      <WarningText warning={listWarning} />

      <button
        type="button"
        onClick={addPort}
        className="flex items-center justify-center gap-1 w-full py-1 border-2 border-dashed border-gray-300 rounded text-gray-500 hover:border-blue-400 hover:text-blue-500 text-xs font-medium transition-colors"
      >
        <Plus size={14} />
        {addLabel}
      </button>

      {(["classical", "quantum"] as PortKind[]).map((kind) => (
        <datalist key={kind} id={`${listId}-${kind}`}>
          {suggestions(kind).map((type) => (
            <option key={type} value={type} />
          ))}
        </datalist>
      ))}
    </div>
  );
}

export function MappingGroup({
  selected,
  onToggle,
  onRemove,
}: {
  selected: string[];
  onToggle: (val: string) => void;
  onRemove: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

  const dropdownRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredOptions = Object.entries(mappingOptions).filter(
    ([option, desc]) => {
      const search = searchTerm.trim().toLowerCase();

      if (!search) return true;

      return (
        option.toLowerCase().includes(search) ||
        desc.toLowerCase().includes(search)
      );
    },
  );

  /**
   * Positioniert das Dropdown relativ zum Mapping-Button.
   */
  const updateDropdownPosition = () => {
    if (!buttonRef.current) return;

    const rect = buttonRef.current.getBoundingClientRect();

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    // Wenn unten nicht genug Platz ist, öffnen wir nach oben.
    const openUp = spaceBelow < 350 && spaceAbove > spaceBelow;

    const maxHeight = Math.min(
      500,
      Math.max(250, openUp ? spaceAbove - 16 : spaceBelow - 16),
    );

    setDropdownStyle({
      position: "fixed",
      left: rect.left,
      width: Math.max(rect.width, 320),
      zIndex: 9999,
      maxHeight,

      ...(openUp
        ? {
            bottom: window.innerHeight - rect.top + 4,
          }
        : {
            top: rect.bottom + 4,
          }),
    });
  };

  /**
   * Dropdown-Position beim Scrollen des Modal-Inhalts
   * und beim Resize aktualisieren.
   */
  useEffect(() => {
    if (!isOpen) return;

    updateDropdownPosition();

    const handleScroll = () => {
      updateDropdownPosition();
    };

    const handleResize = () => {
      updateDropdownPosition();
    };

    window.addEventListener("scroll", handleScroll, true);

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("scroll", handleScroll, true);

      window.removeEventListener("resize", handleResize);
    };
  }, [isOpen]);

  /**
   * Click außerhalb schließt das Dropdown.
   *
   * Wichtig:
   * "click" statt "mousedown", damit ein Scrollen
   * nicht sofort das Dropdown schließt.
   */
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      const clickedButton = buttonRef.current?.contains(target);

      const clickedMenu = menuRef.current?.contains(target);

      if (!clickedButton && !clickedMenu) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };

    document.addEventListener("click", handleClickOutside);

    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, [isOpen]);

  /**
   * Suche fokussieren, wenn Dropdown geöffnet wird.
   */
  useEffect(() => {
    if (!isOpen) return;

    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 0);
  }, [isOpen]);

  /**
   * Highlight immer auf gültigen Eintrag setzen,
   * wenn sich die Suche verändert.
   */
  useEffect(() => {
    setHighlightedIndex(0);
  }, [searchTerm]);

  /**
   * Aktuell hervorgehobenen Eintrag sichtbar machen.
   */
  useEffect(() => {
    if (!isOpen) return;

    const menu = menuRef.current;

    if (!menu) return;

    const optionElements = menu.querySelectorAll("[data-mapping-option]");

    const active = optionElements[highlightedIndex] as HTMLElement | undefined;

    active?.scrollIntoView({
      block: "nearest",
    });
  }, [highlightedIndex, isOpen, filteredOptions.length]);

  /**
   * Tastatur-Navigation.
   */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();

      setIsOpen(false);
      setSearchTerm("");

      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();

      if (filteredOptions.length === 0) {
        return;
      }

      setHighlightedIndex((prev) =>
        prev < filteredOptions.length - 1 ? prev + 1 : 0,
      );

      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();

      if (filteredOptions.length === 0) {
        return;
      }

      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : filteredOptions.length - 1,
      );

      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();

      const option = filteredOptions[highlightedIndex]?.[0];

      if (option) {
        onToggle(option);
      }

      return;
    }
  };

  const handleToggle = (option: string) => {
    onToggle(option);
  };

  return (
    <div
      ref={dropdownRef}
      className="relative mb-2 flex items-center gap-2 group"
    >
      <div className="flex-1 min-w-0">
        {/* Mapping Button */}
        <button
          ref={buttonRef}
          type="button"
          onClick={() => {
            const next = !isOpen;

            setIsOpen(next);

            if (!next) {
              setSearchTerm("");
            }
          }}
          className="w-full flex items-center justify-between bg-white border rounded px-2 py-1.5 text-xs hover:border-blue-400 transition-colors"
        >
          <span className="truncate">
            {selected.length > 0 ? selected.join(" + ") : "Select mapping..."}
          </span>

          <ChevronDown
            size={14}
            className={`flex-shrink-0 transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* Dropdown */}
        {isOpen &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              ref={menuRef}
              style={dropdownStyle}
              className="bg-white border border-gray-200 rounded-md shadow-2xl overflow-hidden"
            >
              {/* Search */}
              <div className="p-2 border-b bg-gray-50">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type to search..."
                  className="w-full border rounded px-2 py-1.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                />

                {/* Kleine Hilfe */}
                <div className="mt-1.5 text-[10px] text-gray-400">
                  ↑ ↓ navigate · Enter select · Esc close
                </div>
              </div>

              {/* Mapping Liste */}
              <div className="max-h-[500px] overflow-y-auto">
                {filteredOptions.length === 0 ? (
                  <div className="px-3 py-5 text-xs text-gray-400 text-center">
                    No matching mappings
                  </div>
                ) : (
                  filteredOptions.map(([option, desc], index) => {
                    const isChecked = selected.includes(option);

                    const isHighlighted = index === highlightedIndex;

                    return (
                      <div
                        key={option}
                        data-mapping-option
                        title={desc}
                        onMouseEnter={() => setHighlightedIndex(index)}
                        onClick={() => handleToggle(option)}
                        className={`
                            flex items-start gap-2
                            px-3 py-2.5
                            cursor-pointer
                            text-xs
                            border-b border-gray-50
                            transition-colors
                            ${isHighlighted ? "bg-blue-50" : "hover:bg-blue-50"}
                          `}
                      >
                        {/* Checkbox */}
                        <div
                          className={`
                              w-4 h-4 mt-0.5
                              border rounded
                              flex items-center
                              justify-center
                              flex-shrink-0
                              ${
                                isChecked
                                  ? "bg-blue-500 border-blue-500"
                                  : "bg-white border-gray-300"
                              }
                            `}
                        >
                          {isChecked && (
                            <Check size={10} className="text-white" />
                          )}
                        </div>

                        {/* Mapping Text */}
                        <div className="min-w-0 flex-1">
                          <div
                            className={
                              isChecked
                                ? "font-bold text-blue-700 break-words"
                                : "text-gray-700 break-words"
                            }
                          >
                            {option}
                          </div>

                          {desc && desc !== option && (
                            <div className="text-[10px] text-gray-400 mt-0.5 break-words">
                              {desc}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div className="border-t bg-gray-50 px-3 py-1.5 text-[10px] text-gray-400 flex justify-between">
                <span>{filteredOptions.length} mappings</span>

                <span>{selected.length} selected</span>
              </div>
            </div>,
            document.body,
          )}
      </div>

      {/* Remove */}
      <button
        type="button"
        onClick={onRemove}
        className="bg-red-100 text-red-600 rounded-full p-1 hover:bg-red-200 flex-shrink-0"
      >
        <Trash2 size={12} />
      </button>
    </div>
  );
}
export function MappingEditor({
  mappings,
  onChange,
}: {
  mappings: string[][];
  onChange: (newMappings: string[][]) => void;
}) {
  const handleToggle = (groupIdx: number, val: string) => {
    const newMappings = [...mappings];
    const currentGroup = newMappings[groupIdx] || [];

    if (currentGroup.includes(val)) {
      newMappings[groupIdx] = currentGroup.filter((v) => v !== val);
    } else {
      newMappings[groupIdx] = [...currentGroup, val].sort();
    }

    onChange(newMappings);
  };

  const addGroup = () => onChange([...mappings, []]);

  const removeGroup = (idx: number) =>
    onChange(mappings.filter((_, i) => i !== idx));

  return (
    <div className="min-w-[300px] p-1">
      {mappings.map((group, idx) => (
        <MappingGroup
          key={idx}
          selected={group}
          onToggle={(val) => handleToggle(idx, val)}
          onRemove={() => removeGroup(idx)}
        />
      ))}

      <button
        type="button"
        onClick={addGroup}
        className="flex items-center justify-center gap-1 w-full py-1 border-2 border-dashed border-gray-200 rounded text-gray-400 hover:border-blue-300 hover:text-blue-500 text-[10px] transition-all"
      >
        <Plus size={12} />
        Add Mapping
      </button>
    </div>
  );
}

const EXAMPLE_NODES = toEditableNodesFromDomainProfile(EXAMPLE_PROFILE);
const EXAMPLE_ENUMS = toEditableEnums(EXAMPLE_PROFILE.domainEnums);

export default function DomainProfileTableModal({
  open,
  onClose,
  onSave,
  initialProfile,
  profiles,
  editingProfileIndex,
  onEditProfile,
  onSaveProfiles,
  onDuplicateProfile,
  getCurrentModel,
  showExample = false,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (profile: any) => void;
  initialProfile: DomainProfile | null;
  profiles: DomainProfile[];
  editingProfileIndex: number | null;
  onEditProfile: (index: number) => void;
  /** Persists the saved-profile list after deleting / reordering */
  onSaveProfiles: (profiles: DomainProfile[]) => void;
  onDuplicateProfile: (index: number) => void;
  /** The model on the canvas, to add it to the templates of the profile. */
  getCurrentModel: () => any;
  /** Shows an example instead of the entered profile (tutorial). The input itself is kept. */
  showExample?: boolean;
}) {
  const [ownNodes, setLocalNodes] = useState<EditableNodeProfile[]>([]);

  const [ownEnums, setLocalEnums] = useState<EditableEnumProfile[]>([]);
  // models offered as templates in the palette
  const [ownTemplates, setLocalTemplates] = useState<ProfileTemplate[]>([]);
  // UI of the "Analyze Results" task of the workflows
  const [ownResultsForm, setResultsForm] = useState<string | undefined>();

  const [ownRemovedEnumNames, setRemovedEnumNames] = useState<string[]>([]);

  const [ownProfileName, setProfileName] = useState("");

  const localNodes = showExample ? EXAMPLE_NODES : ownNodes;
  const localEnums = showExample ? EXAMPLE_ENUMS : ownEnums;
  const localTemplates = showExample ? [] : ownTemplates;
  const resultsForm = showExample ? undefined : ownResultsForm;
  const removedEnumNames = showExample ? [] : ownRemovedEnumNames;
  const profileName = showExample ? EXAMPLE_PROFILE.name : ownProfileName;

  const [draggedProfileIndex, setDraggedProfileIndex] = useState<number | null>(
    null,
  );

  const [ownDuplicateWarning, setDuplicateWarning] = useState<{
    originalName: string;
    versionedName: string;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<"saved" | "create">("create");

  // Deleting and reordering in the "Saved Profiles" tab only edit this draft.
  // They are applied with "Save Changes" and discarded with "Cancel".
  const [draftProfiles, setDraftProfiles] = useState<DomainProfile[] | null>(
    null,
  );
  const duplicateWarning = showExample ? null : ownDuplicateWarning;
  const ownProfiles = draftProfiles ?? profiles;
  const shownProfiles =
    showExample && ownProfiles.length === 0 ? [EXAMPLE_PROFILE] : ownProfiles;

  const [profileSearch, setProfileSearch] = useState("");
  const profileQuery = showExample ? "" : profileSearch.trim().toLowerCase();
  // The rows keep their index in the whole list, all actions refer to it.
  const foundProfiles = shownProfiles
    .map((profile, index) => ({ profile, index }))
    .filter(({ profile }) =>
      (profile.name ?? "").toLowerCase().includes(profileQuery),
    );
  const hasUnsavedProfileChanges = draftProfiles !== null;
  const unsavedChangesHint = hasUnsavedProfileChanges
    ? "Save or cancel your changes first"
    : undefined;

  useEffect(() => {
    setRemovedEnumNames([]);
    setDraftProfiles(null);

    setLocalTemplates(
      toProfileTemplates(initialProfile?.domainBlocks?.[templates]?.content),
    );
    setResultsForm(initialProfile?.resultsForm);

    if (!open) {
      setLocalNodes([]);
      setLocalEnums([]);
      setProfileName("");
      setDraggedProfileIndex(null);
      setProfileSearch("");
      setDuplicateWarning(null);
      setActiveTab("create");
      return;
    }

    if (initialProfile) {
      setProfileName(initialProfile.name);
      setLocalNodes(toEditableNodesFromDomainProfile(initialProfile));
      setLocalEnums(toEditableEnums(initialProfile.domainEnums));
      setDuplicateWarning(null);
      setActiveTab("create");
      return;
    }

    setProfileName("");
    setLocalNodes([]);
    setLocalEnums([]);
    setDuplicateWarning(null);
    setActiveTab("create");
  }, [open, initialProfile]);

  const getVersionedProfileName = (name: string): string => {
    const normalizedNames = profiles.map((profile) =>
      profile.name.trim().toLowerCase(),
    );

    let version = 2;
    let candidate = `${name} v${version}`;

    while (normalizedNames.includes(candidate.toLowerCase())) {
      version++;
      candidate = `${name} v${version}`;
    }

    return candidate;
  };

  const saveProfileWithName = (finalName: string) => {
    const domainEnums = toDomainEnums(localEnums);
    const domainBlocks = localNodes.reduce(
      (acc, node) => {
        const cat = node.category || "Uncategorized";

        if (!acc[cat]) {
          acc[cat] = {
            description: "",
            content: [],
          };
        }

        const type = EditableNode;
        const isOperator = isOperatorCategory(node.category);

        const nodeData = {
          label: node.label,
          description: node.description,
          icon: node.icon,
          type: type,
          category: node.category,
          outputType: node.outputs.map((port) => port.type),
          inputPorts: isOperator ? node.inputs : [],
          outputPorts: node.outputs,
          properties: node.properties,
          constraints: node.constraints,
          mapping: node.mapping,
          enumValues: domainEnums,
          completionGuaranteed: true,
          compactOptions: [true, false],
          isDataType: node.category === DATA_TYPES_CATEGORY,
          ...(isOperator && {
            operatorKind: defaultPortKind(node.category),
          }),
          ...Object.fromEntries(
            PASSTHROUGH_BLOCK_FIELDS.filter((key) => node[key]).map((key) => [
              key,
              node[key],
            ]),
          ),
        };

        (acc[cat].content as any[]).push(nodeData);

        return acc;
      },
      {} as Record<string, CategoryEntry>,
    );

    if (localTemplates.length > 0) {
      domainBlocks[templates] = toTemplateCategoryEntry(localTemplates);
    }

    const newProfile: DomainProfile = {
      name: finalName,
      domainBlocks,
      domainEnums,
      ...(resultsForm && { resultsForm }),
    };

    onSave(newProfile);
    onClose();
  };

  // types defined in the profile, offered for the inputs and outputs
  const definedTypes = profileTypes(localNodes);

  const definedEnumTypes = profileEnumTypes(localEnums);

  // an enum is used as a type, so its name must not be a type already
  const existingTypes = [
    ...PROPERTY_TYPES,
    QUANTUM_REGISTER_TYPE,
    ...definedTypes,
  ];

  const validation: DomainProfileValidation = validateDomainProfile({
    profileName,
    otherProfileNames: (showExample ? [] : profiles)
      .filter((_, index) => index !== editingProfileIndex)
      .map((profile) => profile.name),
    nodes: localNodes,
    enums: localEnums,
    removedEnumNames,
  });

  const { deletedEnumTypes } = validation;

  const hasBlockingErrors = validation.errors.length > 0;

  const saveProfile = () => {
    if (hasBlockingErrors) return;

    const requestedName = profileName.trim() || "Untitled Profile";

    const existingProfile = profiles.find(
      (profile, index) =>
        index !== editingProfileIndex &&
        profile.name.trim().toLowerCase() === requestedName.toLowerCase(),
    );

    if (existingProfile) {
      const versionedName = getVersionedProfileName(requestedName);

      setDuplicateWarning({
        originalName: requestedName,
        versionedName,
      });

      return;
    }

    saveProfileWithName(requestedName);
  };

  const updateNode = (
    index: number,
    field: keyof EditableNodeProfile,
    value: any,
  ) => {
    setLocalNodes((prev) => {
      const copy: any = structuredClone(prev);

      copy[index] = {
        ...copy[index],
        [field]: value,
      };

      if (field === "category" && isDefaultIcon(copy[index].icon)) {
        copy[index].icon = defaultIcon(value);
      }

      // classical operators cannot have quantum ports
      if (field === "category" && value === CLASSICAL_OPERATORS_CATEGORY) {
        const toClassical = (port: NodeProfilePort) => ({
          ...port,
          kind: "classical",
          type: port.type === "quantum register" ? "" : port.type,
        });

        copy[index].inputs = copy[index].inputs.map(toClassical);
        copy[index].outputs = copy[index].outputs.map(toClassical);
      }

      return copy;
    });
  };

  const addNode = () => {
    const newNode: EditableNodeProfile = {
      label: "",
      description: "",
      icon: "QAOA.png",
      visible: true,
      category: "",
      inputs: [],
      outputs: [],
      properties: [],
      constraints: [],
      mapping: [[]],
      originalLabel: "",
      originalDescription: "",
      originalIcon: "",
    };

    // a new block goes to the top of the list
    setLocalNodes([newNode, ...localNodes]);
  };

  const removeNode = (index: number) => {
    setLocalNodes((prev) => prev.filter((_, i) => i !== index));
  };

  const addEnum = () => {
    const newEnum: EditableEnumProfile = {
      id: uuid(),
      name: "",
      referencedName: "",
      values: [],
    };

    // a new enum goes to the top of the list
    setLocalEnums([newEnum, ...localEnums]);
  };

  const updateEnum = (
    index: number,
    field: keyof EditableEnumProfile,
    value: any,
  ) => {
    setLocalEnums((prev) => {
      const copy: any = structuredClone(prev);
    
      copy[index] = {
        ...copy[index],
        [field]: value,
      };

      return copy;
    });
  };

  /**
   * Updates enums name and keeps the properties using it as their type in sync.
   * If typed name is not valid only the input changes and referencedName and the
   * properties keep the last valid name.
   */
  const renameEnum = (index: number, name: string) => {
    const previousName = localEnums[index].referencedName;
    const newName = name.trim();
    const isValid =
      newName !== "" &&
      !existingTypes.includes(newName) &&
      !localEnums.some((e, i) => i !== index && (e.name.trim() === newName || e.referencedName === newName));

    setLocalEnums((prev) =>
      prev.map((e, i) =>
        i === index
          ? { ...e, name, referencedName: isValid ? newName : e.referencedName }
          : e,
      ),
    );

    if (!isValid || !previousName || previousName === newName) return;

    setLocalNodes((prev) =>
      prev.map((node) => ({
        ...node,
        properties: node.properties.map((prop) =>
          prop.type === previousName ? { ...prop, type: newName } : prop,
        ),
      })),
    );
  };

  const removeEnum = (index: number) => {
    const { referencedName } = localEnums[index];

    // an enum that never had a valid name cannot be used by a property
    if (referencedName) {
      setRemovedEnumNames((prev) => [...prev, referencedName]);
    }

    setLocalEnums((prev) => prev.filter((_, i) => i !== index));
  };



  const handleIconUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    index: number,
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => updateNode(index, "icon", reader.result);

    reader.readAsDataURL(file);
  };

  const handleDropProfile = (targetIndex: number) => {
    if (draggedProfileIndex === null || draggedProfileIndex === targetIndex) {
      setDraggedProfileIndex(null);
      return;
    }

    const nextProfiles = [...shownProfiles];
    const [movedProfile] = nextProfiles.splice(draggedProfileIndex, 1);
    nextProfiles.splice(targetIndex, 0, movedProfile);
    setDraftProfiles(nextProfiles);

    setDraggedProfileIndex(null);
  };

  const exportProfile = (profile: DomainProfile) => {
    const nodes = toEditableNodesFromDomainProfile(profile);

    const dataStr = JSON.stringify(
      {
        name: profile.name,
        nodes,
        domainEnums: profile.domainEnums ?? {},
        templates: toProfileTemplates(
          profile.domainBlocks?.[templates]?.content,
        ),
        resultsForm: profile.resultsForm,
      },
      null,
      2,
    );

    const blob = new Blob([dataStr], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    a.href = url;
    a.download = `${profile.name || "domain_profile"}.json`;

    a.click();

    URL.revokeObjectURL(url);
  };

  return (
    <Modal
      title="Domain Profile"
      tourId="domainProfiles"
      open={open}
      onClose={onClose}
      className="w-[92vw] max-w-[92vw]"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="text-xs text-gray-500">
            {activeTab === "saved"
              ? `${shownProfiles.length} saved profile${
                  shownProfiles.length === 1 ? "" : "s"
                }${hasUnsavedProfileChanges ? " (unsaved changes)" : ""}`
              : profileName
                ? `Editing: ${profileName}`
                : "New domain profile"}
          </div>

          <div className="space-x-2">
            {activeTab === "saved" ? (
              <button
                className={`btn ${
                  hasUnsavedProfileChanges
                    ? "btn-primary"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
                onClick={() => {
                  if (!draftProfiles) return;
                  onSaveProfiles(draftProfiles);
                  onClose();
                }}
                disabled={!hasUnsavedProfileChanges}
                data-tour="dp-save-changes"
              >
                Save Changes
              </button>
            ) : (
            <button
              className={`btn ${
                duplicateWarning || hasBlockingErrors
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                  : "btn-primary"
              }`}
              onClick={saveProfile}
              data-tour="dp-save-profile"
              disabled={
                !!duplicateWarning ||
                hasBlockingErrors ||
                activeTab !== "create"
              }
            >
              Save Profile
            </button>
            )}

            <button className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col min-h-0">
        {/* Tabs */}
        <div className="sticky top-0 z-30 bg-white border-b border-gray-200">
          <div 
            data-tour="dp-tabs"
            className="flex items-center gap-1 px-1">
            <button
              type="button"
              data-tour="dp-tab-saved"
              onClick={() => setActiveTab("saved")}
              className={`relative px-5 py-3 text-sm font-medium transition-colors ${
                activeTab === "saved"
                  ? "text-blue-600"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              Saved Profiles
              {shownProfiles.length > 0 && (
                <span
                  className={`ml-2 inline-flex min-w-5 h-5 items-center justify-center rounded-full px-1.5 text-[10px] ${
                    activeTab === "saved"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {shownProfiles.length}
                </span>
              )}
              {activeTab === "saved" && (
                <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-blue-600 rounded-full" />
              )}
            </button>

            <button
              type="button"
              data-tour="dp-tab-create"
              onClick={() => setActiveTab("create")}
              className={`relative px-5 py-3 text-sm font-medium transition-colors ${
                activeTab === "create"
                  ? "text-blue-600"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              {editingProfileIndex !== null ? "Edit Profile" : "Create Profile"}

              {activeTab === "create" && (
                <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-blue-600 rounded-full" />
              )}
            </button>
          </div>
        </div>

        {/* Single scroll area */}
        <div className="max-h-[70vh] overflow-y-auto overflow-x-hidden pr-2">
          {/* ===================================================== */}
          {/* SAVED PROFILES */}
          {/* ===================================================== */}
          {activeTab === "saved" && (
            <section 
              data-tour="dp-saved-list"
              className="rounded-lg border border-gray-200 bg-gray-50 p-4">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">
                    Saved Profiles
                  </h3>

                  <p className="text-xs text-gray-500 mt-1">
                    Edit, duplicate, export, delete or reorder your stored
                    domain profiles.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Search profiles..."
                    aria-label="Search profiles"
                    className="border rounded-md px-3 py-2 text-sm bg-white min-w-[220px] focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={profileSearch}
                    onChange={(e) => setProfileSearch(e.target.value)}
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setProfileName("");
                      setLocalNodes([]);
                      setLocalEnums([]);
                      setRemovedEnumNames([]);
                      setDuplicateWarning(null);
                      setActiveTab("create");
                    }}
                    className="flex items-center gap-2 bg-blue-600 text-white px-3 py-2 rounded-md hover:bg-blue-700 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={hasUnsavedProfileChanges}
                    title={unsavedChangesHint}
                  >
                    <Plus size={16} />
                    Create Profile
                  </button>
                </div>
              </div>

              {shownProfiles.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 bg-white px-4 py-10 text-center">
                  <div className="text-sm font-medium text-gray-700">
                    No saved profiles
                  </div>

                  <p className="mt-1 text-xs text-gray-500">
                    Create your first domain profile to see it here.
                  </p>
                </div>
              ) : foundProfiles.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-500">
                  No profiles match your search.
                </div>
              ) : (
                <div className="space-y-2">
                  {foundProfiles.map(({ profile, index }) => (
                    <div
                      key={`${profile.name}-${index}`}
                      draggable={!profileQuery}
                      onDragStart={() => setDraggedProfileIndex(index)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={() => handleDropProfile(index)}
                      onDragEnd={() => setDraggedProfileIndex(null)}
                      className={`flex items-center gap-3 rounded-lg border bg-white px-4 py-3 shadow-sm transition ${
                        editingProfileIndex === index
                          ? "border-blue-500 ring-2 ring-blue-200"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <span
                        className={
                          profileQuery
                            ? "cursor-not-allowed text-gray-200"
                            : "cursor-grab text-gray-400 hover:text-gray-600"
                        }
                        title={
                          profileQuery
                            ? "Clear the search to reorder"
                            : "Drag to reorder"
                        }
                      >
                        <GripVertical size={18} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-gray-900">
                          {profile.name}
                        </div>

                        <div className="text-xs text-gray-500 mt-0.5">
                          {Object.keys(profile.domainBlocks ?? {}).length}{" "}
                          categories
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="rounded border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={hasUnsavedProfileChanges}
                          title={unsavedChangesHint}
                          onClick={() => {
                            onEditProfile(index);
                            setActiveTab("create");
                          }}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="rounded border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                          disabled={hasUnsavedProfileChanges}
                          title={unsavedChangesHint}
                          onClick={() => {
                            onDuplicateProfile(index);
                            setActiveTab("create");
                          }}
                        >
                          Duplicate
                        </button>

                        <button
                          type="button"
                          className="rounded border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                          onClick={() => exportProfile(profile)}
                        >
                          Export
                        </button>

                        <button
                          type="button"
                          className="rounded border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                          onClick={() =>
                            setDraftProfiles(
                              shownProfiles.filter(
                                (_, profileIndex) => profileIndex !== index,
                              ),
                            )
                          }
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ===================================================== */}
          {/* CREATE / EDIT PROFILE */}
          {/* ===================================================== */}
          {activeTab === "create" && (
            <div className="space-y-5">
              {/* Profile Header */}
              <section className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div 
                    data-tour="dp-name" 
                    className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-700 whitespace-nowrap">
                      Domain Profile Name
                    </span>

                    <div>
                      <input
                        className={`border rounded-md px-3 py-2 text-sm bg-white min-w-[240px] focus:outline-none focus:ring-2 focus:ring-blue-500 ${errorInputClass(
                          validation.profileName,
                        )}`}
                        value={profileName}
                        placeholder="Insert name..."
                        onChange={(e) => {
                          setProfileName(e.target.value);

                          if (duplicateWarning) {
                            setDuplicateWarning(null);
                          }
                        }}
                      />

                      <ErrorText error={validation.profileName} />
                    </div>
                  </div>

                  {/* Profile actions: shared repository | file import and export side by side */}
                  <div 
                    data-tour="dp-actions"
                    className="ml-auto flex flex-wrap items-center gap-2">
                    <DomainProfileRepositoryPicker
                      onLoad={(profile) => {
                        setProfileName(
                          profile.version
                            ? `${profile.name} v${profile.version}`
                            : profile.name,
                        );

                        setLocalNodes(toEditableNodes(profile));
                        setLocalEnums(toEditableEnums(profile.domainEnums));
                        setLocalTemplates(
                          toProfileTemplates((profile as any).templates),
                        );
                        setResultsForm(profile.resultsForm);
                        setRemovedEnumNames([]);

                        setDuplicateWarning(null);
                      }}
                    />

                    <span className="mx-1 h-6 w-px bg-gray-300" aria-hidden />

                    <label className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-shadow shadow-sm font-medium text-sm cursor-pointer">
                      <FileUp size={18} />
                      Import Profile
                      <input
                        type="file"
                        accept="application/json"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];

                          if (!file) return;

                          const reader = new FileReader();

                          reader.onload = () => {
                            try {
                              const json = JSON.parse(reader.result as string);

                              if (!json.name || !Array.isArray(json.nodes)) {
                                alert("Invalid domain profile JSON.");
                                return;
                              }

                              const sanitizedNodes: EditableNodeProfile[] =
                                json.nodes.map((n: any) => toEditableNode(n));

                              setProfileName(json.name);

                              setLocalNodes(sanitizedNodes);

                              setLocalEnums(
                                toEditableEnums(json.domainEnums),
                              );

                              setLocalTemplates(
                                toProfileTemplates(json.templates),
                              );

                              setResultsForm(
                                typeof json.resultsForm === "string"
                                  ? json.resultsForm
                                  : undefined,
                              );

                              setRemovedEnumNames([]);

                              setDuplicateWarning(null);
                            } catch (err) {
                              console.error(err);

                              alert("Failed to parse JSON file.");
                            }
                          };

                          reader.readAsText(file);

                          e.target.value = "";
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        const dataStr = JSON.stringify(
                          {
                            name: profileName,
                            nodes: localNodes,
                            domainEnums: toDomainEnums(localEnums),
                            templates: localTemplates,
                            resultsForm,
                          },
                          null,
                          2,
                        );

                        const blob = new Blob([dataStr], {
                          type: "application/json",
                        });

                        const url = URL.createObjectURL(blob);

                        const a = document.createElement("a");

                        a.href = url;
                        a.download = `${profileName || "domain_profile"}.json`;

                        a.click();

                        URL.revokeObjectURL(url);
                      }}
                      className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-shadow shadow-sm font-medium text-sm"
                    >
                      <FileDown size={18} />
                      Export Profile
                    </button>
                  </div>
                </div>
              </section>

              {/* Problems that block saving */}
              <IssueList issues={validation.errors} />

              {/* Hints that do not block saving */}
              <IssueList issues={validation.warnings} warning />

              {/* Duplicate warning */}
              {duplicateWarning && (
                <div className="rounded-lg border border-yellow-300 bg-yellow-50 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-1">
                      <h3 className="text-sm font-semibold text-yellow-900">
                        Profile name already exists
                      </h3>

                      <p className="mt-1 text-sm text-yellow-800">
                        A profile named{" "}
                        <strong>&quot;{duplicateWarning.originalName}&quot;</strong>{" "}
                        already exists.
                      </p>

                      <p className="mt-1 text-sm text-yellow-800">
                        Would you like to save this profile as{" "}
                        <strong>&quot;{duplicateWarning.versionedName}&quot;</strong>?
                      </p>

                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                          disabled={hasBlockingErrors}
                          onClick={() => {
                            saveProfileWithName(duplicateWarning.versionedName);

                            setDuplicateWarning(null);
                          }}
                        >
                          Save as {duplicateWarning.versionedName}
                        </button>

                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setDuplicateWarning(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Domain Blocks */}
              <section 
                data-tour="dp-blocks"
                className="rounded-lg border border-gray-200 bg-white">
                <div className="flex items-center justify-between gap-3 border-b bg-gray-50 px-4 py-3">
                  <div>
                    <div className="text-sm font-semibold text-gray-800">
                      Domain Blocks
                    </div>

                    <div 
                      className="text-xs text-gray-500 mt-0.5">
                      Configure the nodes, inputs, outputs, properties,
                      constraints and mappings.
                    </div>
                  </div>

                  <button
                    type="button"
                    data-tour="dp-add-block"
                    onClick={addNode}
                    className="flex shrink-0 items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-shadow shadow-sm font-medium text-sm"
                  >
                    <Boxes size={18} />
                    Add Domain Block
                  </button>
                </div>

                <div 
                  data-tour="dp-first-block"
                  className="overflow-x-auto">
                  <table className="table-auto w-full border-collapse">
                    <thead className="sticky top-0 bg-gray-100 z-10">
                      <tr>
                        <th className="p-2 border min-w-[200px]">Name</th>

                        <th className="p-2 border min-w-[110px]">Icon</th>

                        <th className="p-2 border min-w-[180px]">Category</th>

                        <th className="p-2 border min-w-[260px]">Inputs</th>

                        <th className="p-2 border min-w-[260px]">Outputs</th>

                        <th className="p-2 border min-w-[260px]">Properties</th>

                        <th className="p-2 border min-w-[300px]">
                          Constraints
                        </th>

                        <th className="p-2 border min-w-[220px]">Mapping</th>

                        <th
                          className="p-2 border min-w-[200px]"
                          title="Python code of an operator, executed as a service when the model is transformed into a workflow"
                        >
                          Implementation
                        </th>

                        <th className="p-2 border w-10" aria-label="Delete" />
                      </tr>
                    </thead>

                    <tbody>
                      {localNodes.length === 0 ? (
                        <tr>
                          <td
                            colSpan={10}
                            className="p-12 text-center text-gray-400 italic"
                          >
                            No blocks added yet. Click &quot;Add Domain Block&quot; to
                            begin.
                          </td>
                        </tr>
                      ) : (
                        localNodes.map((node, idx) => (
                          <tr
                            key={`${node.originalLabel}-${idx}`}
                            className="align-top"
                          >
                            {/* Name */}
                            <td className="p-2 border">
                              <input
                                className={`w-full border rounded px-2 py-1 text-sm ${errorInputClass(
                                  validation.blocks[idx].name,
                                )}`}
                                value={node.label}
                                onChange={(e) =>
                                  updateNode(idx, "label", e.target.value)
                                }
                              />

                              <ErrorText error={validation.blocks[idx].name} />
                            </td>

                            {/* Icon */}
                            {/* the upper left icon of the block header */}
                            <td className="p-2 border text-center">
                              <div className="relative group w-16 h-16 mx-auto">
                                <label
                                  className="block w-full h-full cursor-pointer"
                                  title="Upload the icon shown in the upper left of the block"
                                >
                                  <img
                                    src={domainBlockHeaderIcon(node)}
                                    className="w-full h-full object-contain"
                                    alt="icon"
                                  />

                                  <span className="absolute inset-0 rounded bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                    <ImageIcon className="w-5 h-5 text-white" />
                                  </span>

                                  <input
                                    type="file"
                                    className="hidden"
                                    accept="image/*"
                                    onChange={(e) => {
                                      handleIconUpload(e, idx);
                                      // the same file can be chosen again
                                      e.target.value = "";
                                    }}
                                  />
                                </label>

                                {uploadedHeaderIcon(node.icon) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateNode(
                                        idx,
                                        "icon",
                                        defaultIcon(node.category),
                                      )
                                    }
                                    className="absolute -top-2 -right-2 bg-red-100 text-red-600 rounded-full p-1 hover:bg-red-200"
                                    title="Remove the icon (use the default)"
                                  >
                                    <X size={12} />
                                  </button>
                                )}
                              </div>
                            </td>

                            {/* Category */}
                            <td className="p-2 border">
                              <select
                                value={node.category}
                                onChange={(e) =>
                                  updateNode(idx, "category", e.target.value)
                                }
                                className={`border rounded px-2 py-1 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                  errorInputClass(validation.blocks[idx].category) ||
                                  "bg-white"
                                }`}
                              >
                                <option value="" disabled>
                                  Choose a category...
                                </option>

                                <option value={DATA_TYPES_CATEGORY}>
                                  Data Types
                                </option>

                                <option value={QUANTUM_OPERATORS_CATEGORY}>
                                  Quantum Operator
                                </option>

                                <option value={CLASSICAL_OPERATORS_CATEGORY}>
                                  Classical Operator
                                </option>
                              </select>

                              <ErrorText error={validation.blocks[idx].category} />
                            </td>

                            {/* Inputs */}
                            <td className="p-2 border text-center">
                              {isOperatorCategory(node.category) ? (
                                <PortEditor
                                  ports={node.inputs}
                                  category={node.category}
                                  addLabel="Add Input"
                                  duplicateNames={
                                    validation.blocks[idx].duplicatePortNames
                                  }
                                  issues={validation.blocks[idx].inputPorts}
                                  definedTypes={definedTypes}
                                  onChange={(newInputs) =>
                                    updateNode(idx, "inputs", newInputs)
                                  }
                                />
                              ) : (
                                <span className="text-xs text-gray-400 italic">
                                  Only for operators
                                </span>
                              )}
                            </td>

                            {/* Outputs */}
                            <td className="p-2 border text-center">
                              <PortEditor
                                ports={node.outputs}
                                category={node.category}
                                addLabel="Add Output"
                                duplicateNames={
                                  validation.blocks[idx].duplicatePortNames
                                }
                                issues={validation.blocks[idx].outputPorts}
                                listError={validation.blocks[idx].outputs}
                                listWarning={validation.blocks[idx].outputsWarning}
                                definedTypes={definedTypes}
                                onChange={(newOutputs) =>
                                  updateNode(idx, "outputs", newOutputs)
                                }
                              />
                            </td>

                            {/* Properties */}
                            <td className="p-2 border text-center">
                              <PropertyEditor
                                properties={node.properties || []}
                                issues={validation.blocks[idx].properties}
                                definedEnumTypes={definedEnumTypes}
                                deletedEnumTypes={deletedEnumTypes}
                                onChange={(newProperties) =>
                                  updateNode(idx, "properties", newProperties)
                                }
                              />
                            </td>

                            {/* Constraints */}
                            <td className="p-2 border text-center">
                              {/* an enum already restricts the values, so exclude it from constraints */}
                              <ConstraintEditor
                                constraints={node.constraints || []}
                                propertyOptions={constraintTargets(
                                  node.properties || [],
                                  definedEnumTypes,
                                )}
                                issues={validation.blocks[idx].constraints}
                                warnings={
                                  validation.blocks[idx].constraintWarnings
                                }
                                onChange={(newConstraints) =>
                                  updateNode(idx, "constraints", newConstraints)
                                }
                              />
                            </td>

                            {/* Mapping */}
                            <td className="p-2 border text-center">
                              <MappingEditor
                                mappings={node.mapping}
                                onChange={(newMappings) =>
                                  updateNode(idx, "mapping", newMappings)
                                }
                              />
                            </td>

                            {/* Implementation */}
                            <td className="p-2 border">
                              <BlockImplementationEditor
                                node={node}
                                isOperator={isOperatorCategory(node.category)}
                                isDataType={
                                  node.category === DATA_TYPES_CATEGORY
                                }
                                onChange={(fields) =>
                                  Object.entries(fields).forEach(
                                    ([field, value]) =>
                                      updateNode(
                                        idx,
                                        field as keyof EditableNodeProfile,
                                        value,
                                      ),
                                  )
                                }
                              />
                            </td>

                            {/* Delete */}
                            <td className="p-2 border text-center">
                              <button
                                type="button"
                                onClick={() => removeNode(idx)}
                                className="bg-red-100 text-red-600 rounded-full p-1.5 hover:bg-red-200"
                                title={`Delete ${node.label || "this block"}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Enums */}
              <section 
                data-tour="dp-enums"
                className="rounded-lg border border-gray-200 bg-white">
                <div className="flex items-center justify-between gap-3 border-b bg-gray-50 px-4 py-3">
                  <div>
                    <div className="text-sm font-semibold text-gray-800">
                      Domain Enums
                    </div>

                    <div 
                      className="text-xs text-gray-500 mt-0.5">
                      Add enums usable as type
                    </div>
                  </div>

                  <button
                    type="button"
                    data-tour="dp-add-enum"
                    onClick={addEnum}
                    className="flex shrink-0 items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-shadow shadow-sm font-medium text-sm"
                  >
                    <ListPlus size={18} />
                    Add Domain Enum
                  </button>
                </div>

                <div 
                  data-tour="dp-first-enum"
                  className="overflow-x-auto">
                  <table className="table-auto w-full border-collapse">
                    <thead className="sticky top-0 bg-gray-100 z-10">
                      <tr>
                        <th className="p-2 border min-w-[110px]">Name</th>

                        <th className="p-2 border min-w-[110px]">Values</th>

                        <th className="p-2 border w-10" aria-label="Delete" />
                      </tr>
                    </thead>

                    <tbody>
                      {localEnums.length === 0 ? (
                        <tr>
                          <td
                            colSpan={3}
                            className="p-12 text-center text-gray-400 italic"
                          >
                            No enums added yet. Click &quot;Add Domain Enum&quot; to
                            begin.
                          </td>
                        </tr>
                      ) : (
                        localEnums.map((domainEnum, idx) => (
                          <tr
                            key={`${domainEnum.id}`}
                            className="align-top"
                          >
                            {/* Name */}
                            <td className="p-2 border">
                              <input
                                className={`w-full border rounded px-2 py-1 text-sm ${
                                  validation.enums[idx].name
                                    ? "border-red-500 bg-red-50"
                                    : ""
                                }`}
                                value={domainEnum.name}
                                onChange={(e) =>
                                  renameEnum(idx, e.target.value)
                                }
                              />

                              {validation.enums[idx].name && (
                                <span className="block text-[10px] text-red-600 mt-0.5">
                                  {validation.enums[idx].name}
                                </span>
                              )}
                            </td>


                            {/* Values */}
                            <td className="p-2 border">
                              <ValuesEditor
                                values={domainEnum.values}
                                duplicateValues={validation.enums[idx].duplicateValues}
                                onChange={(values) =>
                                  updateEnum(idx, "values", values)
                                }
                              />
                            </td>


                            {/* Delete */}
                            <td className="p-2 border text-center">
                              <button
                                type="button"
                                onClick={() => removeEnum(idx)}
                                className="bg-red-100 text-red-600 rounded-full p-1.5 hover:bg-red-200"
                                title={`Delete ${domainEnum.name || "this enum"}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <ResultsFormEditor
                value={resultsForm}
                onChange={setResultsForm}
              />

              <ProfileTemplatesEditor
                value={localTemplates}
                blocks={localNodes}
                getCurrentModel={getCurrentModel}
                onChange={setLocalTemplates}
              />
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
