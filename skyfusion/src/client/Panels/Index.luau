-- Index : toutes les créatures du jeu, celles qu'on a trouvées et celles qu'il reste à trouver.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Quests = require(Shared.Config.Quests)
local Boss = require(Shared.Config.Boss)
local Creatures = require(Shared.Config.Creatures)
local Rarities = require(Shared.Config.Rarities)
local Variants = require(Shared.Config.Variants)
local LuckyBlocks = require(Shared.Config.LuckyBlocks)
local RewardText = require(Shared.Util.RewardText)
local NumberFormat = require(Shared.Util.NumberFormat)
local Lib = script.Parent.Parent.Lib
local Ui = require(Lib.Ui)
local State = require(Lib.State)
local Net = require(Lib.Net)
local Preview = require(Lib.Preview)
local Theme = Ui.Theme

-- Où trouver une créature, en quelques mots.
local function origin(def)
	if def.source == "fusion" then
		return "Recette secrète au labo"
	elseif def.source == "boss" then
		return "Battre " .. Boss.name .. " (" .. NumberFormat.percent(Boss.chances.creature) .. ")"
	end
	local names = {}
	for _, block in ipairs(LuckyBlocks.List) do
		if block.odds[def.rarity] then
			table.insert(names, Rarities.ById[block.id].name)
		end
	end
	return "Blocs : " .. table.concat(names, ", ")
end

