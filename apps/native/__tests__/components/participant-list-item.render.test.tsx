import { render } from "@testing-library/react-native";
import type { ComponentProps } from "react";
import { StyleSheet } from "react-native";
import { ParticipantListItem, ParticipantListItemPlaceholder } from "@/components/mobile/participant-list-item";

jest.mock("@expo/vector-icons/Ionicons", () => "Ionicons");
jest.mock("@/lib/primitives", () => {
  const reactNative = jest.requireActual("react-native");
  return { ActivityIndicator: reactNative.ActivityIndicator, Pressable: reactNative.Pressable, Text: reactNative.Text };
});

const baseProps: ComponentProps<typeof ParticipantListItem> = {
  entityKey: "event-1\u001fjson_sync\u001fticket-28", id: "participant-28", ticketId: "ticket-28", name: "Andre Luis Peito", ticketLabel: "Corrida 10 km", bibNumber: 28, shirtSize: "M", isConfirmed: false, isPendingSync: false, isConflict: false, syncStatus: "idle", lockedByOther: false, alerts: [], onPrimaryAction: jest.fn(), onEdit: jest.fn(), onDismissConflict: jest.fn(),
};

describe("participant list item rendered transitions", () => {
  it("preserves identity while rendering compact status states", () => {
    const screen = render(<ParticipantListItem {...baseProps} />);
    const initialCardStyle = StyleSheet.flatten(screen.getByTestId("participant-list-item-participant-28").props.style);
    const expectIdentity = () => {
      expect(screen.getByText("Andre Luis Peito")).toBeTruthy();
      expect(screen.getByText("Peito #28 · Corrida 10 km")).toBeTruthy();
      expect(screen.getByText("M")).toBeTruthy();
    };
    expectIdentity();
    screen.rerender(<ParticipantListItem {...baseProps} isPendingSync syncStatus="pending" />);
    expectIdentity();
    expect(screen.getByText("A sincronizar")).toBeTruthy();
    screen.rerender(<ParticipantListItem {...baseProps} isPendingSync syncStatus="sending" />);
    expect(screen.getByText("Sincronizando")).toBeTruthy();
    screen.rerender(<ParticipantListItem {...baseProps} isConfirmed syncStatus="acknowledged" />);
    expect(screen.getByText("Check-in feito")).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId("participant-list-item-participant-28").props.style)).toEqual(initialCardStyle);
    screen.rerender(<ParticipantListItem {...baseProps} isConflict syncStatus="conflict" />);
    expect(screen.getByText("Conflito")).toBeTruthy();
    screen.rerender(<ParticipantListItem {...baseProps} syncStatus="failed" />);
    expect(screen.getByText("Falha de sincronização")).toBeTruthy();
  });

  it("does not use clipping or stacking styles on the card", () => {
    const screen = render(<ParticipantListItem {...baseProps} />);
    const cardStyle = StyleSheet.flatten(screen.getByTestId("participant-list-item-participant-28").props.style);
    expect(cardStyle.overflow).not.toBe("hidden");
    expect(cardStyle.opacity ?? 1).toBe(1);
    expect(cardStyle.zIndex).toBeUndefined();
    expect(cardStyle.elevation).toBeUndefined();
    expect(cardStyle.position).toBeUndefined();
  });

  it("renders a non-empty loading placeholder", () => {
    const screen = render(<ParticipantListItemPlaceholder />);
    expect(screen.getByTestId("participant-list-item-placeholder")).toBeTruthy();
    expect(screen.getByText("Carregando participante…")).toBeTruthy();
  });
});
