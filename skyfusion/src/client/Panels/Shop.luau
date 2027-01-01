-- Boutique : Lucky Blocks, marché aux créatures, Power Shop et codes promo.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local LuckyBlocks = require(Shared.Config.LuckyBlocks)
local PowerShop = require(Shared.Config.PowerShop)
local Rarities = require(Shared.Config.Rarities)
local Variants = require(Shared.Config.Variants)
local GameConfig = require(Shared.Config.GameConfig)
local Formulas = require(Shared.Util.Formulas)
local NumberFormat = require(Shared.Util.NumberFormat)
local Lib = script.Parent.Parent.Lib
local Ui = require(Lib.Ui)
local State = require(Lib.State)
local Net = require(Lib.Net)
local Preview = require(Lib.Preview)
local Effects = require(Lib.Effects)
local CreatureCard = require(Lib.CreatureCard)
local CodesPage = require(Lib.CodesPage)
local Theme = Ui.Theme

-- ===== Lucky Blocks : une liste simple à gauche, le bloc choisi à droite =====
local function buildBlocks(page)
	local selected = "Common"
	local left = Ui.frame(page, { Size = UDim2.fromOffset(520, 452), Position = UDim2.fromOffset(2, 2) })
	Ui.list(left, 6)
	local cards = {}
	local right = Ui.frame(page, { Name = "Detail", Size = UDim2.fromOffset(418, 452), Position = UDim2.fromOffset(538, 2), BackgroundColor3 = Theme.card, Corner = 20, Stroke = { Theme.line, 2 } })
	local view
	local name = Ui.title(right, "", 27, { Size = UDim2.fromOffset(226, 34), Position = UDim2.fromOffset(176, 20) })
	local price = Ui.title(right, "", 24, { Size = UDim2.fromOffset(226, 28), Position = UDim2.fromOffset(176, 56), TextColor3 = Theme.mintDark })
	local info = Ui.text(right, "", 16, { Size = UDim2.fromOffset(226, 42), Position = UDim2.fromOffset(176, 90), TextColor3 = Theme.pinkDark, TextWrapped = true })
	Ui.title(right, "Tu peux avoir", 19, { Size = UDim2.fromOffset(220, 22), Position = UDim2.fromOffset(20, 166) })
	local luck = Ui.text(right, "", 15, { Size = UDim2.fromOffset(150, 22), Position = UDim2.new(1, -20, 0, 168), AnchorPoint = Vector2.new(1, 0), TextXAlignment = Enum.TextXAlignment.Right, TextColor3 = Theme.inkSoft })
	local rows = Ui.frame(right, { Size = UDim2.fromOffset(378, 124), Position = UDim2.fromOffset(20, 194) })
	Ui.list(rows, 3)
	local variants = Ui.text(right, "", 14, { Size = UDim2.fromOffset(378, 50), Position = UDim2.fromOffset(20, 320), TextWrapped = true, TextColor3 = Theme.inkSoft })

	local function open(amount)
		local block = selected
		local ok, result = Net.call("OpenBlock", block, amount)
		if ok then
			Effects.openBlocks(block, result.results, { again = function()
				open(amount)
			end })
		end
	end
	local one = Ui.button(right, { text = "Ouvrir x1", style = "mint", size = UDim2.fromOffset(184, 62), position = UDim2.fromOffset(20, 374), textSize = 24, onClick = function()
		open(1)
	end })
	local three = Ui.button(right, { text = "Ouvrir x3", style = "gold", size = UDim2.fromOffset(184, 62), position = UDim2.fromOffset(214, 374), textSize = 24, onClick = function()
		open(3)
	end })

	local function detail()
		local block = LuckyBlocks.ById[selected]
		if view then
			view:Destroy()
		end
		view = Preview.block(right, selected, { Size = UDim2.fromOffset(156, 156), Position = UDim2.fromOffset(12, 6) }, true)
		name.Text = Rarities.ById[block.id].name
		price.Text = NumberFormat.money(block.price)
		Ui.clear(rows)
		for i, entry in ipairs(Formulas.blockOdds(block, State.stats.luck)) do
			local rarity = Rarities.ById[entry.rarity]
			local row = Ui.frame(rows, { Size = UDim2.new(1, 0, 0, 27), LayoutOrder = i })
			Ui.frame(row, { Size = UDim2.fromOffset(18, 18), Position = UDim2.fromOffset(0, 4), BackgroundColor3 = rarity.color, Corner = 8, Stroke = { Theme.ink, 2 } })
			Ui.text(row, rarity.name, 19, { Size = UDim2.fromOffset(200, 27), Position = UDim2.fromOffset(30, 0) })
			Ui.text(row, NumberFormat.percent(entry.chance), 19, { Size = UDim2.fromOffset(120, 27), Position = UDim2.new(1, 0, 0, 0), AnchorPoint = Vector2.new(1, 0), TextXAlignment = Enum.TextXAlignment.Right })
		end
		local parts = {}
		for _, entry in ipairs(Formulas.variantOdds(State.stats.luck)) do
			if entry.variant ~= "Normal" then
				table.insert(parts, Variants.ById[entry.variant].name .. " " .. NumberFormat.percent(entry.chance))
			end
		end
		variants.Text = "Versions spéciales : " .. table.concat(parts, ", ")
	end

	local function status()
		local block = LuckyBlocks.ById[selected]
		local free = State.blocks[selected] or 0
		local unlocked = State.stats.rebirths >= block.rebirth
		luck.Text = "Ta chance : x" .. string.format("%.2f", State.stats.luck):gsub("%.", ",")
		info.Text = if free > 0 then free .. " gratuit(s) à ouvrir !"
			elseif not unlocked then "Il te faut le Rebirth " .. block.rebirth
			else ""
		for amount, button in pairs({ [1] = one, [3] = three }) do
			local paid = math.max(0, amount - free)
			button.setEnabled(paid == 0 or (unlocked and State.stats.money >= paid * block.price))
		end
		for id, card in pairs(cards) do
			card.root.BackgroundColor3 = if id == selected then Theme.cloud else Theme.card
			card.stroke.Thickness = if id == selected then 4 else 2
			local tokens = State.blocks[id] or 0
			local locked = State.stats.rebirths < LuckyBlocks.ById[id].rebirth
			card.note.Text = if tokens > 0 then tokens .. " gratuit(s)" elseif locked then "Rebirth " .. LuckyBlocks.ById[id].rebirth else ""
			card.note.TextColor3 = if tokens > 0 then Theme.pink else Theme.inkMute
		end
	end

	local function select(id)
		if LuckyBlocks.ById[id] then
			selected = id
			detail()
			status()
		end
	end
	for i, block in ipairs(LuckyBlocks.List) do
		local rarity = Rarities.ById[block.id]
		local card = Ui.frame(left, { Name = block.id, Size = UDim2.new(1, 0, 0, 51), LayoutOrder = i, BackgroundColor3 = Theme.card, Corner = 14 })
		local stroke = Ui.new("UIStroke", { Parent = card, Thickness = 2, Color = Theme.line })
		Ui.frame(card, { Size = UDim2.fromOffset(8, 51), BackgroundColor3 = rarity.color, Corner = 8 })
		Preview.block(card, block.id, { Size = UDim2.fromOffset(54, 54), Position = UDim2.fromOffset(14, -2), ZIndex = 2 })
		Ui.title(card, rarity.name, 22, { Size = UDim2.fromOffset(160, 51), Position = UDim2.fromOffset(80, 0) })
		local note = Ui.text(card, "", 16, { Size = UDim2.fromOffset(120, 51), Position = UDim2.fromOffset(242, 0) })
		Ui.title(card, NumberFormat.money(block.price), 22, { Size = UDim2.fromOffset(150, 51), Position = UDim2.new(1, -14, 0, 0), AnchorPoint = Vector2.new(1, 0), TextXAlignment = Enum.TextXAlignment.Right, TextColor3 = Theme.mintDark })
		cards[block.id] = { root = card, stroke = stroke, note = note }
		Ui.hit(card, function()
			select(block.id)
		end)
	end
	local lastLuck
	return {
		select = select,
		refresh = function(changed)
			if changed == nil or lastLuck ~= State.stats.luck then
				lastLuck = State.stats.luck
				detail()
			end
			status()
		end,
	}
