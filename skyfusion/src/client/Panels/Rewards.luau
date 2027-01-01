-- Récompenses : connexion, temps de jeu, index de collection.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Quests = require(Shared.Config.Quests)
local Creatures = require(Shared.Config.Creatures)
local Rarities = require(Shared.Config.Rarities)
local Variants = require(Shared.Config.Variants)
local RewardText = require(Shared.Util.RewardText)
local NumberFormat = require(Shared.Util.NumberFormat)
local Lib = script.Parent.Parent.Lib
local Ui = require(Lib.Ui)
local State = require(Lib.State)
local Net = require(Lib.Net)
local Preview = require(Lib.Preview)
local Theme = Ui.Theme

local function rewardIcon(rewards)
	local kind = rewards[1].type
	return if kind == "block" then "block" elseif kind == "boost" then "bolt" elseif kind == "creature" then "paw" else "coin"
end

local function buildLogin(page)
	Ui.text(page, "Connecte-toi chaque jour. Le septième jour offre la plus belle récompense.", 17, { Size = UDim2.fromOffset(900, 26), TextColor3 = Theme.inkSoft })
	local grid = Ui.frame(page, { Size = UDim2.fromOffset(960, 300), Position = UDim2.fromOffset(0, 40) })
	Ui.grid(grid, 128, 250, 10)
	local days = {}
	for day, rewards in ipairs(Quests.Login) do
		local card = Ui.frame(grid, { LayoutOrder = day, BackgroundColor3 = Theme.white, Corner = 20 })
		local stroke = Ui.new("UIStroke", { Parent = card, Color = Theme.line, Thickness = 2 })
		Ui.title(card, "Jour " .. day, 20, { Size = UDim2.new(1, 0, 0, 28), Position = UDim2.fromOffset(0, 12), TextXAlignment = Enum.TextXAlignment.Center })
		Ui.tile(card, rewardIcon(rewards), if day == 7 then Theme.gold else Theme.sky, { Size = UDim2.fromOffset(80, 80), Position = UDim2.new(0.5, 0, 0, 52), AnchorPoint = Vector2.new(0.5, 0) })
		local text = Ui.text(card, "", 15, { Size = UDim2.new(1, -12, 0, 58), Position = UDim2.fromOffset(6, 142), TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center })
		local done = Ui.chip(card, "Reçu", Theme.mint, { Size = UDim2.fromOffset(80, 26), Position = UDim2.new(0.5, 0, 1, -36), AnchorPoint = Vector2.new(0.5, 0), TextSize = 15 })
		days[day] = { card = card, stroke = stroke, text = text, done = done, rewards = rewards }
	end
	local claim = Ui.button(page, { text = "", icon = "gift", style = "gold", size = UDim2.fromOffset(420, 68), position = UDim2.new(0.5, 0, 0, 326), anchor = Vector2.new(0.5, 0), textSize = 24, iconSize = 32, onClick = function()
		Net.call("ClaimLogin")
	end })
	return function()
		local login = State.quests.login
		local today = (login.streak - 1) % #Quests.Login + 1
		for day, entry in ipairs(days) do
			local received = day < today or (day == today and login.claimed)
			entry.done.Visible = received
			entry.text.Text = RewardText.list(entry.rewards, State.stats.income)
			entry.stroke.Color = if day == today then Theme.gold else Theme.line
			entry.stroke.Thickness = if day == today then 5 else 2
			entry.card.BackgroundColor3 = if day == today and not login.claimed then Color3.fromHex("FFF6D8") else Theme.white
		end
		claim.setText(if login.claimed then "Reviens demain" else "Récupérer le jour " .. today)
		claim.setEnabled(not login.claimed)
	end
end

