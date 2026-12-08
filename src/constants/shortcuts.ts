export type ShortcutCategory = {
  id: string;
  category: string;
  shortcuts: Shortcut[];
};

export type Shortcut = {
  id: string;
  keys: string;
  description: string;
};

export const shortcuts: ShortcutCategory[] = [
  {
    id: "selection",
    category: "Selection",
    shortcuts: [
      {
        id: "multi-select",
        keys: "Shift + Click",
        description: "Select multiple nodes",
      },
      {
        id: "multi-select-ctrl",
        keys: "Ctrl + Click",
        description: "Select multiple nodes (Cmd + Click on macOS)",
      },
      {
        id: "select-all",
        keys: "Ctrl + A",
        description: "Select all nodes",
      },
      {
        id: "clear-selection",
        keys: "Esc",
        description: "Clear selection",
      },
    ],
  },
  {
    id: "navigation",
    category: "Navigation",
    shortcuts: [
      {
        id: "find-node",
        keys: "Ctrl + F",
        description:
          "Search the canvas for a node (name, type, qubit or ID) and jump to it",
      },
    ],
  },
  {
    id: "editing",
    category: "Editing",
    shortcuts: [
      {
        id: "copy",
        keys: "Ctrl + C",
        description: "Copy selected nodes",
      },
      {
        id: "paste",
        keys: "Ctrl + V",
        description: "Paste copied nodes",
      },
      {
        id: "cut",
        keys: "Ctrl + X",
        description: "Cut selected nodes",
      },
      {
        id: "duplicate",
        keys: "Ctrl + D",
        description: "Duplicate selected nodes",
      },
      {
        id: "delete",
        keys: "Delete / Backspace",
        description: "Delete selected nodes",
      },
      {
        id: "enter",
        keys: "Enter",
        description:
          "Add the top palette search result, or the focused palette block, to the canvas",
      },
      {
        id: "palette-double-click",
        keys: "Double-click",
        description: "Add a palette block to the middle of the canvas",
      },
      {
        id: "clear-search",
        keys: "Esc",
        description: "Clear the palette search",
      },
    ],
  },
  {
    id: "history",
    category: "History",
    shortcuts: [
      {
        id: "undo",
        keys: "Ctrl + Z",
        description: "Undo last action",
      },
      {
        id: "redo",
        keys: "Ctrl + Y",
        description: "Redo last action",
      },
    ],
  },
  {
    id: "movement",
    category: "Movement",
    shortcuts: [
      {
        id: "move",
        keys: "Arrow Keys",
        description: "Move selected nodes",
      },
      {
        id: "move-large-step",
        keys: "Shift + Arrow Keys",
        description: "Move selected nodes in larger steps",
      },
    ],
  },
];
