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
