-- Keymaps are automatically loaded on the VeryLazy event
-- Default keymaps that are always set: https://github.com/LazyVim/LazyVim/blob/main/lua/lazyvim/config/keymaps.lua
-- Add any additional keymaps here

vim.keymap.set("n", "<leader>tt", function()
  Snacks.terminal("bun test " .. vim.fn.expand("%"), { cwd = vim.fn.getcwd() })
end, { desc = "Bun test current file" })

-- VSCode Ctrl+Click: move cursor to the click, then go to definition (same picker as `gd`)
vim.keymap.set("n", "<C-LeftMouse>", "<LeftMouse><cmd>lua Snacks.picker.lsp_definitions()<cr>", {
  desc = "Go to definition (Ctrl+Click)",
})

vim.keymap.set("x", "<leader>ay", function()
  local s, e = vim.fn.line("v"), vim.fn.line(".")
  if s > e then
    s, e = e, s
  end
  local ref = ("%s:%d-%d"):format(vim.fn.expand("%:."), s, e)
  vim.fn.setreg("+", ref)
  vim.notify(ref)
end, { desc = "Copy file:lines ref for agent" })
