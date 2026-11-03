import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AccessDeniedScreen } from "@/features/external/access-denied-screen";
import { CommentComposer } from "@/features/job-sheet/comment-composer";

describe("CommentComposer", () => {
  it("elküldi az üzenetet, majd kiüríti a mezőt", async () => {
    const onSend = vi.fn().mockResolvedValue(undefined);
    render(<CommentComposer onSend={onSend} onAttach={vi.fn()} />);

    const field = screen.getByLabelText("Komment");
    await userEvent.type(field, "Szia");
    await userEvent.click(screen.getByRole("button", { name: "Küldés" }));

    expect(onSend).toHaveBeenCalledWith("Szia");
    expect(field).toHaveValue("");
  });

  it("üres üzenetnél a küldés le van tiltva, és látszik a közös láthatóság", () => {
    render(<CommentComposer onSend={vi.fn()} onAttach={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Küldés" })).toBeDisabled();
    expect(screen.getByText(/minden résztvevője látja/)).toBeInTheDocument();
  });

  it("sikertelen küldésnél megtartja a beírt szöveget", async () => {
    const onSend = vi.fn().mockRejectedValue(new Error("Hiba"));
    render(<CommentComposer onSend={onSend} onAttach={vi.fn()} />);
    const field = screen.getByLabelText("Komment");
    await userEvent.type(field, "Fontos");
    await userEvent.click(screen.getByRole("button", { name: "Küldés" }));
    expect(field).toHaveValue("Fontos");
  });
});

describe("AccessDeniedScreen", () => {
  it.each([
    ["closed", "Ez a munkalap lezárult"],
    ["expired", "Ez a link lejárt"],
    ["revoked", "Ez a link már nem érvényes"],
    ["unavailable", "A munkalap nem érhető el"],
  ] as const)("%s hibaoldal", (reason, title) => {
    render(<AccessDeniedScreen reason={reason} />);
    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
  });
});