end

-- ===== Marché =====
local function buildMarket(page)
	local timer = Ui.title(page, "", 22, { Size = UDim2.fromOffset(600, 34) })
	local list = Ui.frame(page, { Size = UDim2.fromOffset(960, 390), Position = UDim2.fromOffset(3, 50) })
	Ui.grid(list, 149, 390, 12)
	local market
	local slots = {}
	local loading = false
	local load
	for i = 1, GameConfig.MarketSize do
		local box = Ui.frame(list, { LayoutOrder = i })
		local holder = Ui.frame(box, { Size = UDim2.fromOffset(150, 240) })
		local card = CreatureCard.new(holder, 1)
		card.root.Size = UDim2.fromScale(1, 1)
		local rarity = Ui.chip(box, "", Theme.sky, { Size = UDim2.fromOffset(150, 26), Position = UDim2.fromOffset(0, 250), TextSize = 16 })
		local buy = Ui.button(box, { text = "", style = "mint", size = UDim2.fromOffset(150, 58), position = UDim2.fromOffset(0, 286), textSize = 20, onClick = function()
			if market then
				local ok, result = Net.call("BuyMarket", market.epoch, i)
				if ok then
					market = result
				end
				load(not ok)
			end
		end })
		slots[i] = { card = card, rarity = rarity, buy = buy }
	end
	local function paint()
		if not market then
			return
		end
		local Creatures = require(Shared.Config.Creatures)
		for i, offer in ipairs(market.stock) do
			local slot = slots[i]
			local rarity = Rarities.ById[Creatures.ById[offer.id].rarity]
			slot.card.set({ id = offer.id, variant = offer.variant, level = 1 })
			slot.rarity.Text = rarity.name
			slot.rarity.BackgroundColor3 = rarity.color
			slot.buy.setText(if offer.sold then "Acheté" else NumberFormat.money(offer.price))
			slot.buy.setEnabled(not offer.sold and State.stats.money >= offer.price)
		end
	end
	function load(force)
		if loading then
			return
		end
		if force or not market or State.now() >= market.endsAt then
			loading = true
			local ok, result = Net.quiet("GetMarket")
			loading = false
			if ok then
				market = result
			end
		end
		paint()
	end
	return {
		refresh = function()
			load(false)
			if market then
				timer.Text = "Nouveau stock dans " .. NumberFormat.time(market.endsAt - State.now())
			end
		end,
	}
