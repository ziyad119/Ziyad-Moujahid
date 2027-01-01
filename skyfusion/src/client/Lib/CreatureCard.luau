-- Carte de créature réutilisable (inventaire, fusion, marché, résultats).
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Creatures = require(Shared.Config.Creatures)
local Rarities = require(Shared.Config.Rarities)
local Variants = require(Shared.Config.Variants)
local Formulas = require(Shared.Util.Formulas)
local NumberFormat = require(Shared.Util.NumberFormat)
local Ui = require(script.Parent.Ui)
local Preview = require(script.Parent.Preview)
local Theme = Ui.Theme

local CreatureCard = {}

-- Crée une carte vide ; card.set(item, { placed, selected }) la remplit.
function CreatureCard.new(parent, order, onClick)
	local root = Ui.frame(parent, { Name = "CreatureCard", LayoutOrder = order, BackgroundColor3 = Theme.white, Corner = 16, Visible = false })
	local stroke = Ui.new("UIStroke", { Parent = root, Thickness = 3, Color = Theme.ink, ApplyStrokeMode = Enum.ApplyStrokeMode.Border })
	-- Bande foncée en bas pour le nom, comme une carte à collectionner.
	local plate = Ui.frame(root, { Size = UDim2.new(1, 0, 0, 42), Position = UDim2.fromScale(0, 1), AnchorPoint = Vector2.new(0, 1), BackgroundColor3 = Theme.ink, Corner = 16 })
	local name = Ui.title(root, "", 15, { Size = UDim2.new(1, -10, 0, 18), Position = UDim2.new(0, 5, 1, -38), TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = Theme.white, ZIndex = 4 })
	local income = Ui.text(root, "", 14, { Size = UDim2.new(1, -10, 0, 16), Position = UDim2.new(0, 5, 1, -20), TextXAlignment = Enum.TextXAlignment.Center, FontFace = Theme.strong, TextColor3 = Theme.cash, ZIndex = 4 })
	local level = Ui.chip(root, "", Theme.ink, { Size = UDim2.fromOffset(36, 19), Position = UDim2.fromOffset(5, 5), TextSize = 13, ZIndex = 5 })
	local variantChip = Ui.chip(root, "", Theme.gold, { Size = UDim2.fromOffset(53, 18), Position = UDim2.new(1, -5, 0, 5), AnchorPoint = Vector2.new(1, 0), TextSize = 11, ZIndex = 5 })
	local placed = Ui.tile(root, "home", Theme.mint, { Size = UDim2.fromOffset(22, 22), Position = UDim2.new(1, -5, 1, -42), AnchorPoint = Vector2.new(1, 1), ZIndex = 5 })
	local locked = Ui.tile(root, "lock", Theme.ink, { Size = UDim2.fromOffset(22, 22), Position = UDim2.new(0, 5, 1, -42), AnchorPoint = Vector2.new(0, 1), ZIndex = 5 })
	local view, key
	local card = { root = root }

	function card.set(item, flags)
		flags = flags or {}
		if not item then
			root.Visible = false
			return
		end
		root.Visible = true
		local def = Creatures.ById[item.id]
		local rarity = Rarities.ById[def.rarity]
		local newKey = item.id .. item.variant
		if key ~= newKey then
			key = newKey
			if view then
				view:Destroy()
			end
			view = Preview.creature(root, item.id, item.variant, { Size = UDim2.new(1, -8, 1, -44), Position = UDim2.fromOffset(4, 6), ZIndex = 3 })
			root.BackgroundColor3 = rarity.color
			plate.BackgroundColor3 = rarity.dark:Lerp(Theme.ink, 0.45)
			name.Text = def.short
			name.TextSize = math.floor(15 * math.min(1, 10 / utf8.len(def.short))) -- les noms longs restent dans la carte
			local variant = Variants.ById[item.variant]
			variantChip.Visible = item.variant ~= "Normal"
			variantChip.Text = variant.name
			variantChip.BackgroundColor3 = variant.color
			variantChip.TextColor3 = if item.variant == "Shadow" or item.variant == "Cosmic" or item.variant == "Boss" then Theme.white else Theme.ink
		end
		level.Text = "N" .. item.level
		income.Text = flags.text or (NumberFormat.money(Formulas.creatureIncome(item)) .. "/s")
		placed.Visible = flags.placed == true
		locked.Visible = item.locked == true
		stroke.Color = if flags.selected then Theme.gold else Theme.ink
		stroke.Thickness = if flags.selected then 6 else 3
	end

	if onClick then
		Ui.hit(root, function()
			onClick()
		end)
	end
	return card
end

return CreatureCard
