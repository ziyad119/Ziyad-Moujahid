-- Écran principal : compteurs, dix boutons, objectif, événement, bonus actifs.
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Rebirths = require(Shared.Config.Rebirths)
local LuckyBlocks = require(Shared.Config.LuckyBlocks)
local Quests = require(Shared.Config.Quests)
local Events = require(Shared.Config.Events)
local NumberFormat = require(Shared.Util.NumberFormat)
local Ui = require(script.Parent.Ui)
local State = require(script.Parent.State)
local Net = require(script.Parent.Net)
local App = require(script.Parent.App)
local Theme = Ui.Theme

local Hud = {}

local menu = {
	{ id = "Shop", name = "Boutique", icon = "shop", color = Theme.pink },
	{ id = "Creatures", name = "Créatures", icon = "paw", color = Theme.sky },
	{ id = "Fusion", name = "Fusion", icon = "fusion", color = Theme.violet },
	{ id = "Rebirth", name = "Rebirth", icon = "rebirth", color = Color3.fromHex("5B3FD6") },
	{ id = "Decoration", name = "Décoration", icon = "brush", color = Theme.orange },
	{ id = "Leaderboards", name = "Classements", icon = "podium", color = Color3.fromHex("E5A200") },
	{ id = "Codes", name = "Codes", icon = "ticket", color = Color3.fromHex("1FA968") },
	{ id = "Missions", name = "Missions", icon = "list", color = Theme.violet },
	{ id = "Rewards", name = "Récompenses", icon = "gift", color = Theme.pink },
	{ id = "Settings", name = "Paramètres", icon = "gear", color = Color3.fromHex("4A5A8C") },
}

local boostNames = { income = { "Revenus", Theme.gold }, power = { "Entraînement", Theme.sky }, luck = { "Chance", Theme.mint } }

-- Étapes du début de partie, puis objectif permanent : le prochain Rebirth.
local function objective()
	local life, stats = State.stats.lifetime, State.stats
	if (life.blocksOpened or 0) < 1 then
		local price = LuckyBlocks.ById.Common.price
		return "Ouvre ton premier Lucky Block", stats.money / price, NumberFormat.money(stats.money) .. " / " .. NumberFormat.money(price), "Shop", { Tab = "Blocks", Focus = "Common" }
	end
	local placed, unlocked = 0, State.unlockedSlots()
	for _ in pairs(State.slots) do
		placed += 1
	end
	local wanted = math.min(State.creatureCount(), unlocked)
	if placed < wanted then
		return "Place tes créatures pour gagner plus", placed / wanted, placed .. " / " .. wanted, "Creatures"
	elseif (life.upgrades or 0) < 1 then
		return "Achète une amélioration au Power Shop", stats.money / 600, NumberFormat.money(stats.money) .. " / $600", "Shop", { Tab = "Power" }
	elseif placed < unlocked and stats.rebirths == 0 then
		return "Remplis toutes les places de ta base", placed / unlocked, placed .. " / " .. unlocked, "Shop", { Tab = "Blocks" }
	elseif (life.fusions or 0) < 1 then
		return "Fusionne deux créatures au laboratoire", 0, "0 / 1", "Fusion"
	end
	local target = stats.rebirths + 1
	local cost, power = Rebirths.cost(target), Rebirths.powerRequired(target)
	local moneyRatio, powerRatio = stats.money / cost, stats.power / power
	if powerRatio < moneyRatio then
		return "Entraîne-toi pour le Rebirth " .. target, powerRatio, NumberFormat.short(stats.power) .. " / " .. NumberFormat.short(power) .. " force", "Rebirth"
	end
	return "Économise pour le Rebirth " .. target, moneyRatio, NumberFormat.money(stats.money) .. " / " .. NumberFormat.money(cost), "Rebirth"
end
Hud.objective = objective

