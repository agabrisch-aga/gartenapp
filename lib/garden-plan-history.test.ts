import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "./client-api";
import {
  createElementHistoryCommand,
  gardenPlanHistoryReducer,
  initialGardenPlanHistory,
  type GardenPlanHistoryCommand,
} from "./garden-plan-history";
import type { GardenElementRestore } from "./validations";

vi.mock("./client-api", () => ({ apiRequest: vi.fn() }));

const command = (label: string): GardenPlanHistoryCommand => ({
  label,
  undo: async () => undefined,
  redo: async () => undefined,
});

describe("garden plan history", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("verwaltet Undo, Redo und eine neue Abzweigung", () => {
    let state = gardenPlanHistoryReducer(initialGardenPlanHistory, { type: "record", command: command("eins") });
    state = gardenPlanHistoryReducer(state, { type: "record", command: command("zwei") });
    state = gardenPlanHistoryReducer(state, { type: "undo" });
    expect(state.index).toBe(1);
    state = gardenPlanHistoryReducer(state, { type: "redo" });
    expect(state.index).toBe(2);
    state = gardenPlanHistoryReducer(state, { type: "undo" });
    state = gardenPlanHistoryReducer(state, { type: "record", command: command("neu") });
    expect(state.commands.map((item) => item.label)).toEqual(["eins", "neu"]);
    expect(state.index).toBe(2);
  });

  it("begrenzt den Verlauf und kann ihn löschen", () => {
    let state = initialGardenPlanHistory;
    for (let index = 0; index < 55; index += 1) {
      state = gardenPlanHistoryReducer(state, { type: "record", command: command(String(index)) });
    }
    expect(state.commands).toHaveLength(50);
    expect(state.index).toBe(50);
    expect(gardenPlanHistoryReducer(state, { type: "clear" })).toEqual(initialGardenPlanHistory);
  });

  it("verwendet für Element-Undo und Redo den transaktionalen Restore-Endpoint", async () => {
    const snapshot: GardenElementRestore = {
      elementType: "path",
      element: {
        id: "123e4567-e89b-42d3-a456-426614174000",
        name: "Weg",
        surface: "kies",
        layoutX: 0,
        layoutY: 0,
        layoutWidth: 2,
        layoutHeight: 1,
      },
    };
    const historyCommand = createElementHistoryCommand("Weg angelegt", snapshot);
    await historyCommand.undo();
    await historyCommand.redo();
    expect(apiRequest).toHaveBeenNthCalledWith(1, "/api/garden-plan/restore", "DELETE", snapshot);
    expect(apiRequest).toHaveBeenNthCalledWith(2, "/api/garden-plan/restore", "POST", snapshot);
  });
});
