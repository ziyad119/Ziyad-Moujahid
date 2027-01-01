-- Classements mondiaux dans l'interface.
local Lib = script.Parent.Parent.Lib
local Players = game:GetService("Players")
local Ui = require(Lib.Ui)
local State = require(Lib.State)
local Net = require(Lib.Net)
local Boards = require(Lib.Boards)
local Theme = Ui.Theme

return {
	id = "Leaderboards",
	title = "Classements mondiaux",
	icon = "podium",
	color = Theme.gold,
	lightText = false,
	build = function(body)
		local current = "income"
		local scroll = Ui.scroll(body, { Size = UDim2.fromOffset(960, 386), Position = UDim2.fromOffset(0, 58) })
		Ui.list(scroll, 6)
		local empty = Ui.text(body, "Le classement se met à jour toutes les trois minutes.\nJoue un peu et reviens voir !", 20, { Size = UDim2.fromOffset(960, 120), Position = UDim2.fromOffset(0, 180), TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = Theme.inkSoft })
		local mine = Ui.frame(body, { Size = UDim2.fromOffset(960, 60), Position = UDim2.fromOffset(0, 454), BackgroundColor3 = Theme.ink, Corner = 18 })
		local mineText = Ui.title(mine, "", 21, { Size = UDim2.new(1, -40, 1, 0), Position = UDim2.fromOffset(22, 0), TextColor3 = Theme.white })
		local mineValue = Ui.title(mine, "", 23, { Size = UDim2.fromOffset(300, 60), Position = UDim2.new(1, -22, 0, 0), AnchorPoint = Vector2.new(1, 0), TextXAlignment = Enum.TextXAlignment.Right, TextColor3 = Theme.gold })
		local fields = { income = "income", power = "power", fortune = "money", rebirths = "rebirths" }
		local function paintMine()
			local rank
			for i, entry in ipairs(State.boards[current] or {}) do
				if entry.userId == Players.LocalPlayer.UserId then
					rank = i
				end
			end
			mineText.Text = if rank then "Ta place : n° " .. rank else "Tu n'es pas encore dans le TOP 100"
			mineValue.Text = Boards.format(current, State.stats[fields[current]])
		end
		local function paint()
			-- Une liste neuve par classement : les couleurs changent.
			Ui.clear(scroll)
			empty.Visible = Boards.fill(scroll, current, 48, false) == 0
			paintMine()
		end
		local entries = {}
		for _, board in ipairs(Boards.List) do
			table.insert(entries, { id = board.id, name = board.name })
		end
		local select = Ui.tabs(body, entries, { size = UDim2.fromOffset(900, 48), width = 150, style = "gold", onSelect = function(id)
			current = id
			scroll.CanvasPosition = Vector2.zero
			paint()
		end })
		select(current, true)
		return {
			open = function()
				task.spawn(function()
					local ok, boards = Net.quiet("GetLeaderboards")
					if ok then
						State.setBoards(boards)
					end
				end)
			end,
			refresh = function(changed)
				if changed == nil or changed.boards then
					paint()
				elseif changed.stats then
					paintMine()
				end
			end,
		}
	end,
}
