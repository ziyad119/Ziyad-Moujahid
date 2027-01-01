-- Rebirth : conditions, avantages et conséquences affichés avant la confirmation.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Rebirths = require(Shared.Config.Rebirths)
local RewardText = require(Shared.Util.RewardText)
local NumberFormat = require(Shared.Util.NumberFormat)
local PowerShop = require(Shared.Config.PowerShop)
local Decorations = require(Shared.Config.Decorations)
local Lib = script.Parent.Parent.Lib
local Ui = require(Lib.Ui)
local State = require(Lib.State)
local Net = require(Lib.Net)
local Notifier = require(Lib.Notifier)
local Theme = Ui.Theme

return {
	id = "Rebirth",
	title = "Sanctuaire des Rebirths",
	icon = "rebirth",
	color = Color3.fromHex("5B3FD6"),
	build = function(body, app)
		local armed = false
		local refresh
		local left = Ui.frame(body, { Size = UDim2.fromOffset(470, 516), BackgroundColor3 = Theme.white, Corner = 22, Stroke = { Theme.line, 2 } })
		local title = Ui.title(left, "", 30, { Size = UDim2.new(1, -40, 0, 40), Position = UDim2.fromOffset(20, 14) })
		local slotsText = Ui.text(left, "", 17, { Size = UDim2.new(1, -40, 0, 24), Position = UDim2.fromOffset(20, 54), TextColor3 = Theme.inkSoft })
		Ui.title(left, "Conditions", 20, { Size = UDim2.fromOffset(300, 26), Position = UDim2.fromOffset(20, 92) })
		local function condition(icon, color, y)
			Ui.tile(left, icon, color, { Size = UDim2.fromOffset(46, 46), Position = UDim2.fromOffset(20, y) })
			return Ui.bar(left, { Size = UDim2.fromOffset(368, 32), Position = UDim2.fromOffset(80, y + 7), TextSize = 17 }, color)
		end
		local moneyBar = condition("coin", Theme.mint, 126)
		local powerBar = condition("power", Theme.sky, 184)
		Ui.title(left, "Ce que tu perds", 20, { Size = UDim2.fromOffset(300, 26), Position = UDim2.fromOffset(20, 250) })
		local lose = Ui.text(left, "", 16, { Size = UDim2.fromOffset(430, 44), Position = UDim2.fromOffset(20, 276), TextWrapped = true, TextColor3 = Theme.inkSoft, TextYAlignment = Enum.TextYAlignment.Top })
		Ui.title(left, "Ce que tu gardes", 20, { Size = UDim2.fromOffset(300, 26), Position = UDim2.fromOffset(20, 326) })
		Ui.text(left, "Toutes tes créatures et leurs niveaux, ta force, ta base, tes décorations, tes améliorations et tes équipements.", 16, { Size = UDim2.fromOffset(430, 64), Position = UDim2.fromOffset(20, 352), TextWrapped = true, TextColor3 = Theme.inkSoft, TextYAlignment = Enum.TextYAlignment.Top })
		local confirm = Ui.button(left, { text = "", icon = "rebirth", style = "violet", size = UDim2.fromOffset(430, 70), position = UDim2.fromOffset(20, 430), textSize = 25, iconSize = 34, onClick = function()
			if not armed then
				armed = true
				refresh()
				task.delay(5, function()
					if armed then
						armed = false
						refresh()
					end
				end)
				return
			end
			armed = false
			local ok, _, message = Net.quiet("Rebirth", State.stats.rebirths + 1)
			if ok then
				app.close() -- l'animation plein écran prend le relais
			else
				Notifier.show(message or "Rebirth impossible.", "error")
			end
			refresh()
		end })

		local right = Ui.frame(body, { Size = UDim2.fromOffset(474, 516), Position = UDim2.fromOffset(486, 0) })
		Ui.title(right, "Ce que tu gagnes", 24, { Size = UDim2.fromOffset(400, 32) })
		local gains = Ui.frame(right, { Size = UDim2.fromOffset(474, 300), Position = UDim2.fromOffset(0, 40) })
		Ui.list(gains, 10)
		Ui.title(right, "Chemin des Rebirths", 20, { Size = UDim2.fromOffset(400, 26), Position = UDim2.fromOffset(0, 352) })
		local path = Ui.frame(right, { Size = UDim2.fromOffset(474, 128), Position = UDim2.fromOffset(0, 384) })
		Ui.grid(path, 72, 58, 8)
		local steps = {}
		for i = 1, 12 do
			local step = Ui.frame(path, { LayoutOrder = i, BackgroundColor3 = Theme.white, Corner = 14, Stroke = { Theme.line, 2 } })
			Ui.title(step, tostring(i), 22, { Size = UDim2.new(1, 0, 0, 30), Position = UDim2.fromOffset(0, 4), TextXAlignment = Enum.TextXAlignment.Center })
			Ui.text(step, if i == 1 then "Étage 2" elseif i == 7 then "Étage 3" else "+1 place", 13, { Size = UDim2.new(1, 0, 0, 18), Position = UDim2.fromOffset(0, 34), TextXAlignment = Enum.TextXAlignment.Center })
			steps[i] = step
		end

		local function gain(order, icon, color, name, text)
			local line = Ui.frame(gains, { Size = UDim2.new(1, 0, 0, 64), LayoutOrder = order, BackgroundColor3 = Theme.white, Corner = 18, Stroke = { Theme.line, 2 } })
			Ui.tile(line, icon, color, { Size = UDim2.fromOffset(46, 46), Position = UDim2.fromOffset(10, 9) })
			Ui.text(line, name, 15, { Size = UDim2.new(1, -80, 0, 20), Position = UDim2.fromOffset(68, 8), TextColor3 = Theme.inkSoft })
			Ui.title(line, text, 19, { Size = UDim2.new(1, -80, 0, 28), Position = UDim2.fromOffset(68, 28) })
		end
		local shown
		local function paintGains()
			local now, nextOne = State.stats.rebirths, State.stats.rebirths + 1
			if shown == now then
				return
			end
			shown = now
			Ui.clear(gains)
			local placeText = if nextOne == 1 then "2e étage avec 1 place" elseif nextOne == 7 then "3e étage avec 1 place" elseif nextOne <= 12 then "1 place de plus (" .. Rebirths.slots(nextOne) .. " au total)" else "Base complète : 18 places"
			gain(1, "home", Theme.mint, "Base", placeText)
			gain(2, "coin", Theme.gold, "Multiplicateur de revenus", string.format("x%.2f  >  x%.2f", Rebirths.incomeMult(now), Rebirths.incomeMult(nextOne)))
			gain(3, "power", Theme.sky, "Multiplicateur de force", string.format("x%.2f  >  x%.2f", Rebirths.powerMult(now), Rebirths.powerMult(nextOne)))
			local extra = {}
			for _, item in ipairs(PowerShop.List) do
				if item.rebirth == nextOne then
					table.insert(extra, item.name)
				end
			end
			for _, theme in ipairs(Decorations.Themes) do
				if theme.unlock and theme.unlock.kind == "rebirth" and theme.unlock.goal == nextOne then
					table.insert(extra, theme.name)
				end
			end
			gain(4, "gift", Theme.pink, if #extra > 0 then "Récompense, et débloque : " .. table.concat(extra, ", ") else "Récompense", RewardText.list(Rebirths.reward(nextOne), State.stats.income))
			for i, step in ipairs(steps) do
				step.BackgroundColor3 = if i <= now then Theme.gold elseif i == nextOne then Color3.fromHex("DCD2FF") else Theme.white
			end
		end

		function refresh()
			local target = State.stats.rebirths + 1
			local cost, power = Rebirths.cost(target), Rebirths.powerRequired(target)
			title.Text = "Rebirth " .. target
			slotsText.Text = "Tu es au Rebirth " .. State.stats.rebirths .. ", avec " .. State.unlockedSlots() .. " places."
			moneyBar(State.stats.money / cost, NumberFormat.money(State.stats.money) .. " / " .. NumberFormat.money(cost))
			powerBar(State.stats.power / power, NumberFormat.short(State.stats.power) .. " / " .. NumberFormat.short(power) .. " force")
			local kept = math.max(0, State.stats.money - cost) * Rebirths.KeepMoneyRate
			lose.Text = "Le prix du Rebirth, puis 90 % des SkyCoins restants." .. (if State.stats.money >= cost then " Il te restera " .. NumberFormat.money(kept) .. "." else "")
			local ready = State.stats.money >= cost and State.stats.power >= power
			confirm.setText(if armed then "Appuie encore pour confirmer" elseif ready then "Lancer le Rebirth " .. target else "Conditions non remplies")
			confirm.setEnabled(ready, if armed then "pink" else "violet")
			paintGains()
		end
		return {
			refresh = function(changed)
				if changed == nil then
					armed = false
				end
				if changed == nil or changed.stats then
					refresh()
				end
			end,
		}
	end,
}
