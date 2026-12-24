import { apiRequest } from "./client-api";
import type { GardenLayoutAssignment, GardenElementType } from "./garden-plan-editor";
import type { GardenElementRestore } from "./validations";

export type GardenFormSaveResult = {
  action: "create" | "update" | "delete";
  snapshot?: GardenElementRestore;
};

export type GardenPlanHistoryCommand = {
  label: string;
  elementType?: GardenElementType;
  elementId?: string;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
};

export type GardenPlanHistoryState = {
  commands: GardenPlanHistoryCommand[];
  index: number;
};

export const initialGardenPlanHistory: GardenPlanHistoryState = { commands: [], index: 0 };

export type GardenPlanHistoryAction =
  | { type: "record"; command: GardenPlanHistoryCommand }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "clear" };

export function gardenPlanHistoryReducer(
  state: GardenPlanHistoryState,
  action: GardenPlanHistoryAction,
): GardenPlanHistoryState {
  if (action.type === "clear") {
    return initialGardenPlanHistory;
  }
  if (action.type === "undo") {
    return { ...state, index: Math.max(0, state.index - 1) };
  }
  if (action.type === "redo") {
    return { ...state, index: Math.min(state.commands.length, state.index + 1) };
  }
  const commands = [...state.commands.slice(0, state.index), action.command].slice(-50);
  return { commands, index: commands.length };
}

export function createLayoutHistoryCommand(
  label: string,
  before: readonly GardenLayoutAssignment[],
  after: readonly GardenLayoutAssignment[],
): GardenPlanHistoryCommand {
  const apply = async (layouts: readonly GardenLayoutAssignment[]) => {
    await apiRequest("/api/garden-plan/layout", "PUT", { layouts });
  };
  return {
    label,
    undo: () => apply(before),
    redo: () => apply(after),
  };
}

export function createElementHistoryCommand(
  label: string,
  snapshot: GardenElementRestore,
): GardenPlanHistoryCommand {
  return {
    label,
    elementType: snapshot.elementType,
    elementId: snapshot.element.id,
    undo: async () => {
      await apiRequest("/api/garden-plan/restore", "DELETE", snapshot);
    },
    redo: async () => {
      await apiRequest("/api/garden-plan/restore", "POST", snapshot);
    },
  };
}
