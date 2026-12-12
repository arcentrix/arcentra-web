import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RegisterForm } from "./register-form";
import { Apis } from "@/api";
import { toast } from "@/lib/toast";

vi.mock("@/api", () => ({
  Apis: { auth: { register: vi.fn() } },
}));
vi.mock("@/lib/toast", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));
afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(Apis.auth.register).mockResolvedValue(
    undefined as unknown as Awaited<ReturnType<typeof Apis.auth.register>>,
  );
});

function fill(password: string, confirm: string) {
  render(
    <MemoryRouter>
      <RegisterForm />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText(/Full Name/), {
    target: { value: "CI User" },
  });
  fireEvent.change(screen.getByLabelText(/^Email/), {
    target: { value: "ci-user@example.test" },
  });
  fireEvent.change(screen.getByLabelText(/^Password/), {
    target: { value: password },
  });
  fireEvent.change(screen.getByLabelText(/Confirm Password/), {
    target: { value: confirm },
  });
  fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
}

describe("register form", () => {
  it("rejects mismatched passwords without calling the API", async () => {
    fill("test-only-password", "different-password");
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Passwords do not match"),
    );
    expect(Apis.auth.register).not.toHaveBeenCalled();
  });

  it("registers with the username taken from the email", async () => {
    fill("test-only-password", "test-only-password");
    await waitFor(() =>
      expect(Apis.auth.register).toHaveBeenCalledWith({
        username: "ci-user",
        email: "ci-user@example.test",
        password: "test-only-password",
      }),
    );
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/login",
    );
  });
});
