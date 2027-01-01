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
	local left = Ui.frame(page, { Size = UDim2.fromOffset(400, 446), Position = UDim2.fromOffset(4, 4), BackgroundColor3 = Theme.card, Corner = 20, Stroke = { Theme.line, 2 } })
	Ui.icon(left, "gift", { Size = UDim2.fromOffset(104, 104), Position = UDim2.new(0.5, 0, 0, 20), AnchorPoint = Vector2.new(0.5, 0), main = Theme.pink, shade = Theme.pinkDark, accent = Theme.gold })
	Ui.title(left, "Tu as un code ?", 30, { Size = UDim2.new(1, 0, 0, 40), Position = UDim2.fromOffset(0, 138), TextXAlignment = Enum.TextXAlignment.Center })
	local box = Ui.new("TextBox", {
		Parent = left, Name = "CodeBox", Size = UDim2.fromOffset(352, 64), Position = UDim2.new(0.5, 0, 0, 198), AnchorPoint = Vector2.new(0.5, 0),
		BackgroundColor3 = Theme.white, Text = "", PlaceholderText = "Écris-le ici", PlaceholderColor3 = Theme.grayDark, TextColor3 = Theme.ink,
		FontFace = Theme.title, TextSize = 27, ClearTextOnFocus = false, Corner = 14, Stroke = { Theme.line, 3 },
	})
	local message = Ui.text(left, "Chaque code marche une seule fois.", 18, { Size = UDim2.new(1, -30, 0, 60), Position = UDim2.fromOffset(15, 272), TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center })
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
	Ui.button(left, { text = "Valider", style = "mint", size = UDim2.fromOffset(352, 68), position = UDim2.new(0.5, 0, 0, 352), anchor = Vector2.new(0.5, 0), textSize = 30, onClick = submit })
	box.FocusLost:Connect(function(enter)
		if enter then
			submit()
		end
	end)

	local sheet = Ui.frame(page, { Size = UDim2.fromOffset(530, 446), Position = UDim2.fromOffset(422, 4), BackgroundColor3 = Theme.card, Corner = 20, Stroke = { Theme.line, 2 } })
	Ui.title(sheet, "Ce que les codes donnent", 23, { Size = UDim2.fromOffset(480, 30), Position = UDim2.fromOffset(20, 12) })
	local list = Ui.frame(sheet, { Name = "Rarities", Size = UDim2.fromOffset(490, 388), Position = UDim2.fromOffset(20, 48) })
	Ui.list(list, 0)
	local texts = {}
	for i = #PromoCodes.List, 1, -1 do -- la plus rare en haut
		local entry = PromoCodes.List[i]
		local rarity = Rarities.ById[entry.id]
		local row = Ui.frame(list, { Size = UDim2.new(1, 0, 0, 48), LayoutOrder = -i })
		Ui.frame(row, { Size = UDim2.new(1, 0, 0, 2), BackgroundColor3 = Theme.paper })
		Ui.frame(row, { Size = UDim2.fromOffset(20, 20), Position = UDim2.fromOffset(2, 14), BackgroundColor3 = rarity.color, Corner = 8, Stroke = { Theme.ink, 2 } })
		Ui.text(row, rarity.name, 20, { Size = UDim2.fromOffset(130, 48), Position = UDim2.fromOffset(34, 0) })
		texts[i] = Ui.text(row, "", 15, { Size = UDim2.fromOffset(326, 48), Position = UDim2.fromOffset(164, 0), TextColor3 = Theme.inkSoft, TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Right })
	end
	return {
		refresh = function()
			for i, entry in ipairs(PromoCodes.List) do
				texts[i].Text = RewardText.list(entry.reward, State.stats.income)
			end
		end,
	}
end
