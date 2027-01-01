-- Codes promotionnels : la vérification est entièrement faite par le serveur.
local Lib = script.Parent.Parent.Lib
local Ui = require(Lib.Ui)
local Net = require(Lib.Net)
local Theme = Ui.Theme

return {
	id = "Codes",
	title = "Codes promo",
	icon = "ticket",
	color = Theme.mint,
	lightText = false,
	build = function(body)
		local card = Ui.frame(body, { Size = UDim2.fromOffset(640, 400), Position = UDim2.fromScale(0.5, 0.48), AnchorPoint = Vector2.new(0.5, 0.5), BackgroundColor3 = Theme.white, Corner = 28, Stroke = { Theme.line, 2 } })
		Ui.tile(card, "ticket", Theme.mint, { Size = UDim2.fromOffset(104, 104), Position = UDim2.new(0.5, 0, 0, 24), AnchorPoint = Vector2.new(0.5, 0) })
		Ui.title(card, "Entre ton code", 28, { Size = UDim2.new(1, 0, 0, 36), Position = UDim2.fromOffset(0, 138), TextXAlignment = Enum.TextXAlignment.Center })
		local box = Ui.new("TextBox", {
			Parent = card, Name = "CodeBox", Size = UDim2.fromOffset(540, 66), Position = UDim2.new(0.5, 0, 0, 184), AnchorPoint = Vector2.new(0.5, 0),
			BackgroundColor3 = Theme.paper, Text = "", PlaceholderText = "ÉCRIS LE CODE ICI", PlaceholderColor3 = Theme.inkMute, TextColor3 = Theme.ink,
			FontFace = Theme.title, TextSize = 28, ClearTextOnFocus = false, Corner = 18, Stroke = { Theme.mint, 3 },
		})
		local message = Ui.text(card, "Chaque code marche une seule fois par joueur.", 17, { Size = UDim2.new(1, -60, 0, 44), Position = UDim2.fromOffset(30, 256), TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = Theme.inkSoft })
		local function submit()
			local text = string.sub(box.Text, 1, 30)
			if text == "" then
				message.Text = "Écris d'abord un code."
				message.TextColor3 = Theme.red
				return
			end
			local ok, _, answer = Net.quiet("RedeemCode", text)
			message.Text = answer or ""
			message.TextColor3 = if ok then Theme.mintDark else Theme.red
			if ok then
				box.Text = ""
			end
		end
		Ui.button(card, { text = "Valider", icon = "check", style = "mint", size = UDim2.fromOffset(540, 66), position = UDim2.new(0.5, 0, 0, 312), anchor = Vector2.new(0.5, 0), textSize = 26, onClick = submit })
		box.FocusLost:Connect(function(enter)
			if enter then
				submit()
			end
		end)
		return { refresh = function() end }
	end,
}
