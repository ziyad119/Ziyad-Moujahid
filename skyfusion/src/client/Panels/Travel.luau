-- Carte des îles : voyage direct, avec la force demandée. Le serveur vérifie la force.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Zones = require(Shared.Config.Zones)
local NumberFormat = require(Shared.Util.NumberFormat)
local Lib = script.Parent.Parent.Lib
local Ui = require(Lib.Ui)
local State = require(Lib.State)
local Net = require(Lib.Net)
local Theme = Ui.Theme

local looks = { hub = { "star", Theme.sky }, volcan = { "flame", Theme.orange }, glacier = { "gem", Color3.fromHex("5CC4F5") }, nebula = { "moon", Theme.violet }, citadel = { "crown", Color3.fromHex("18B89A") } }

return {
	id = "Travel",
	title = "Îles",
	icon = "island",
	color = Theme.sky,
	build = function(body, app)
		local list = Ui.frame(body, { Size = UDim2.fromOffset(952, 516), Position = UDim2.fromOffset(4, 2) })
		Ui.list(list, 12)
		local rows = {}
		for i, island in ipairs(Zones.Islands) do
			local look = looks[island.id] or looks.hub
			local card = Ui.frame(list, { LayoutOrder = i, Size = UDim2.new(1, 0, 0, 92), BackgroundColor3 = Theme.white, Corner = 20, Stroke = { Theme.line, 2 } })
			Ui.tile(card, look[1], look[2], { Size = UDim2.fromOffset(66, 66), Position = UDim2.fromOffset(14, 14) })
			Ui.title(card, island.name, 23, { Size = UDim2.fromOffset(500, 30), Position = UDim2.fromOffset(96, 10) })
			local machines = {}
			for _, machine in ipairs(Zones.Machines) do
				if machine.island == island.id then
					table.insert(machines, machine.name .. " +" .. NumberFormat.short(machine.gain) .. "/s")
				end
			end
			Ui.text(card, table.concat(machines, "  ·  ") .. (if island.crystalMult then "  ·  cristaux x" .. island.crystalMult else ""), 16, { Size = UDim2.fromOffset(600, 22), Position = UDim2.fromOffset(96, 38), TextColor3 = Theme.inkSoft })
			local set = Ui.bar(card, { Size = UDim2.fromOffset(560, 18), Position = UDim2.fromOffset(96, 64), TextSize = 13 }, look[2])
			local button = Ui.button(card, { text = "", style = "sky", size = UDim2.fromOffset(196, 58), position = UDim2.new(1, -16, 0.5, 0), anchor = Vector2.new(1, 0.5), textSize = 20, onClick = function()
				if Net.call("Travel", island.id) then
					app.close()
				end
			end })
			rows[i] = { island = island, set = set, button = button }
		end
		return {
			refresh = function(changed)
				if changed ~= nil and not changed.stats then
					return
				end
				for _, row in ipairs(rows) do
					local need = row.island.power
					local open = State.stats.power >= need
					row.set(if need == 0 then 1 else State.stats.power / need, if need == 0 then "Toujours ouverte" else NumberFormat.short(State.stats.power) .. " / " .. NumberFormat.short(need) .. " force")
					row.button.setText(if open then "Voyager" else "Verrouillée")
					row.button.setEnabled(open)
				end
			end,
		}
	end,
}
