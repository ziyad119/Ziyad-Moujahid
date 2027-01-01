-- Écran principal : argent, boutons, objectif, événement, bonus actifs, combat de boss.
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Rebirths = require(Shared.Config.Rebirths)
local LuckyBlocks = require(Shared.Config.LuckyBlocks)
local Quests = require(Shared.Config.Quests)
local Events = require(Shared.Config.Events)
local AdminEvents = require(Shared.Config.AdminEvents)
local Boss = require(Shared.Config.Boss)
local Zones = require(Shared.Config.Zones)
local NumberFormat = require(Shared.Util.NumberFormat)
local Ui = require(script.Parent.Ui)
local State = require(script.Parent.State)
local Net = require(script.Parent.Net)
local App = require(script.Parent.App)
local WorldFx = require(script.Parent.WorldFx)
local Theme = Ui.Theme

local Hud = {}

-- Les gros boutons, puis les petits (de l'autre côté de l'écran sur ordinateur).
-- Fusion, codes et classements s'ouvrent à leur place sur l'île.
local menu = {
	{ id = "Shop", name = "Boutique", icon = "shop", color = Theme.pink },
	{ id = "Creatures", name = "Créatures", icon = "paw", color = Theme.sky },
	{ id = "Index", name = "Index", icon = "book", color = Theme.mint },
	{ id = "Rebirth", name = "Rebirth", icon = "rebirth", color = Theme.orange },
}
local extras = {
	{ id = "Decoration", name = "Déco", icon = "brush", color = Theme.orange },
	{ id = "Rewards", name = "Cadeaux", icon = "gift", color = Theme.pink },
	{ id = "Missions", name = "Missions", icon = "list", color = Theme.violet },
	{ id = "Settings", name = "Réglages", icon = "gear", color = Theme.grayDark },
	{ id = "Admin", name = "Admin", icon = "shield", color = Theme.red },
}