local function buildPlaytime(page)
	local title = Ui.title(page, "", 22, { Size = UDim2.fromOffset(900, 30) })
	local grid = Ui.frame(page, { Size = UDim2.fromOffset(960, 420), Position = UDim2.fromOffset(0, 42) })
	Ui.grid(grid, 312, 196, 12)
	local cards = {}
	for i, entry in ipairs(Quests.Playtime) do
		local card = Ui.frame(grid, { LayoutOrder = i, BackgroundColor3 = Theme.white, Corner = 22, Stroke = { Theme.line, 2 } })
		Ui.tile(card, rewardIcon(entry.reward), Theme.sky, { Size = UDim2.fromOffset(72, 72), Position = UDim2.fromOffset(16, 16) })
		Ui.title(card, math.floor(entry.seconds / 60) .. " minutes", 21, { Size = UDim2.fromOffset(200, 28), Position = UDim2.fromOffset(102, 16) })
		local text = Ui.text(card, "", 16, { Size = UDim2.fromOffset(200, 44), Position = UDim2.fromOffset(102, 46), TextWrapped = true, TextColor3 = Theme.inkSoft, TextYAlignment = Enum.TextYAlignment.Top })
		local set = Ui.bar(card, { Size = UDim2.fromOffset(280, 20), Position = UDim2.fromOffset(16, 102) }, Theme.sky)
		local button = Ui.button(card, { text = "", style = "gold", size = UDim2.fromOffset(280, 50), position = UDim2.fromOffset(16, 134), textSize = 19, onClick = function()
			Net.call("ClaimPlaytime", i)
		end })
		cards[i] = { text = text, set = set, button = button }
	end
	return function()
		local playtime = State.quests.playtime
		local seconds = playtime.seconds + math.max(0, State.now() - playtime.at)
		title.Text = "Temps de jeu aujourd'hui : " .. NumberFormat.time(seconds)
		for i, entry in ipairs(Quests.Playtime) do
			local card = cards[i]
			local claimed = playtime.claimed[tostring(i)]
			card.text.Text = RewardText.list(entry.reward, State.stats.income)
			card.set(seconds / entry.seconds, if seconds >= entry.seconds then "Prêt" else NumberFormat.time(entry.seconds - seconds))
			card.button.setText(if claimed then "Récupéré" elseif seconds >= entry.seconds then "Récupérer" else "Patience…")
			card.button.setEnabled(not claimed and seconds >= entry.seconds)
		end
	end
end