-- Nombre de récompenses prêtes, pour les pastilles rouges.
local function readyCounts()
	local missions, rewards = 0, 0
	for _, pair in ipairs({ { Quests.Daily, State.quests.daily }, { Quests.Weekly, State.quests.weekly } }) do
		for _, quest in ipairs(pair[1]) do
			local state = pair[2][quest.id]
			if state and not state.claimed and state.progress >= quest.goal then
				missions += 1
			end
		end
	end
	for _, achievement in ipairs(Quests.Achievements) do
		local goal = achievement.goals[(State.quests.achievements[achievement.id] or 0) + 1]
		if goal and (State.stats.lifetime[achievement.stat] or 0) >= goal then
			missions += 1
		end
	end
	if not State.quests.login.claimed then
		rewards += 1
	end
	local playtime = State.quests.playtime
	local seconds = playtime.seconds + math.max(0, State.now() - playtime.at)
	for i, entry in ipairs(Quests.Playtime) do
		if seconds >= entry.seconds and not playtime.claimed[tostring(i)] then
			rewards += 1
		end
	end
	local blocks = 0
	for _, amount in pairs(State.blocks) do
		blocks += amount
	end
	return { Missions = missions, Rewards = rewards, Shop = blocks }
end

function Hud.build(gui)
	local touch = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
	local root = Ui.frame(gui, { Name = "Hud", Size = UDim2.fromScale(1, 1) })

	-- ===== Compteurs =====
	local left = Ui.frame(root, { Name = "Stats", Size = UDim2.fromOffset(292, 330), Position = UDim2.fromOffset(14, 62) })
	Ui.fit(left, 1180, if touch then 560 else 720, { max = 1.2, min = 0.58 })
	local purse = Ui.frame(left, { Name = "Money", Size = UDim2.fromOffset(286, 74), BackgroundColor3 = Theme.ink, BackgroundTransparency = 0.12, Corner = 24 })
	Ui.icon(purse, "coin", { Size = UDim2.fromOffset(54, 54), Position = UDim2.fromOffset(10, 10), shade = Theme.goldDark })
	local money = Ui.title(purse, "$0", 32, { Size = UDim2.fromOffset(208, 36), Position = UDim2.fromOffset(74, 7), TextColor3 = Theme.white })
	local moneyScale = Ui.new("UIScale", { Parent = money, Scale = 1 })
	local income = Ui.title(purse, "+$0/s", 20, { Size = UDim2.fromOffset(208, 24), Position = UDim2.fromOffset(74, 42), TextColor3 = Color3.fromHex("7DFFAA") })
	local force = Ui.frame(left, { Name = "Force", Size = UDim2.fromOffset(286, 54), Position = UDim2.fromOffset(0, 82), BackgroundColor3 = Theme.ink, BackgroundTransparency = 0.12, Corner = 20 })
	Ui.icon(force, "power", { Size = UDim2.fromOffset(38, 38), Position = UDim2.fromOffset(16, 8), main = Color3.fromHex("8FD4FF") })
	local power = Ui.title(force, "0", 26, { Size = UDim2.fromOffset(150, 54), Position = UDim2.fromOffset(74, 0), TextColor3 = Theme.white })
	local powerScale = Ui.new("UIScale", { Parent = power, Scale = 1 })
	Ui.title(force, "FORCE", 15, { Size = UDim2.fromOffset(60, 54), Position = UDim2.new(1, -74, 0, 0), TextColor3 = Color3.fromHex("8FD4FF"), TextXAlignment = Enum.TextXAlignment.Right })
	local small = Ui.frame(left, { Name = "Small", Size = UDim2.fromOffset(286, 52), Position = UDim2.fromOffset(0, 144) })
	Ui.grid(small, 91, 50, 6)
	local function counter(order, name)
		local box = Ui.frame(small, { LayoutOrder = order, BackgroundColor3 = Theme.ink, BackgroundTransparency = 0.12, Corner = 16 })
		Ui.text(box, name, 12, { Size = UDim2.new(1, 0, 0, 16), Position = UDim2.fromOffset(0, 5), TextColor3 = Color3.fromHex("BFD0F5"), TextXAlignment = Enum.TextXAlignment.Center, FontFace = Theme.strong })
		return Ui.title(box, "", 19, { Size = UDim2.new(1, 0, 0, 24), Position = UDim2.fromOffset(0, 21), TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Center })
	end
	local mult, rebirths, slots = counter(1, "MULTI"), counter(2, "REBIRTHS"), counter(3, "PLACES")

	-- ===== Objectif =====
	local goal = Ui.frame(left, { Name = "Objective", Size = UDim2.fromOffset(286, 76), Position = UDim2.fromOffset(0, 204), BackgroundColor3 = Theme.white, BackgroundTransparency = 0.04, Corner = 20, Stroke = { Theme.gold, 3 } })
	local goalText = Ui.title(goal, "", 16, { Size = UDim2.new(1, -24, 0, 36), Position = UDim2.fromOffset(12, 5), TextWrapped = true })
	local goalBar = Ui.bar(goal, { Size = UDim2.new(1, -24, 0, 22), Position = UDim2.fromOffset(12, 45), TextSize = 14 }, Theme.gold)
	Ui.hit(goal, function()
		local _, _, _, panel, options = objective()
		App.open(panel, options)
	end)
	local boosts = Ui.frame(left, { Name = "Boosts", Size = UDim2.fromOffset(286, 30), Position = UDim2.fromOffset(0, 290) })
	Ui.list(boosts, 6, true)

	-- ===== Boutons =====
	local columns = if touch then 3 else 2
	local lines = math.ceil(#menu / columns)
	local cellX, cellY = 92, 88
	local right = Ui.frame(root, {
		Name = "Menu", Size = UDim2.fromOffset(columns * (cellX + 6), lines * (cellY + 6)),
		Position = if touch then UDim2.new(1, -12, 0, 12) else UDim2.new(1, -14, 0.5, 0), AnchorPoint = if touch then Vector2.new(1, 0) else Vector2.new(1, 0.5),
	})
	Ui.fit(right, 1180, if touch then 600 else 760, { max = 1.2, min = 0.58 })
	Ui.grid(right, cellX, cellY, 6).HorizontalAlignment = Enum.HorizontalAlignment.Right
	local badges = {}
	for i, entry in ipairs(menu) do
		local box = Ui.frame(right, { Name = entry.id, LayoutOrder = i })
		local pop = Ui.new("UIScale", { Parent = box, Scale = 1 })
		local lip = Ui.frame(box, { Size = UDim2.fromOffset(64, 64), Position = UDim2.new(0.5, 0, 0, 4), AnchorPoint = Vector2.new(0.5, 0), BackgroundColor3 = entry.color:Lerp(Theme.ink, 0.45), Corner = 20 })
		Ui.tile(lip, entry.icon, entry.color, { Size = UDim2.new(1, 0, 1, -5), Corner = 20 })
		Ui.title(box, entry.name, 15, { Size = UDim2.new(1, 10, 0, 20), Position = UDim2.new(0.5, 0, 0, 68), AnchorPoint = Vector2.new(0.5, 0), TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Center, Stroke = { Theme.ink, 2.5, text = true } })
		badges[entry.id] = Ui.chip(box, "", Theme.red, { Size = UDim2.fromOffset(28, 24), Position = UDim2.new(0.5, 24, 0, 0), AnchorPoint = Vector2.new(0.5, 0), TextSize = 15, ZIndex = 5, Visible = false })
		local hit = Ui.hit(box, function()
			App.toggle(entry.id)
		end)
		hit.MouseEnter:Connect(function()
			Ui.tween(pop, 0.16, { Scale = 1.1 }, Enum.EasingStyle.Back)
		end)
		hit.MouseLeave:Connect(function()
			Ui.tween(pop, 0.16, { Scale = 1 })
		end)
	end

	-- ===== Déplacement rapide =====
	local bottom = Ui.frame(root, { Name = "Quick", Size = UDim2.fromOffset(312, 56), Position = UDim2.new(0.5, 0, 1, -14), AnchorPoint = Vector2.new(0.5, 1) })
	Ui.fit(bottom, 1180, if touch then 600 else 720, { max = 1.2, min = 0.58 })
	Ui.list(bottom, 12, true, { HorizontalAlignment = Enum.HorizontalAlignment.Center })
	Ui.button(bottom, { text = "Ma base", icon = "home", style = "mint", size = UDim2.fromOffset(150, 54), textSize = 20, order = 1, onClick = function()
		Net.call("GoHome")
	end })
	Ui.button(bottom, { text = "Îles", icon = "island", style = "sky", size = UDim2.fromOffset(150, 54), textSize = 20, order = 2, onClick = function()
		App.toggle("Travel")
	end })

	-- ===== Événement =====
	local banner = Ui.frame(root, { Name = "Event", Size = UDim2.fromOffset(380, 58), Position = UDim2.new(0.5, 0, 0, 12), AnchorPoint = Vector2.new(0.5, 0), BackgroundColor3 = Theme.white, Corner = 20 })
	Ui.fit(banner, 1180, if touch then 640 else 720, { max = 1.15, min = 0.58 })
	local bannerStroke = Ui.new("UIStroke", { Parent = banner, Thickness = 3, Color = Theme.sky })
	local bannerTile = Ui.tile(banner, "bolt", Theme.sky, { Size = UDim2.fromOffset(42, 42), Position = UDim2.fromOffset(8, 8) })
	local bannerTitle = Ui.title(banner, "", 18, { Size = UDim2.fromOffset(310, 26), Position = UDim2.fromOffset(60, 5) })
	local bannerText = Ui.text(banner, "", 15, { Size = UDim2.fromOffset(310, 22), Position = UDim2.fromOffset(60, 30), TextColor3 = Theme.inkSoft })

	-- ===== Mises à jour =====
	local shownMoney, lastPower = 0, nil
	local boostChips = {}
	local function updateClock()
		local now = State.now()
		local event, remaining = Events.at(now)
		local color = if event then event.color else Theme.sky
		bannerStroke.Color = color
		bannerTile.BackgroundColor3 = color
		bannerTitle.Text = if event then event.name .. " : " .. event.desc else "Prochain événement"
		bannerText.Text = if event then "Encore " .. NumberFormat.time(remaining) else "Dans " .. NumberFormat.time(remaining)
		for kind, style in pairs(boostNames) do
			local boost = State.stats.boosts[kind]
			local chip = boostChips[kind]
			if boost and boost.expires > now then
				if not chip then
					chip = Ui.chip(boosts, "", style[2], { Size = UDim2.fromOffset(92, 28), TextSize = 13 })
					boostChips[kind] = chip
				end
				chip.Size = UDim2.fromOffset(if kind == "power" then 150 else 124, 28)
				chip.Text = style[1] .. " x" .. string.gsub(tostring(boost.mult), "%.", ",") .. "  " .. NumberFormat.time(boost.expires - now)
			elseif chip then
				chip:Destroy()
				boostChips[kind] = nil
			end
		end
		for id, count in pairs(readyCounts()) do
			badges[id].Visible = count > 0
			badges[id].Text = if count > 99 then "99" else tostring(count)
		end
	end
	local function update(changed)
		local stats = State.stats
		if changed.stats or changed.slots or changed.creatures then
			if stats.money > shownMoney * 1.02 + 50 then
				moneyScale.Scale = 1.1
				Ui.tween(moneyScale, 0.3, { Scale = 1 })
			end
			shownMoney = stats.money
			money.Text = NumberFormat.money(stats.money)
			income.Text = "+" .. NumberFormat.money(stats.income) .. "/s"
			power.Text = NumberFormat.short(stats.power)
			if lastPower and stats.power > lastPower * 1.03 then
				powerScale.Scale = 1.15
				Ui.tween(powerScale, 0.35, { Scale = 1 })
			end
			lastPower = stats.power
			mult.Text = "x" .. NumberFormat.short(stats.incomeMult)
			rebirths.Text = tostring(stats.rebirths)
			local used = 0
			for _ in pairs(State.slots) do
				used += 1
			end
			slots.Text = used .. "/" .. State.unlockedSlots()
			local text, ratio, detail = objective()
			goalText.Text = text
			goalBar(ratio, detail)
		end
		updateClock()
	end
	State.onChange(update)
	update({ stats = true })
end

return Hud