local boostNames = { income = { "Argent", Theme.gold }, power = { "Force", Theme.sky }, luck = { "Chance", Theme.mint } }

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
		return "Pose tes créatures sur ta base", placed / wanted, placed .. " / " .. wanted, "Creatures"
	elseif (life.upgrades or 0) < 1 then
		return "Achète une amélioration", stats.money / 600, NumberFormat.money(stats.money) .. " / $600", "Shop", { Tab = "Power" }
	elseif placed < unlocked and stats.rebirths == 0 then
		return "Remplis ta base", placed / unlocked, placed .. " / " .. unlocked, "Shop", { Tab = "Blocks" }
	elseif (life.mobs or 0) < 1 then
		return "Va battre une créature au niveau 1", 0, "0 / 1", "Missions"
	elseif (life.fusions or 0) < 1 then
		return "Fusionne deux créatures", 0, "0 / 1", "Fusion"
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

	-- ===== Argent et force : de gros chiffres posés directement sur l'écran =====
	local left = Ui.frame(root, {
		Name = "Stats", Size = UDim2.fromOffset(330, 156),
		Position = if touch then UDim2.fromOffset(12, 50) else UDim2.new(0, 16, 1, -12), AnchorPoint = if touch then Vector2.zero else Vector2.new(0, 1),
	})
	Ui.fit(left, 1180, if touch then 640 else 720, { max = 1.2, min = 0.56 })
	Ui.icon(left, "coin", { Size = UDim2.fromOffset(62, 62), Position = UDim2.fromOffset(0, 2), Rotation = -8, shade = Theme.goldDark })
	local money = Ui.title(left, "$0", 50, { Size = UDim2.fromOffset(262, 56), Position = UDim2.fromOffset(70, 0), TextColor3 = Theme.cash })
	local moneyScale = Ui.new("UIScale", { Parent = money, Scale = 1 })
	local income = Ui.title(left, "+$0/s", 23, { Size = UDim2.fromOffset(250, 26), Position = UDim2.fromOffset(72, 50), TextColor3 = Theme.white })
	Ui.icon(left, "power", { Size = UDim2.fromOffset(44, 44), Position = UDim2.fromOffset(9, 78), Rotation = -14, main = Color3.fromHex("5CC8FF") })
	local power = Ui.title(left, "0", 34, { Size = UDim2.fromOffset(250, 40), Position = UDim2.fromOffset(70, 82), TextColor3 = Color3.fromHex("5CC8FF") })
	local powerScale = Ui.new("UIScale", { Parent = power, Scale = 1 })
	local details = Ui.title(left, "", 18, { Size = UDim2.fromOffset(320, 24), Position = UDim2.fromOffset(6, 130), TextColor3 = Theme.gold })

	-- ===== Objectif =====
	local goalBox = Ui.frame(root, { Name = "Goal", Size = UDim2.fromOffset(268, 130), Position = if touch then UDim2.new(0, 12, 0, 50 + 100) else UDim2.fromOffset(16, 62) })
	Ui.fit(goalBox, 1180, if touch then 640 else 720, { max = 1.2, min = 0.56 })
	local goal = Ui.frame(goalBox, { Name = "Objective", Size = UDim2.fromOffset(262, 84), BackgroundColor3 = Theme.card, Corner = 14, Stroke = { Theme.line, 3 } })
	local goalText = Ui.text(goal, "", 17, { Size = UDim2.new(1, -20, 0, 42), Position = UDim2.fromOffset(10, 5), TextWrapped = true })
	local goalBar = Ui.bar(goal, { Size = UDim2.new(1, -20, 0, 22), Position = UDim2.fromOffset(10, 52), TextSize = 15 }, Theme.mint)
	Ui.hit(goal, function()
		local _, _, _, panel, options = objective()
		App.open(panel, options)
	end)
	local boosts = Ui.frame(goalBox, { Name = "Boosts", Size = UDim2.fromOffset(268, 30), Position = UDim2.fromOffset(0, 98) })
	Ui.list(boosts, 8, true)

	-- ===== Boutons =====
	local badges = {}
	local function menuButton(parent, entry, order, size)
		local box = Ui.frame(parent, { Name = entry.id, LayoutOrder = order })
		local pop = Ui.new("UIScale", { Parent = box, Scale = 1 })
		local lip = Ui.frame(box, { Size = UDim2.fromOffset(size, size), Position = UDim2.new(0.5, 0, 0, 2), AnchorPoint = Vector2.new(0.5, 0), BackgroundColor3 = Theme.wood, Corner = 28, Stroke = { Theme.ink, 3 } })
		Ui.frame(lip, { Size = UDim2.new(1, -8, 1, -11), Position = UDim2.fromOffset(4, 4), BackgroundColor3 = Theme.card, Corner = 20 })
		Ui.icon(lip, entry.icon, { Size = UDim2.fromScale(0.72, 0.72), Position = UDim2.fromScale(0.5, 0.43), AnchorPoint = Vector2.new(0.5, 0.5), main = entry.color, shade = entry.color:Lerp(Theme.ink, 0.5), accent = Theme.gold })
		-- Le nom mord sur le bouton.
		Ui.title(box, entry.name, if size > 70 then 20 elseif size > 60 then 16 else 17, { Size = UDim2.new(1, 24, 0, 24), Position = UDim2.new(0.5, 0, 0, size - 13), AnchorPoint = Vector2.new(0.5, 0), ZIndex = 4, TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Center })
		badges[entry.id] = Ui.chip(box, "", Theme.red, { Size = UDim2.fromOffset(30, 26), Position = UDim2.new(0.5, size * 0.42, 0, -4), AnchorPoint = Vector2.new(0.5, 0), TextSize = 17, ZIndex = 5, Visible = false })
		local hit = Ui.hit(box, function()
			App.toggle(entry.id)
		end)
		hit.MouseEnter:Connect(function()
			Ui.tween(pop, 0.12, { Scale = 1.1 }, Enum.EasingStyle.Back)
		end)
		hit.MouseLeave:Connect(function()
			Ui.tween(pop, 0.12, { Scale = 1 })
		end)
		return box
	end
	local admin
	if touch then
		-- Téléphone : tout en haut à droite, le pouce gauche et le saut restent libres.
		local grid = Ui.frame(root, { Name = "Menu", Size = UDim2.fromOffset(5 * 94, 2 * 90), Position = UDim2.new(1, -10, 0, 12), AnchorPoint = Vector2.new(1, 0) })
		Ui.fit(grid, 1180, 600, { max = 1.2, min = 0.62 })
		Ui.grid(grid, 86, 82, 8).HorizontalAlignment = Enum.HorizontalAlignment.Right
		for i, entry in ipairs(menu) do
			menuButton(grid, entry, i, 66)
		end
		for i, entry in ipairs(extras) do
			admin = menuButton(grid, entry, #menu + i, 66)
		end
	else
		local big = Ui.frame(root, { Name = "Menu", Size = UDim2.fromOffset(208, 208), Position = UDim2.new(0, 12, 0.5, 8), AnchorPoint = Vector2.new(0, 0.5) })
		Ui.fit(big, 1180, 720, { max = 1.2, min = 0.58 })
		Ui.grid(big, 98, 98, 10)
		for i, entry in ipairs(menu) do
			menuButton(big, entry, i, 80)
		end
		local small = Ui.frame(root, { Name = "Side", Size = UDim2.fromOffset(84, 5 * 84), Position = UDim2.new(1, -12, 0.5, 0), AnchorPoint = Vector2.new(1, 0.5) })
		Ui.fit(small, 1180, 720, { max = 1.2, min = 0.58 })
		Ui.grid(small, 82, 74, 10)
		for i, entry in ipairs(extras) do
			admin = menuButton(small, entry, i, 56)
		end
	end
	admin.Visible = State.admin == true

	-- ===== Déplacement rapide =====
	local bottom = Ui.frame(root, { Name = "Quick", Size = UDim2.fromOffset(160, 56), Position = UDim2.new(0.5, 0, 1, -14), AnchorPoint = Vector2.new(0.5, 1) })
	Ui.fit(bottom, 1180, if touch then 600 else 720, { max = 1.2, min = 0.58 })
	Ui.list(bottom, 12, true, { HorizontalAlignment = Enum.HorizontalAlignment.Center })
	Ui.button(bottom, { text = "Ma base", style = "mint", size = UDim2.fromOffset(140, 54), textSize = 25, order = 1, onClick = function()
		Net.call("GoHome")
	end })

	-- ===== Événement =====
	local banner = Ui.frame(root, { Name = "Event", Size = UDim2.fromOffset(440, 160), Position = UDim2.new(0.5, if touch then -60 else 0, 0, 10), AnchorPoint = Vector2.new(0.5, 0) })
	Ui.fit(banner, 1180, if touch then 680 else 720, { max = 1.15, min = 0.54 })
	local bannerTitle = Ui.title(banner, "", 27, { Size = UDim2.new(1, 0, 0, 32), TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Center })
	local bannerText = Ui.title(banner, "", 19, { Size = UDim2.new(1, 0, 0, 24), Position = UDim2.fromOffset(0, 30), TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Center })
	local abuse = Ui.frame(banner, { Name = "Abuse", Size = UDim2.new(1, 0, 0, 104), Position = UDim2.fromOffset(0, 60) })
	Ui.grid(abuse, 204, 28, 8).HorizontalAlignment = Enum.HorizontalAlignment.Center
	local abuseChips = {}

	local zoneBox = Ui.frame(root, { Name = "Zone", Size = UDim2.fromOffset(330, 42), Position = UDim2.new(0.5, 0, 1, -78), AnchorPoint = Vector2.new(0.5, 1), BackgroundColor3 = Theme.wood, Corner = 16, Stroke = { Theme.ink, 3 }, Visible = false })
	Ui.fit(zoneBox, 1180, if touch then 600 else 720, { max = 1.2, min = 0.58 })
	local zoneText = Ui.title(zoneBox, "", 23, { Size = UDim2.fromScale(1, 1), TextColor3 = Theme.card, TextXAlignment = Enum.TextXAlignment.Center })

	-- ===== Boss =====
	local bossBox = Ui.frame(root, { Name = "Boss", Size = UDim2.fromOffset(460, 76), Position = UDim2.new(0.5, if touch then -60 else 0, 1, if touch then -112 else -176), AnchorPoint = Vector2.new(0.5, 1), Visible = false })
	Ui.fit(bossBox, 1180, if touch then 680 else 720, { max = 1.15, min = 0.54 })
	Ui.icon(bossBox, "crown", { Size = UDim2.fromOffset(60, 60), Position = UDim2.fromOffset(-14, 8), Rotation = -12, main = Theme.gold, accent = Theme.red, ZIndex = 3 })
	local bossName = Ui.title(bossBox, Boss.name, 26, { Size = UDim2.fromOffset(300, 30), Position = UDim2.fromOffset(48, 0), TextColor3 = Color3.fromHex("FF8A8A"), ZIndex = 3 })
	local bossTime = Ui.title(bossBox, "", 22, { Size = UDim2.fromOffset(120, 30), Position = UDim2.new(1, 0, 0, 0), AnchorPoint = Vector2.new(1, 0), TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Right, ZIndex = 3 })
	local bossBar = Ui.bar(bossBox, { Size = UDim2.fromOffset(440, 34), Position = UDim2.fromOffset(20, 32), TextSize = 20 }, Theme.red)
	local fight = Ui.frame(root, { Name = "Fight", Size = UDim2.fromOffset(216, 78), Position = UDim2.new(0.5, 0, 1, if touch then -62 else -86), AnchorPoint = Vector2.new(0.5, 1), Visible = false })
	Ui.fit(fight, 1180, if touch then 600 else 720, { max = 1.2, min = 0.66 })
	Ui.button(fight, { text = "Frapper !", icon = "sword", iconSize = 40, style = "red", size = UDim2.fromScale(1, 1), textSize = 32, onClick = function()
		Net.quiet("HitBoss")
	end })
	local function updateBoss()
		local boss = State.live.boss
		local here = boss.hp ~= nil and State.now() < boss.endsAt
		bossBox.Visible, fight.Visible = here, here
		if here then
			bossBar(boss.hp / boss.max, NumberFormat.short(boss.hp) .. " / " .. NumberFormat.short(boss.max))
			bossTime.Text = NumberFormat.time(boss.endsAt - State.now())
			bossName.Text = Boss.name
		end
	end

	-- ===== Mises à jour =====
	local shownMoney, lastPower = 0, nil
	local boostChips = {}
	local function updateClock()
		local now = State.now()
		local event, remaining = Events.at(now)
		bannerTitle.Text = if event then event.desc .. " !" else ""
		bannerTitle.Visible = event ~= nil
		bannerTitle.TextColor3 = if event then event.color:Lerp(Theme.white, 0.25) else Theme.white
		bannerText.Text = if event then NumberFormat.time(remaining) elseif remaining <= 300 then "Événement dans " .. NumberFormat.time(remaining) else ""
		bannerText.Visible = bannerText.Text ~= ""
		-- Le niveau où se trouve le joueur.
		local position = WorldFx.characterPosition()
		local zone = position and Zones.at(position)
		zoneBox.Visible = zone ~= nil
		if zone then
			zoneText.Text = "Niveau " .. zone.level .. " : " .. zone.name
		end
		local running = {}
		for _, entry in ipairs(State.live.events) do
			if entry.expires > now then
				local event = AdminEvents.ById[entry.id]
				running[entry.id] = true
				if not abuseChips[entry.id] then
					abuseChips[entry.id] = Ui.chip(abuse, "", event.color, { Size = UDim2.fromOffset(200, 28), TextSize = 15, TextColor3 = Theme.white })
				end
				abuseChips[entry.id].Text = event.name .. "  " .. NumberFormat.time(entry.expires - now)
			end
		end
		for id, chip in pairs(abuseChips) do
			if not running[id] then
				chip:Destroy()
				abuseChips[id] = nil
			end
		end
		updateBoss()
		for kind, style in pairs(boostNames) do
			local boost = State.stats.boosts[kind]
			local chip = boostChips[kind]
			if boost and boost.expires > now then
				if not chip then
					chip = Ui.chip(boosts, "", style[2], { Size = UDim2.fromOffset(92, 28), TextSize = 13 })
					boostChips[kind] = chip
				end
				chip.Size = UDim2.fromOffset(if kind == "power" then 158 else 130, 28)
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
		if changed.admin then
			admin.Visible = State.admin == true
		end
		if changed.boss then
			updateBoss()
			return
		end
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
			local used = 0
			for _ in pairs(State.slots) do
				used += 1
			end
			details.Text = "Rebirth " .. stats.rebirths .. "   x" .. NumberFormat.short(stats.incomeMult) .. "   " .. used .. "/" .. State.unlockedSlots() .. " places"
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
