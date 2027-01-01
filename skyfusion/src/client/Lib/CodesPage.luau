-- Page des codes promo, utilisée par la boutique et par le panneau Codes. Le serveur vérifie tout.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local PromoCodes = require(Shared.Config.PromoCodes)
local Rarities = require(Shared.Config.Rarities)
local RewardText = require(Shared.Util.RewardText)
local Ui = require(script.Parent.Ui)
local State = require(script.Parent.State)
local Net = require(script.Parent.Net)
local Theme = Ui.Theme

return function(page)
	local left = Ui.frame(page, { Size = UDim2.fromOffset(430, 440), Position = UDim2.fromOffset(4, 6), BackgroundColor3 = Theme.gold, Corner = 24, Stroke = { Theme.line, 3 } })
	Ui.icon(left, "ticket", { Size = UDim2.fromOffset(150, 150), Position = UDim2.new(0.5, 0, 0, -4), AnchorPoint = Vector2.new(0.5, 0), Rotation = -10, accent = Theme.pink })
	Ui.title(left, "T'as un code ?", 36, { Size = UDim2.new(1, 0, 0, 44), Position = UDim2.fromOffset(0, 142), TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Center })
	local box = Ui.new("TextBox", {
		Parent = left, Name = "CodeBox", Size = UDim2.fromOffset(390, 66), Position = UDim2.new(0.5, 0, 0, 198), AnchorPoint = Vector2.new(0.5, 0),
		BackgroundColor3 = Theme.white, Text = "", PlaceholderText = "ÉCRIS-LE ICI", PlaceholderColor3 = Theme.grayDark, TextColor3 = Theme.ink,
		FontFace = Theme.title, TextSize = 27, ClearTextOnFocus = false, Corner = 18, Stroke = { Theme.ink, 4 },
	})
	local message = Ui.text(left, "1 code = 1 fois", 18, { Size = UDim2.new(1, -30, 0, 60), Position = UDim2.fromOffset(15, 272), TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center })
	local function submit()
		local text = string.sub(box.Text, 1, 30)
		if text == "" then
			message.Text = "Écris d'abord un code."
			message.TextColor3 = Theme.red
			return
		end
		local ok, result, answer = Net.quiet("RedeemCode", text)
		message.Text = answer or ""
		message.TextColor3 = if ok then Theme.mintDark else Theme.red
		if ok then
			box.Text = ""
			if result and result.rarity then
				message.Text = "Code " .. Rarities.ById[result.rarity].name .. " ! " .. answer
			end
		end
	end
	Ui.button(left, { text = "Valider", style = "mint", size = UDim2.fromOffset(390, 76), position = UDim2.new(0.5, 0, 0, 344), anchor = Vector2.new(0.5, 0), textSize = 36, onClick = submit })
	box.FocusLost:Connect(function(enter)
		if enter then
			submit()
		end
	end)

	local list = Ui.frame(page, { Name = "Rarities", Size = UDim2.fromOffset(500, 446), Position = UDim2.fromOffset(454, 6) })
	Ui.list(list, 9)
	local texts = {}
	for i = #PromoCodes.List, 1, -1 do -- la plus rare en haut
		local entry = PromoCodes.List[i]
		local rarity = Rarities.ById[entry.id]
		local row = Ui.frame(list, { Size = UDim2.new(1, 0, 0, 47), LayoutOrder = -i, BackgroundColor3 = rarity.color, Corner = 14, Stroke = { Theme.line, 3 } })
		Ui.title(row, rarity.name, 24, { Size = UDim2.fromOffset(150, 47), Position = UDim2.fromOffset(12, 2), TextColor3 = Theme.white })
		texts[i] = Ui.title(row, "", 15, { Size = UDim2.fromOffset(328, 47), Position = UDim2.fromOffset(164, 1), TextColor3 = Theme.white, TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Right })
	end
	return {
		refresh = function()
			for i, entry in ipairs(PromoCodes.List) do
				texts[i].Text = RewardText.list(entry.reward, State.stats.income)
			end
		end,
	}
end
