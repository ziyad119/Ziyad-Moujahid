-- Grille paginée des créatures possédées, avec tri et filtre. Utilisée par Créatures et Fusion.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Creatures = require(Shared.Config.Creatures)
local Rarities = require(Shared.Config.Rarities)
local Formulas = require(Shared.Util.Formulas)
local Ui = require(script.Parent.Ui)
local State = require(script.Parent.State)
local CreatureCard = require(script.Parent.CreatureCard)
local Theme = Ui.Theme

local Inventory = {}

local sorts = {
	{ id = "income", name = "Revenus" },
	{ id = "rarity", name = "Rareté" },
	{ id = "level", name = "Niveau" },
	{ id = "name", name = "Nom" },
}

-- options : width, columns, rows, cell (Vector2), isSelected(uid), onPick(uid), accept(item)
function Inventory.new(parent, options)
	local sortIndex, filterIndex, page = 1, 0, 1
	local total, pages = 0, 1
	local perPage = options.columns * options.rows
	local root = Ui.frame(parent, { Name = "Inventory", Size = UDim2.fromOffset(options.width, 46 + options.rows * (options.cell.Y + 8) + 4), Position = options.position or UDim2.new() })
	local bar = Ui.frame(root, { Size = UDim2.new(1, 0, 0, 40) })
	local grid = Ui.frame(root, { Size = UDim2.new(1, 0, 1, -46), Position = UDim2.fromOffset(0, 48) })
	Ui.grid(grid, options.cell.X, options.cell.Y, 8)
	local visible = {}
	local cards = {}
	local empty = Ui.text(root, "Aucune créature ici. Ouvre un Lucky Block à la boutique !", 18, { Size = UDim2.new(1, -40, 0, 60), Position = UDim2.fromOffset(20, 120), TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = Theme.inkSoft })
	local controller = {}
	for i = 1, perPage do
		cards[i] = CreatureCard.new(grid, i, function()
			if visible[i] then
				options.onPick(visible[i])
			end
		end)
	end

	local sortButton, filterButton, pageLabel
	sortButton = Ui.button(bar, { text = "Tri : Revenus", style = "light", size = UDim2.fromOffset(142, 40), textSize = 15, onClick = function()
		sortIndex = sortIndex % #sorts + 1
		sortButton.setText("Tri : " .. sorts[sortIndex].name)
		controller.refresh()
	end })
	filterButton = Ui.button(bar, { text = "Toutes", style = "light", size = UDim2.fromOffset(124, 40), position = UDim2.fromOffset(150, 0), textSize = 15, onClick = function()
		filterIndex = (filterIndex + 1) % (#Rarities.List + 1)
		page = 1
		filterButton.setText(if filterIndex == 0 then "Toutes" else Rarities.List[filterIndex].name)
		controller.refresh()
	end })
	Ui.button(bar, { icon = "left", iconSize = 20, style = "light", size = UDim2.fromOffset(44, 40), position = UDim2.new(1, -142, 0, 0), onClick = function()
		page = if page > 1 then page - 1 else pages
		controller.refresh()
	end })
	pageLabel = Ui.title(bar, "1/1", 17, { Size = UDim2.fromOffset(54, 36), Position = UDim2.new(1, -98, 0, 0), TextXAlignment = Enum.TextXAlignment.Center })
	Ui.button(bar, { icon = "right", iconSize = 20, style = "light", size = UDim2.fromOffset(44, 40), position = UDim2.new(1, -44, 0, 0), onClick = function()
		page = if page < pages then page + 1 else 1
		controller.refresh()
	end })

	function controller.refresh()
		local placed = {}
		for slot, uid in pairs(State.slots) do
			placed[uid] = slot
		end
		local list = {}
		for uid, item in pairs(State.creatures) do
			local def = Creatures.ById[item.id]
			if def and (filterIndex == 0 or Rarities.List[filterIndex].id == def.rarity) and (not options.accept or options.accept(uid, item)) then
				table.insert(list, { uid = uid, item = item, income = Formulas.creatureIncome(item), rarity = Rarities.Index[def.rarity], name = def.name })
			end
		end
		local key = sorts[sortIndex].id
		table.sort(list, function(a, b)
			if key == "name" and a.name ~= b.name then
				return a.name < b.name
			elseif key == "level" and a.item.level ~= b.item.level then
				return a.item.level > b.item.level
			elseif key == "rarity" and a.rarity ~= b.rarity then
				return a.rarity > b.rarity
			elseif a.income ~= b.income then
				return a.income > b.income
			end
			return a.uid < b.uid
		end)
		total = #list
		pages = math.max(1, math.ceil(total / perPage))
		page = math.clamp(page, 1, pages)
		pageLabel.Text = page .. "/" .. pages
		empty.Visible = total == 0
		for i = 1, perPage do
			local entry = list[(page - 1) * perPage + i]
			visible[i] = entry and entry.uid
			cards[i].set(entry and entry.item, entry and { placed = placed[entry.uid] ~= nil, selected = options.isSelected(entry.uid) })
		end
	end
	return controller
end

return Inventory