end

-- ===== Power Shop =====
local function effectText(item, level)
	if item.effect == "extractor" then
		return NumberFormat.short(PowerShop.extractorPower(level)) .. " force/s"
	elseif item.effect == "percent" then
		return (if item.id == "fusionSpeed" then "-" else "+") .. item.step * level .. " %"
	end
	return ""
end

local function buildPower(page)
	local category = "upgrade"
	local scroll = Ui.scroll(page, { Size = UDim2.fromOffset(960, 400), Position = UDim2.fromOffset(0, 56) })
	Ui.list(scroll, 8)
	Ui.new("UIPadding", { Parent = scroll, PaddingTop = UDim.new(0, 3), PaddingLeft = UDim.new(0, 3), PaddingBottom = UDim.new(0, 8) })
	local rows = {}
	local colors = { upgrade = Theme.sky, machine = Theme.orange, equipment = Theme.violet, permanent = Theme.mint }
	local function status()
		for _, row in ipairs(rows) do
			local item = row.item
			local locked = item.rebirth and State.stats.rebirths < item.rebirth
			if item.kind == "upgrade" then
				local level = State.shop.upgrades[item.id] or 0
				local price = PowerShop.price(item, level)
				local full = level >= item.max
				row.stat.Text = "Niveau " .. level .. "/" .. item.max .. "   " .. effectText(item, level) .. (if full then "" else "  >  " .. effectText(item, level + 1))
				row.button.setText(if full then "Maximum" else NumberFormat.money(price))
				row.button.setEnabled(not full and State.stats.money >= price)
			else
				local owned = State.shop.items[item.id]
				if item.kind == "machine" then
					row.stat.Text = "+" .. NumberFormat.money(item.income) .. "/s avant multiplicateurs"
				elseif item.kind == "equipment" then
					row.stat.Text = "+" .. NumberFormat.short(item.power) .. " force, +" .. item.percent .. " % de force totale"
				else
					row.stat.Text = "Avantage définitif"
				end
				if owned and item.kind == "equipment" then
					local worn = State.shop.equipment[item.slot] == item.id
					row.button.setText(if worn then "Retirer" else "Équiper")
					row.button.setEnabled(true, if worn then "light" else "violet")
				elseif owned then
					row.button.setText("Possédé")
					row.button.setEnabled(false)
				elseif locked then
					row.button.setText("Rebirth " .. item.rebirth)
					row.button.setEnabled(false)
				else
					row.button.setText(NumberFormat.money(item.price))
					row.button.setEnabled(State.stats.money >= item.price, "mint")
				end
			end
		end
	end
	local function build()
		Ui.clear(scroll)
		rows = {}
		for i, item in ipairs(PowerShop.List) do
			if item.kind == category then
				local card = Ui.frame(scroll, { Name = item.id, Size = UDim2.new(1, -24, 0, 76), LayoutOrder = i, BackgroundColor3 = Theme.card, Corner = 16, Stroke = { Theme.line, 2 } })
				Ui.tile(card, item.icon, item.color or colors[item.kind], { Size = UDim2.fromOffset(56, 56), Position = UDim2.fromOffset(12, 10) })
				Ui.title(card, item.name, 22, { Size = UDim2.fromOffset(330, 28), Position = UDim2.fromOffset(84, 9) })
				Ui.text(card, item.desc, 14, { Size = UDim2.fromOffset(336, 32), Position = UDim2.fromOffset(84, 38), TextColor3 = Theme.inkSoft, TextWrapped = true, TextYAlignment = Enum.TextYAlignment.Top })
				local stat = Ui.text(card, "", 16, { Size = UDim2.fromOffset(330, 76), Position = UDim2.fromOffset(426, 0), TextWrapped = true, TextColor3 = Theme.skyDark })
				local button = Ui.button(card, { text = "", style = "mint", size = UDim2.fromOffset(152, 52), position = UDim2.new(1, -12, 0, 12), anchor = Vector2.new(1, 0), textSize = 20, onClick = function()
					if item.kind == "equipment" and State.shop.items[item.id] then
						Net.call("ToggleEquip", item.id)
					else
						Net.call("BuyItem", item.id)
					end
				end })
				table.insert(rows, { item = item, stat = stat, button = button })
			end
		end
		status()
	end
	local select = Ui.tabs(page, PowerShop.Categories, { size = UDim2.fromOffset(700, 44), width = 158, textSize = 17, style = "sky", onSelect = function(id)
		category = id
		scroll.CanvasPosition = Vector2.zero
		build()
	end })
	select("upgrade", true)
	build()
	return { refresh = status }