local function buildIndex(page)
	local rarityId = "Common"
	local side = Ui.frame(page, { Size = UDim2.fromOffset(180, 456) })
	Ui.list(side, 6)
	local buttons = {}
	local scroll = Ui.scroll(page, { Size = UDim2.fromOffset(764, 372), Position = UDim2.fromOffset(196, 0) })
	Ui.new("UIPadding", { Parent = scroll, PaddingTop = UDim.new(0, 3), PaddingLeft = UDim.new(0, 3), PaddingBottom = UDim.new(0, 8) })
	Ui.grid(scroll, 116, 150, 8)
	local footer = Ui.frame(page, { Size = UDim2.fromOffset(764, 76), Position = UDim2.fromOffset(196, 380), BackgroundColor3 = Theme.white, Corner = 20, Stroke = { Theme.line, 2 } })
	local set = Ui.bar(footer, { Size = UDim2.fromOffset(500, 24), Position = UDim2.fromOffset(16, 10), TextSize = 15 }, Theme.mint)
	local rewardText = Ui.text(footer, "", 15, { Size = UDim2.fromOffset(510, 24), Position = UDim2.fromOffset(16, 42), TextColor3 = Theme.inkSoft })
	local claim = Ui.button(footer, { text = "", style = "gold", size = UDim2.fromOffset(212, 54), position = UDim2.new(1, -12, 0.5, 0), anchor = Vector2.new(1, 0.5), textSize = 19, onClick = function()
		Net.call("ClaimCollection", rarityId)
	end })
	local signature
	local function paint()
		local pool, found = Creatures.ByRarity[rarityId], 0
		local keys = { rarityId }
		for _, def in ipairs(Creatures.List) do
			if def.rarity == rarityId and State.index.found[def.id] then
				table.insert(keys, def.id)
				if not def.fusionOnly then
					found += 1
				end
			end
		end
		local new = table.concat(keys, ",")
		if new ~= signature then
			signature = new
			Ui.clear(scroll)
			for _, def in ipairs(Creatures.List) do
				if def.rarity == rarityId then
					local seen = State.index.found[def.id]
					local rarity = Rarities.ById[rarityId]
					local card = Ui.frame(scroll, { LayoutOrder = def.order, BackgroundColor3 = if seen then rarity.color:Lerp(Theme.white, 0.7) else Theme.cloud, Corner = 16, Stroke = { if seen then rarity.color else Theme.line, 2 } })
					if seen then
						Preview.creature(card, def.id, "Normal", { Size = UDim2.fromOffset(108, 92), Position = UDim2.fromOffset(4, 4) })
						local count = 0
						for _ in pairs(seen) do
							count += 1
						end
						Ui.text(card, count .. "/" .. #Variants.List .. " variantes", 13, { Size = UDim2.new(1, 0, 0, 18), Position = UDim2.fromOffset(0, 126), TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = Theme.inkSoft })
					else
						Ui.icon(card, if def.fusionOnly then "fusion" else "lock", { Size = UDim2.fromOffset(44, 44), Position = UDim2.new(0.5, 0, 0, 30), AnchorPoint = Vector2.new(0.5, 0), main = Theme.gray, shade = Theme.cloud, accent = Theme.grayDark })
					end
					Ui.title(card, if seen then def.name elseif def.fusionOnly then "Recette secrète" else "Inconnue", 14, { Size = UDim2.new(1, -8, 0, 22), Position = UDim2.fromOffset(4, 102), TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = if seen then Theme.ink else Theme.inkSoft })
				end
			end
		end
		local claimed = State.index.claimed[rarityId]
		set(found / #pool, found .. " / " .. #pool .. " créatures trouvées")
		rewardText.Text = RewardText.list(Quests.CollectionRewards[rarityId], State.stats.income) .. " et +" .. Quests.CollectionBonusPercent .. " % de revenus pour toujours"
		claim.setText(if claimed then "Collection finie" elseif found >= #pool then "Récupérer" else "Incomplète")
		claim.setEnabled(not claimed and found >= #pool)
		for id, button in pairs(buttons) do
			button.setStyle(if id == rarityId then "sky" else "light")
		end
	end
	for i, rarity in ipairs(Rarities.List) do
		buttons[rarity.id] = Ui.button(side, { text = rarity.name, style = "light", size = UDim2.new(1, 0, 0, 51), textSize = 18, order = i, onClick = function()
			rarityId = rarity.id
			scroll.CanvasPosition = Vector2.zero
			paint()
		end })
	end
	return paint
end

return {
	id = "Rewards",
	title = "Récompenses",
	icon = "gift",
	color = Theme.pink,
	build = function(body)
		local builders = { login = buildLogin, playtime = buildPlaytime, index = buildIndex }
		local pages, painters = {}, {}
		local current = "login"
		for id in pairs(builders) do
			pages[id] = Ui.frame(body, { Name = id, Size = UDim2.fromOffset(960, 458), Position = UDim2.fromOffset(0, 58), Visible = false })
		end
		local function show(id)
			current = id
			for name, page in pairs(pages) do
				page.Visible = name == id
			end
			painters[id] = painters[id] or builders[id](pages[id])
			painters[id]()
		end
		local select = Ui.tabs(body, { { id = "login", name = "Connexion" }, { id = "playtime", name = "Temps de jeu" }, { id = "index", name = "Collection" } }, { size = UDim2.fromOffset(700, 48), width = 168, style = "pink", onSelect = show })
		select(current, true)
		return {
			open = function(options)
				select(options.Tab or current)
			end,
			refresh = function(changed)
				if painters[current] and changed and (changed.quests or changed.index or changed.stats) then
					painters[current]()
				end
			end,
		}
	end,
}
