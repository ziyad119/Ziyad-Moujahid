-- Créatures : inventaire, placement dans la base, niveaux, vente.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Creatures = require(Shared.Config.Creatures)
local Rarities = require(Shared.Config.Rarities)
local Variants = require(Shared.Config.Variants)
local Rebirths = require(Shared.Config.Rebirths)
local GameConfig = require(Shared.Config.GameConfig)
local Formulas = require(Shared.Util.Formulas)
local NumberFormat = require(Shared.Util.NumberFormat)
local Lib = script.Parent.Parent.Lib
local Ui = require(Lib.Ui)
local State = require(Lib.State)
local Net = require(Lib.Net)
local Preview = require(Lib.Preview)
local Inventory = require(Lib.Inventory)
local Theme = Ui.Theme

return {
	id = "Creatures",
	title = "Mes créatures",
	icon = "paw",
	color = Theme.sky,
	build = function(body)
		local selected, selling, armed = nil, false, false
		local marked = {}
		local inventory, refresh

		inventory = Inventory.new(body, {
			width = 616, columns = 5, rows = 2, cell = Vector2.new(116, 168),
			isSelected = function(uid)
				return if selling then marked[uid] == true else uid == selected
			end,
			onPick = function(uid)
				if selling then
					local item = State.creatures[uid]
					if item and not item.locked then
						marked[uid] = if marked[uid] then nil else true
					end
					armed = false
				else
					selected = uid
				end
				refresh()
			end,
		})

		-- Plan des 18 places.
		local slotBar = Ui.frame(body, { Name = "Slots", Size = UDim2.fromOffset(616, 108), Position = UDim2.fromOffset(0, 408), BackgroundColor3 = Theme.cloud, Corner = 18 })
		local slotTitle = Ui.title(slotBar, "", 16, { Size = UDim2.fromOffset(330, 24), Position = UDim2.fromOffset(14, 6) })
		Ui.button(slotBar, { text = "Placer les meilleures", style = "mint", size = UDim2.fromOffset(196, 32), position = UDim2.new(1, -8, 0, 5), anchor = Vector2.new(1, 0), textSize = 15, corner = 10, onClick = function()
			Net.call("PlaceBest")
		end })
		local slotGrid = Ui.frame(slotBar, { Size = UDim2.fromOffset(596, 62), Position = UDim2.fromOffset(12, 41) })
		Ui.grid(slotGrid, 62, 28, 4)
		local slots = {}
		for slot = 1, GameConfig.MaxSlots do
			local cell = Ui.new("TextButton", { Parent = slotGrid, Name = "Slot" .. slot, LayoutOrder = slot, AutoButtonColor = true, Text = tostring(slot), FontFace = Theme.strong, TextSize = 12, TextTruncate = Enum.TextTruncate.AtEnd, Corner = 8 })
			cell.Activated:Connect(function()
				local occupant = State.slots[tostring(slot)]
				-- Place occupée : montre sa créature. Place libre : y pose la créature choisie.
				if occupant then
					selling, selected = false, occupant
					refresh()
				elseif selected and not selling then
					Net.call("PlaceCreature", selected, slot)
				end
			end)
			slots[slot] = cell
		end

		-- Fiche de la créature choisie.
		local detail = Ui.frame(body, { Name = "Detail", Size = UDim2.fromOffset(328, 516), Position = UDim2.fromOffset(632, 0), BackgroundColor3 = Theme.white, Corner = 22, Stroke = { Theme.line, 2 } })
		local sheet = Ui.frame(detail, { Size = UDim2.fromScale(1, 1) })
		local stageBox = Ui.frame(sheet, { Size = UDim2.new(1, -20, 0, 186), Position = UDim2.fromOffset(10, 10), BackgroundColor3 = Theme.white, Corner = 16 })
		local stageGradient = Ui.new("UIGradient", { Parent = stageBox, Rotation = 90 })
		local view, viewKey
		local name = Ui.title(sheet, "", 24, { Size = UDim2.new(1, -20, 0, 28), Position = UDim2.fromOffset(10, 200), TextXAlignment = Enum.TextXAlignment.Center })
		local rarityChip = Ui.chip(sheet, "", Theme.sky, { Size = UDim2.fromOffset(190, 24), Position = UDim2.new(0.5, 0, 0, 231), AnchorPoint = Vector2.new(0.5, 0), TextSize = 15 })
		local function statLine(icon, color, y)
			Ui.tile(sheet, icon, color, { Size = UDim2.fromOffset(28, 28), Position = UDim2.fromOffset(16, y) })
			return Ui.text(sheet, "", 17, { Size = UDim2.new(1, -62, 0, 28), Position = UDim2.fromOffset(52, y), FontFace = Theme.strong })
		end
		local incomeLine = statLine("coin", Theme.mint, 264)
		local powerLine = statLine("power", Theme.sky, 296)
		local levelLine = statLine("star", Theme.violet, 328)
		local placeButton = Ui.button(sheet, { text = "Placer", style = "mint", size = UDim2.fromOffset(200, 48), position = UDim2.fromOffset(14, 364), textSize = 20, onClick = function()
			if selected then
				if State.slotOf(selected) then
					Net.call("UnplaceCreature", selected)
				else
					Net.call("PlaceCreature", selected, 0)
				end
			end
		end })
		local lockButton = Ui.button(sheet, { icon = "lock", style = "light", size = UDim2.fromOffset(92, 48), position = UDim2.fromOffset(222, 364), onClick = function()
			local item = selected and State.creatures[selected]
			if item then
				Net.call("LockCreature", selected, not item.locked)
			end
		end })
		local level1 = Ui.button(sheet, { text = "", style = "violet", size = UDim2.fromOffset(146, 50), position = UDim2.fromOffset(14, 414), textSize = 16, onClick = function()
			if selected then
				Net.call("LevelUp", selected, 1)
			end
		end })
		local level10 = Ui.button(sheet, { text = "", style = "violet", size = UDim2.fromOffset(146, 50), position = UDim2.fromOffset(168, 414), textSize = 16, onClick = function()
			if selected then
				Net.call("LevelUp", selected, 10)
			end
		end })
		local sellButton = Ui.button(sheet, { text = "", style = "light", size = UDim2.fromOffset(300, 42), position = UDim2.fromOffset(14, 467), textSize = 16, onClick = function()
			selling = true
			armed = false
			marked = {}
			local item = selected and State.creatures[selected]
			if item and not item.locked then
				marked[selected] = true
			end
			refresh()
		end })

		-- Mode vente, avec confirmation.
		local sale = Ui.frame(detail, { Size = UDim2.fromScale(1, 1), Visible = false })
		Ui.tile(sale, "coin", Theme.orange, { Size = UDim2.fromOffset(90, 90), Position = UDim2.new(0.5, 0, 0, 34), AnchorPoint = Vector2.new(0.5, 0) })
		Ui.title(sale, "Vendre des créatures", 23, { Size = UDim2.new(1, 0, 0, 30), Position = UDim2.fromOffset(0, 138), TextXAlignment = Enum.TextXAlignment.Center })
		local saleText = Ui.text(sale, "", 17, { Size = UDim2.new(1, -40, 0, 110), Position = UDim2.fromOffset(20, 176), TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = Theme.inkSoft, TextYAlignment = Enum.TextYAlignment.Top })
		Ui.button(sale, { text = "Choisir les communes rangées", style = "light", size = UDim2.fromOffset(300, 48), position = UDim2.fromOffset(14, 296), textSize = 16, onClick = function()
			local count = 0
			marked = {}
			for uid, item in pairs(State.creatures) do
				if count < 100 and Creatures.ById[item.id].rarity == "Common" and item.variant == "Normal" and not item.locked and not State.slotOf(uid) then
					marked[uid] = true
					count += 1
				end
			end
			armed = false
			refresh()
		end })
		local confirmSale = Ui.button(sale, { text = "Vendre", style = "orange", size = UDim2.fromOffset(300, 56), position = UDim2.fromOffset(14, 356), textSize = 20, onClick = function()
			if not armed then
				armed = true
				refresh()
				return
			end
			local list = {}
			for uid in pairs(marked) do
				table.insert(list, uid)
			end
			if Net.call("SellCreatures", list) then
				selling, selected = false, nil
			end
			armed = false
			marked = {}
			refresh()
		end })
		Ui.button(sale, { text = "Annuler", style = "light", size = UDim2.fromOffset(300, 50), position = UDim2.fromOffset(14, 424), textSize = 19, onClick = function()
			selling, armed = false, false
			marked = {}
			refresh()
		end })

		local function costOf(item, amount)
			local copy, total = { id = item.id, variant = item.variant, level = item.level }, 0
			for _ = 1, amount do
				if copy.level >= GameConfig.MaxCreatureLevel then
					break
				end
				total += Formulas.levelCost(copy)
				copy.level += 1
			end
			return total, copy.level - item.level
		end

		local function paintDetail()
			detail.Visible = selling or selected ~= nil
			sheet.Visible = not selling
			sale.Visible = selling
			if selling then
				local count, value = 0, 0
				for uid in pairs(marked) do
					local item = State.creatures[uid]
					if item then
						count += 1
						value += Formulas.sellValue(item)
					else
						marked[uid] = nil
					end
				end
				saleText.Text = if armed then "Ces " .. count .. " créature(s) disparaîtront définitivement. Appuie encore pour confirmer."
					else "Touche les cartes à vendre. Les créatures verrouillées sont protégées.\n\n" .. count .. " choisie(s) : " .. NumberFormat.money(value)
				confirmSale.setText(if armed then "Confirmer la vente" else "Vendre pour " .. NumberFormat.money(value))
				confirmSale.setEnabled(count > 0 and count <= 100, if armed then "pink" else "orange")
				return
			end
			local item = selected and State.creatures[selected]
			if not item then
				return
			end
			local def = Creatures.ById[item.id]
			local rarity = Rarities.ById[def.rarity]
			local key = item.id .. item.variant
			if viewKey ~= key then
				viewKey = key
				if view then
					view:Destroy()
				end
				view = Preview.creature(sheet, item.id, item.variant, { Size = UDim2.new(1, -20, 0, 186), Position = UDim2.fromOffset(10, 10), ZIndex = 3 }, true)
			end
			stageGradient.Color = ColorSequence.new(rarity.color:Lerp(Theme.white, 0.15), rarity.color:Lerp(Theme.white, 0.75))
			name.Text = def.name
			rarityChip.Text = if item.variant == "Normal" then rarity.name else rarity.name .. " · " .. Variants.ById[item.variant].name
			rarityChip.BackgroundColor3 = rarity.color
			rarityChip.TextColor3 = if rarity.id == "Secret" or rarity.id == "Epic" or rarity.id == "Mythic" then Theme.white else Theme.ink
			incomeLine.Text = NumberFormat.money(Formulas.creatureIncome(item)) .. " par seconde"
			powerLine.Text = NumberFormat.short(Formulas.creaturePower(item)) .. " de force"
			levelLine.Text = "Niveau " .. item.level .. " sur " .. GameConfig.MaxCreatureLevel
			local slot = State.slotOf(selected)
			placeButton.setText(if slot then "Retirer de la base" else "Placer dans la base")
			placeButton.label.TextSize = 17
			placeButton.setEnabled(true, if slot then "light" else "mint")
			lockButton.setStyle(if item.locked then "gold" else "light")
			sellButton.setText("Vendre (" .. NumberFormat.money(Formulas.sellValue(item)) .. ")")
			local cost1, gain1 = costOf(item, 1)
			local cost10, gain10 = costOf(item, 10)
			level1.setText(if gain1 == 0 then "Maximum" else "+1 · " .. NumberFormat.money(cost1))
			level1.setEnabled(gain1 > 0 and State.stats.money >= cost1)
			level10.setText(if gain10 == 0 then "Maximum" else "+" .. gain10 .. " · " .. NumberFormat.money(cost10))
			level10.setEnabled(gain10 > 1 and State.stats.money >= cost10)
		end

		local function paintSlots()
			local unlocked = State.unlockedSlots()
			local used = 0
			for slot, cell in ipairs(slots) do
				local uid = State.slots[tostring(slot)]
				local item = uid and State.creatures[uid]
				if item then
					used += 1
					local def = Creatures.ById[item.id]
					cell.Text = def.name
					cell.BackgroundColor3 = Rarities.ById[def.rarity].color
					cell.TextColor3 = if def.rarity == "Secret" or def.rarity == "Epic" or def.rarity == "Mythic" then Theme.white else Theme.ink
				elseif slot <= unlocked then
					cell.Text = "libre"
					cell.BackgroundColor3 = Theme.white
					cell.TextColor3 = Theme.inkSoft
				else
					cell.Text = "R" .. Rebirths.slotRequirement(slot)
					cell.BackgroundColor3 = Theme.gray
					cell.TextColor3 = Theme.ink
				end
			end
			slotTitle.Text = "Places : " .. used .. "/" .. unlocked .. "   Inventaire : " .. State.creatureCount() .. "/" .. GameConfig.MaxInventory
		end

		function refresh()
			if selected and not State.creatures[selected] then
				selected = nil
			end
			if not selected then
				-- Par défaut, la première créature placée.
				for slot = 1, GameConfig.MaxSlots do
					selected = selected or State.slots[tostring(slot)]
				end
				selected = selected or next(State.creatures)
			end
			inventory.refresh()
			paintSlots()
			paintDetail()
		end
		return {
			refresh = function(changed)
				if changed == nil or changed.creatures or changed.slots then
					refresh()
				elseif changed.stats then
					paintDetail()
				end
			end,
		}
	end,
}
