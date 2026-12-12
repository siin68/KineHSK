// @vitest-environment jsdom
import React from "react";
import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
it("trả focus về nút khi đóng bằng Escape", async () => {
  const user = userEvent.setup();
  render(
    <Dialog>
      <DialogTrigger>Tra nghĩa</DialogTrigger>
      <DialogContent>
        <DialogTitle>工作</DialogTitle>
        <DialogDescription>làm việc</DialogDescription>
      </DialogContent>
    </Dialog>,
  );
  const button = screen.getByRole("button");
  await user.click(button);
  expect(screen.getByRole("dialog")).toBeDefined();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(button);
});
