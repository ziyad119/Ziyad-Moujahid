-- Réglages du joueur, sauvegardés par le serveur.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local GameConfig = require(ReplicatedStorage:WaitForChild("SkyFusion").Config.GameConfig)
local SoundConfig = require(ReplicatedStorage.SkyFusion.Config.Sounds)
local Lib = script.Parent.Parent.Lib
local Ui = require(Lib.Ui)
local State = require(Lib.State)
local Net = require(Lib.Net)
local Theme = Ui.Theme

local options = {
	{ id = "sounds", icon = "star", name = "Sons", text = "Clics, récompenses et animations." },
	{ id = "effects", icon = "bolt", name = "Grandes animations", text = "Ouvertures, fusions et constructions animées." },
	{ id = "lowGraphics", icon = "gear", name = "Graphismes légers", text = "Moins d'effets, conseillé sur téléphone." },
	{ id = "hideOthers", icon = "paw", name = "Masquer les créatures des autres", text = "Affiche seulement tes créatures dans les bases." },
}
if SoundConfig.Music ~= "" then
	table.insert(options, 1, { id = "music", icon = "moon", name = "Musique", text = "Musique d'ambiance du jeu." })
end

return {
	id = "Settings",
	title = "Réglages",
	icon = "gear",
	color = Color3.fromHex("4A5A8C"),
	build = function(body)
		local list = Ui.frame(body, { Size = UDim2.fromOffset(952, 470), Position = UDim2.fromOffset(4, 4) })
		Ui.list(list, 14)
		local switches = {}
		for i, option in ipairs(options) do
			local card = Ui.frame(list, { LayoutOrder = i, Size = UDim2.new(1, 0, 0, 80), BackgroundColor3 = Theme.white, Corner = 20, Stroke = { Theme.line, 2 } })
			Ui.tile(card, option.icon, Color3.fromHex("4A5A8C"), { Size = UDim2.fromOffset(54, 54), Position = UDim2.fromOffset(14, 13) })
			Ui.title(card, option.name, 21, { Size = UDim2.fromOffset(600, 28), Position = UDim2.fromOffset(84, 12) })
			Ui.text(card, option.text, 16, { Size = UDim2.fromOffset(640, 24), Position = UDim2.fromOffset(84, 42), TextColor3 = Theme.inkSoft })
			local track = Ui.frame(card, { Size = UDim2.fromOffset(100, 48), Position = UDim2.new(1, -18, 0.5, 0), AnchorPoint = Vector2.new(1, 0.5), BackgroundColor3 = Theme.gray, Corner = UDim.new(1, 0), Stroke = { Theme.ink, 3 } })
			local knob = Ui.frame(track, { Size = UDim2.fromOffset(40, 40), Position = UDim2.fromOffset(4, 4), BackgroundColor3 = Theme.white, Corner = UDim.new(1, 0), Stroke = { Theme.ink, 3 } })
			Ui.hit(card, function()
				Net.call("SetSetting", option.id, not State.settings[option.id])
			end)
			switches[option.id] = { track = track, knob = knob }
		end
		Ui.text(body, "SKYFUSION version " .. GameConfig.Version, 15, { Size = UDim2.fromOffset(960, 24), Position = UDim2.new(0, 0, 1, -26), TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = Theme.inkSoft })
		return {
			refresh = function(changed)
				if changed == nil or changed.settings then
					for id, switch in pairs(switches) do
						local on = State.settings[id]
						Ui.tween(switch.track, 0.15, { BackgroundColor3 = if on then Theme.mint else Theme.gray })
						Ui.tween(switch.knob, 0.15, { Position = UDim2.fromOffset(if on then 56 else 4, 4) })
					end
				end
			end,
		}
	end,
}