end

return {
	id = "Shop",
	title = "Boutique",
	icon = "shop",
	color = Theme.pink,
	build = function(body)
		local pages, controllers = {}, {}
		local current = "Blocks"
		local builders = { Blocks = buildBlocks, Market = buildMarket, Power = buildPower, Codes = CodesPage }
		for id in pairs(builders) do
			pages[id] = Ui.frame(body, { Name = id, Size = UDim2.fromOffset(960, 458), Position = UDim2.fromOffset(0, 58), Visible = false })
		end
		local function show(id)
			current = id
			for name, page in pairs(pages) do
				page.Visible = name == id
			end
			if not controllers[id] then
				controllers[id] = builders[id](pages[id])
			end
			controllers[id].refresh(nil)
		end
		local select = Ui.tabs(body, { { id = "Blocks", name = "Lucky Blocks" }, { id = "Market", name = "Marché" }, { id = "Power", name = "Power Shop" }, { id = "Codes", name = "Codes" } }, { size = UDim2.fromOffset(760, 48), width = 178, textSize = 21, style = "orange", onSelect = show })
		select(current, true)
		return {
			open = function(options)
				select(options.Tab or current)
				if options.Focus and controllers.Blocks then
					controllers.Blocks.select(options.Focus)
				end
			end,
			refresh = function(changed)
				if controllers[current] and changed then
					controllers[current].refresh(changed)
				end
			end,
		}
	end,
}
