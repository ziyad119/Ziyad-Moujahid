-- Laboratoire de fusion : sélection, aperçu calculé par le serveur, recettes secrètes.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Creatures = require(Shared.Config.Creatures)
local Rarities = require(Shared.Config.Rarities)
local Variants = require(Shared.Config.Variants)
local FusionConfig = require(Shared.Config.Fusion)
local NumberFormat = require(Shared.Util.NumberFormat)
local Lib = script.Parent.Parent.Lib
local Ui = require(Lib.Ui)
local State = require(Lib.State)
local Net = require(Lib.Net)
local Inventory = require(Lib.Inventory)
local CreatureCard = require(Lib.CreatureCard)
local Effects = require(Lib.Effects)
local Theme = Ui.Theme

return {
	id = "Fusion",
	title = "Laboratoire de fusion",
	icon = "fusion",
	color = Theme.violet,
	build = function(body)
		local chosen = {}
		local preview, previewError
		local ticket = 0
		local refresh
		local lab = Ui.frame(body, { Name = "Lab", Size = UDim2.fromOffset(960, 458), Position = UDim2.fromOffset(0, 58) })
		local recipes = Ui.scroll(body, { Name = "Recipes", Size = UDim2.fromOffset(960, 458), Position = UDim2.fromOffset(0, 58), Visible = false })
		Ui.grid(recipes, 470, 104, 12)

		local function requestPreview()
			ticket += 1
			local mine = ticket
			preview, previewError = nil, nil
			if #chosen < FusionConfig.MinCreatures then
				return
			end
			local ok, result, message = Net.quiet("PreviewFusion", chosen)
			if mine == ticket then -- ignore une réponse devenue périmée
				if ok then
					preview = result
				else
					previewError = message
				end
				refresh()
			end
		end
		local function toggle(uid)
			local index = table.find(chosen, uid)
			if index then
				table.remove(chosen, index)
			elseif #chosen < FusionConfig.MaxCreatures then
				table.insert(chosen, uid)
			end
			preview = nil
			refresh()
			task.spawn(requestPreview)
		end

		local inventory = Inventory.new(lab, {
			width = 492, columns = 4, rows = 2, cell = Vector2.new(116, 196),
			isSelected = function(uid)
				return table.find(chosen, uid) ~= nil
			end,
			accept = function(_, item)
				return not item.locked
			end,
			onPick = toggle,
		})

		local right = Ui.frame(lab, { Name = "Result", Size = UDim2.fromOffset(452, 458), Position = UDim2.fromOffset(508, 0), BackgroundColor3 = Theme.white, Corner = 22, Stroke = { Theme.line, 2 } })
		local row = Ui.frame(right, { Size = UDim2.fromOffset(428, 124), Position = UDim2.fromOffset(12, 12) })
		Ui.grid(row, 101, 122, 8)
		local cards = {}
		for i = 1, FusionConfig.MaxCreatures do
			local box = Ui.frame(row, { LayoutOrder = i, BackgroundColor3 = Theme.cloud, Corner = 16 })
			Ui.icon(box, "plus", { Size = UDim2.fromOffset(30, 30), Position = UDim2.fromScale(0.5, 0.5), AnchorPoint = Vector2.new(0.5, 0.5), main = Theme.gray })
			cards[i] = CreatureCard.new(box, 1, function()
				if chosen[i] then
					toggle(chosen[i])
				end
			end)
			cards[i].root.Size = UDim2.fromScale(1, 1)
		end
		local help = Ui.text(right, "", 17, { Size = UDim2.fromOffset(412, 190), Position = UDim2.fromOffset(20, 146), TextWrapped = true, TextXAlignment = Enum.TextXAlignment.Center, TextColor3 = Theme.inkSoft })
		local info = Ui.frame(right, { Size = UDim2.fromOffset(428, 230), Position = UDim2.fromOffset(12, 144) })
		local outcomeList = Ui.frame(info, { Size = UDim2.new(1, 0, 0, 118) })
		Ui.list(outcomeList, 6)
		local variantText = Ui.text(info, "", 15, { Size = UDim2.new(1, -8, 0, 40), Position = UDim2.fromOffset(4, 122), TextWrapped = true, TextColor3 = Theme.inkSoft })
		local costText = Ui.title(info, "", 20, { Size = UDim2.new(1, -8, 0, 26), Position = UDim2.fromOffset(4, 166) })
		local cooldownText = Ui.text(info, "", 15, { Size = UDim2.new(1, -8, 0, 22), Position = UDim2.fromOffset(4, 194), TextColor3 = Theme.inkSoft })
		local confirm = Ui.button(right, { text = "Fusionner", icon = "fusion", style = "pink", size = UDim2.fromOffset(428, 66), position = UDim2.fromOffset(12, 380), textSize = 25, iconSize = 32, onClick = function()
			if not preview then
				return
			end
			local ok, result = Net.call("Fuse", chosen)
			if ok then
				chosen = {}
				preview = nil
				Effects.fusion(result)
				refresh()
			end
		end })

		local function paintInfo()
			local wait = State.stats.fusionReadyAt - State.now()
			help.Visible = preview == nil
			info.Visible = preview ~= nil
			help.Text = previewError or (if #chosen < 2 then "Choisis 2 à 4 créatures de la même rareté.\n\nPlus tu en mets, plus tu as de chances d'obtenir la rareté supérieure. Certaines combinaisons cachent une recette secrète." else "Calcul des possibilités…")
			if preview then
				costText.Text = "Coût : " .. NumberFormat.money(preview.cost)
				costText.TextColor3 = if State.stats.money >= preview.cost then Theme.ink else Theme.red
				cooldownText.Text = "Recharge du laboratoire ensuite : " .. NumberFormat.time(preview.cooldown)
			end
			confirm.setText(if wait > 0 then "Recharge : " .. NumberFormat.time(wait) else "Fusionner")
			confirm.setEnabled(preview ~= nil and wait <= 0 and State.stats.money >= preview.cost)
		end

		local function paintOutcomes()
			Ui.clear(outcomeList)
			if not preview then
				return
			end
			for i, outcome in ipairs(preview.outcomes) do
				local line = Ui.frame(outcomeList, { Size = UDim2.new(1, 0, 0, 56), LayoutOrder = i, BackgroundColor3 = Theme.paper, Corner = 14 })
				local rarity = outcome.rarity and Rarities.ById[outcome.rarity]
				Ui.chip(line, if outcome.secret then "Réaction inconnue" elseif outcome.creature then Creatures.ById[outcome.creature].name else rarity.name, if rarity then rarity.color else Theme.ink, { Size = UDim2.fromOffset(if outcome.secret then 176 else 124, 26), Position = UDim2.fromOffset(8, 5), TextSize = 16 })
				Ui.title(line, NumberFormat.percent(outcome.chance), 21, { Size = UDim2.fromOffset(110, 30), Position = UDim2.new(1, -10, 0, 3), AnchorPoint = Vector2.new(1, 0), TextXAlignment = Enum.TextXAlignment.Right })
				Ui.text(line, if outcome.secret then "Un résultat secret t'attend." else string.format("Force %s à %s   ·   niveau %d", NumberFormat.short(outcome.powerMin), NumberFormat.short(outcome.powerMax), outcome.level), 15, { Size = UDim2.new(1, -20, 0, 20), Position = UDim2.fromOffset(12, 33), TextColor3 = Theme.inkSoft })
			end
			local parts = {}
			for _, entry in ipairs(preview.variants) do
				table.insert(parts, Variants.ById[entry.variant].name .. " " .. NumberFormat.percent(entry.chance))
			end
			variantText.Text = "Variante du résultat : " .. table.concat(parts, "  ·  ")
		end

		local function paintRecipes()
			Ui.clear(recipes)
			for i, recipe in ipairs(State.recipes) do
				local card = Ui.frame(recipes, { LayoutOrder = i, BackgroundColor3 = Theme.white, Corner = 20, Stroke = { if recipe.known then Theme.gold else Theme.line, 2 } })
				Ui.tile(card, if recipe.known then "star" else "lock", if recipe.known then Theme.gold else Theme.gray, { Size = UDim2.fromOffset(64, 64), Position = UDim2.fromOffset(18, 20) })
				Ui.title(card, if recipe.known then Creatures.ById[recipe.result].name else "Recette inconnue", 21, { Size = UDim2.fromOffset(360, 28), Position = UDim2.fromOffset(98, 14) })
				local text = "Indice : " .. recipe.hint
				if recipe.known then
					local names = {}
					for _, id in ipairs(recipe.ingredients) do
						table.insert(names, Creatures.ById[id].name)
					end
					text = table.concat(names, " + ")
				end
				Ui.text(card, text, 16, { Size = UDim2.fromOffset(360, 46), Position = UDim2.fromOffset(98, 44), TextWrapped = true, TextColor3 = Theme.inkSoft, TextYAlignment = Enum.TextYAlignment.Top })
			end
		end

		function refresh()
			for i = #chosen, 1, -1 do
				if not State.creatures[chosen[i]] then
					table.remove(chosen, i)
					preview = nil
				end
			end
			inventory.refresh()
			for i, card in ipairs(cards) do
				local uid = chosen[i]
				card.set(uid and State.creatures[uid])
			end
			paintOutcomes()
			paintInfo()
		end
		local select = Ui.tabs(body, { { id = "lab", name = "Fusionner" }, { id = "recipes", name = "Recettes secrètes", width = 200 } }, { size = UDim2.fromOffset(600, 48), width = 160, style = "violet", onSelect = function(id)
			lab.Visible = id == "lab"
			recipes.Visible = id == "recipes"
		end })
		select("lab", true)
		return {
			refresh = function(changed)
				if changed == nil or changed.creatures or changed.slots then
					refresh()
				elseif changed.stats then
					paintInfo()
				end
				if changed == nil or changed.recipes then
					paintRecipes()
				end
			end,
		}
	end,
}