return {
	id = "Index",
	title = "Index",
	icon = "book",
	color = Color3.fromHex("18B87A"),
	build = function(body)
		local filter, selected = "Common", nil
		local paint

		local side = Ui.frame(body, { Name = "Filters", Size = UDim2.fromOffset(164, 516), Position = UDim2.fromOffset(2, 2) })
		Ui.list(side, 8)
		local buttons = {}
		local entries = { { id = "Brainrots", name = "Brainrots" } }
		for _, rarity in ipairs(Rarities.List) do
			table.insert(entries, rarity)
		end
		for i, entry in ipairs(entries) do
			buttons[entry.id] = Ui.button(side, { text = entry.name, style = "light", size = UDim2.new(1, 0, 0, 49), textSize = 19, order = i, onClick = function()
				filter, selected = entry.id, nil
				paint()
			end })
		end

		local total = Ui.title(body, "", 26, { Size = UDim2.fromOffset(480, 32), Position = UDim2.fromOffset(186, 0), TextColor3 = Theme.white })
		local scroll = Ui.scroll(body, { Name = "Grid", Size = UDim2.fromOffset(486, 388), Position = UDim2.fromOffset(182, 36) })
		Ui.new("UIPadding", { Parent = scroll, PaddingTop = UDim.new(0, 5), PaddingLeft = UDim.new(0, 5), PaddingBottom = UDim.new(0, 8) })
		Ui.grid(scroll, 108, 128, 9)

		local footer = Ui.frame(body, { Name = "Collection", Size = UDim2.fromOffset(484, 82), Position = UDim2.fromOffset(184, 432), BackgroundColor3 = Theme.white, Corner = 18, Stroke = { Theme.line, 3 } })
		local setBar = Ui.bar(footer, { Size = UDim2.fromOffset(290, 26), Position = UDim2.fromOffset(14, 12), TextSize = 17 }, Theme.mint)
		local rewardText = Ui.text(footer, "", 13, { Size = UDim2.fromOffset(296, 34), Position = UDim2.fromOffset(14, 43), TextWrapped = true })
		local claim = Ui.button(footer, { text = "", style = "gold", size = UDim2.fromOffset(154, 56), position = UDim2.new(1, -12, 0.5, 0), anchor = Vector2.new(1, 0.5), textSize = 18, onClick = function()
			Net.call("ClaimCollection", filter)
		end })

		local detail = Ui.frame(body, { Name = "Detail", Size = UDim2.fromOffset(270, 510), Position = UDim2.fromOffset(686, 3), BackgroundColor3 = Theme.white, Corner = 22, Stroke = { Theme.line, 3 } })
		local plate = Ui.frame(detail, { Size = UDim2.new(1, 0, 0, 210), Corner = 22, BackgroundColor3 = Theme.sky })
		local name = Ui.title(detail, "", 25, { Size = UDim2.new(1, -12, 0, 34), Position = UDim2.fromOffset(6, 192), TextColor3 = Theme.white, TextXAlignment = Enum.TextXAlignment.Center, ZIndex = 5 })
		local rarityText = Ui.title(detail, "", 20, { Size = UDim2.new(1, -12, 0, 26), Position = UDim2.fromOffset(6, 230), TextXAlignment = Enum.TextXAlignment.Center })
		local stats = Ui.title(detail, "", 18, { Size = UDim2.new(1, -12, 0, 24), Position = UDim2.fromOffset(6, 258), TextXAlignment = Enum.TextXAlignment.Center })
		local from = Ui.text(detail, "", 15, { Size = UDim2.new(1, -24, 0, 56), Position = UDim2.fromOffset(12, 284), TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = Theme.inkSoft })
		local chips = Ui.frame(detail, { Size = UDim2.fromOffset(244, 150), Position = UDim2.fromOffset(13, 350) })
		Ui.grid(chips, 118, 31, 8)
		local view

		local function paintDetail()
			local def = Creatures.ById[selected]
			local seen = State.index.found[selected]
			local rarity = Rarities.ById[def.rarity]
			if view then
				view:Destroy()
			end
			view = Preview.creature(detail, selected, if seen and seen.Boss then "Boss" else "Normal", { Size = UDim2.fromOffset(250, 186), Position = UDim2.fromOffset(10, 6), ZIndex = 3 }, true)
			view.ImageColor3 = if seen then Theme.white else Color3.new(0, 0, 0)
			plate.BackgroundColor3 = rarity.color
			name.Text = if seen then def.name else "???"
			rarityText.Text = rarity.name
			rarityText.TextColor3 = Theme.readable(rarity.color)
			stats.Text = if seen then NumberFormat.money(def.income) .. "/s" else "Pas encore trouvé"
			from.Text = origin(def)
			Ui.clear(chips)
			for i, variant in ipairs(Variants.List) do
				if variant.id ~= "Boss" or def.source == "boss" then
					local has = seen and seen[variant.id]
					Ui.chip(chips, variant.name, if has then variant.color else Theme.grayDark, { LayoutOrder = i, TextSize = 15, TextColor3 = if has and variant.id ~= "Shadow" and variant.id ~= "Cosmic" and variant.id ~= "Boss" then Theme.ink else Theme.white })
				end
			end
		end

		function paint()
			Ui.clear(scroll)
			scroll.CanvasPosition = Vector2.zero
			local found, all, here, hereFound = 0, 0, 0, 0
			for _, def in ipairs(Creatures.List) do
				local seen = State.index.found[def.id]
				all += 1
				found += if seen then 1 else 0
				if def.rarity == filter or (filter == "Brainrots" and def.brainrot) then
					selected = selected or def.id
					if def.source == "block" then
						here += 1
						hereFound += if seen then 1 else 0
					end
					local rarity = Rarities.ById[def.rarity]
					local card = Ui.frame(scroll, { Name = def.id, LayoutOrder = def.order, BackgroundColor3 = if seen then rarity.color else Theme.grayDark, Corner = 16, Stroke = { Theme.line, 3 } })
					local picture = Preview.creature(card, def.id, "Normal", { Size = UDim2.fromOffset(104, 92), Position = UDim2.fromOffset(2, 4) })
					picture.ImageColor3 = if seen then Theme.white else Color3.new(0, 0, 0)
					Ui.title(card, if seen then def.short else "???", 15, { Size = UDim2.new(1, -6, 0, 24), Position = UDim2.new(0, 3, 1, -28), TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = Theme.white })
					Ui.hit(card, function()
						selected = def.id
						paintDetail()
					end)
				end
			end
			total.Text = found .. "/" .. all .. " trouvées"
			for id, button in pairs(buttons) do
				button.setStyle(if id == filter then (if id == "Brainrots" then "orange" else "mint") else "light")
			end
			setBar(hereFound / math.max(1, here), hereFound .. "/" .. here)
			local reward = Quests.CollectionRewards[filter]
			claim.root.Visible = reward ~= nil
			if reward then
				local claimed = State.index.claimed[filter]
				rewardText.Text = RewardText.list(reward, State.stats.income) .. " + " .. Quests.CollectionBonusPercent .. " % d'argent à vie"
				claim.setText(if claimed then "Fini !" else "Récupérer")
				claim.setEnabled(not claimed and hereFound >= here)
			else
				rewardText.Text = "Avec des jambes et des baskets !"
			end
			paintDetail()
		end
		return {
			open = function(options)
				if options.Tab and buttons[options.Tab] then
					filter, selected = options.Tab, nil
					paint()
				end
			end,
			refresh = function(changed)
				if changed == nil or changed.index then
					paint()
				end
			end,
		}
	end,
}
