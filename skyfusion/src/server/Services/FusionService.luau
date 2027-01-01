--[[
	FusionService : laboratoire de fusion.
	L'aperçu et la fusion utilisent le même calcul, côté serveur : ce qui est affiché est ce qui est tiré.
]]
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Fusion = require(Shared.Config.Fusion)
local GameConfig = require(Shared.Config.GameConfig)
local Creatures = require(Shared.Config.Creatures)
local Variants = require(Shared.Config.Variants)
local Rarities = require(Shared.Config.Rarities)
local Formulas = require(Shared.Util.Formulas)
local Recipes = require(script.Parent.Parent.ServerConfig.FusionRecipes)

local FusionService = {}
local S

local recipeByKey = {}
for _, recipe in ipairs(Recipes) do
	local ids = table.clone(recipe.ingredients)
	table.sort(ids)
	recipeByKey[table.concat(ids, "+")] = recipe
end

local function findRecipe(items)
	local ids = {}
	for _, item in ipairs(items) do
		table.insert(ids, item.id)
	end
	table.sort(ids)
	return recipeByKey[table.concat(ids, "+")]
end

local function powerRange(pool, variantLow, variantHigh, level)
	local low, high = math.huge, 0
	for _, creature in ipairs(pool) do
		low = math.min(low, Formulas.creaturePower({ id = creature.id, variant = variantLow, level = level }))
		high = math.max(high, Formulas.creaturePower({ id = creature.id, variant = variantHigh, level = level }))
	end
	return low, high
end

-- Calcule toutes les issues possibles pour une sélection.
local function plan(data, uids)
	local items = {}
	for _, uid in ipairs(uids) do
		local item = data.creatures[uid]
		if not item then
			return nil, "Créature introuvable."
		elseif item.locked then
			return nil, Creatures.ById[item.id].name .. " est verrouillée."
		end
		table.insert(items, item)
	end
	local count = #items
	local income, levelSum, highestRarity = 0, 0, 0
	local lowestVariant = #Variants.List
	for _, item in ipairs(items) do
		income += Formulas.creatureIncome(item)
		levelSum += item.level
		highestRarity = math.max(highestRarity, Rarities.Index[Creatures.ById[item.id].rarity])
		lowestVariant = math.min(lowestVariant, Variants.ById[item.variant].order)
	end
	local speedLevel = data.upgrades.fusionSpeed or 0
	local result = {
		items = items,
		cost = math.floor(income * Fusion.CostSeconds),
		cooldown = math.ceil((Fusion.CooldownBase + Fusion.CooldownPerRarity * highestRarity) * (1 - 0.05 * speedLevel) * S.EventService.mult("fusionCooldown")),
		outcomes = {},
	}
	local nextVariant = if lowestVariant < Variants.LastFusion then lowestVariant + 1 else lowestVariant
	local variantChance = if lowestVariant < Variants.LastFusion then Fusion.VariantChance[count] else 0
	result.variants = {
		{ variant = Variants.List[lowestVariant].id, chance = 100 - variantChance },
	}
	if variantChance > 0 then
		table.insert(result.variants, { variant = Variants.List[nextVariant].id, chance = variantChance })
	end
	local variantLow, variantHigh = Variants.List[lowestVariant].id, if variantChance > 0 then Variants.List[nextVariant].id else Variants.List[lowestVariant].id

	local recipe = findRecipe(items)
	if recipe then
		local creature = Creatures.ById[recipe.result]
		local low, high = powerRange({ creature }, variantLow, variantHigh, 1)
		result.recipe = recipe
		result.outcomes = { { rarity = creature.rarity, creature = recipe.result, chance = 100, level = 1, powerMin = low, powerMax = high } }
		return result
	end

	local rarity = Creatures.ById[items[1].id].rarity
	for _, item in ipairs(items) do
		if Creatures.ById[item.id].rarity ~= rarity then
			return nil, "Choisis des créatures de la même rareté."
		end
	end
	local order = Rarities.Index[rarity]
	local upgrade = 0
	if order < #Rarities.List then
		upgrade = math.min(Fusion.MaxUpgradeChance, Fusion.UpgradeChance[count] + speedLevel)
		local nextRarity = Rarities.List[order + 1].id
		local low, high = powerRange(Creatures.ByRarity[nextRarity], variantLow, variantHigh, 1)
		table.insert(result.outcomes, { rarity = nextRarity, chance = upgrade, level = 1, powerMin = low, powerMax = high })
	end
	-- Pas de montée en rareté : la créature obtenue cumule les niveaux.
	local level = math.min(GameConfig.MaxCreatureLevel, levelSum)
	local low, high = powerRange(Creatures.ByRarity[rarity], variantLow, variantHigh, level)
	table.insert(result.outcomes, { rarity = rarity, chance = 100 - upgrade, level = level, powerMin = low, powerMax = high })
	return result
end

local function publicView(data, result)
	local recipe
	if result.recipe then
		recipe = { known = data.recipes[result.recipe.id] == true }
	end
	local outcomes = {}
	for _, outcome in ipairs(result.outcomes) do
		local entry = table.clone(outcome)
		if recipe and not recipe.known then
			entry = { secret = true, chance = 100 }
		end
		table.insert(outcomes, entry)
	end
	return { cost = result.cost, cooldown = result.cooldown, outcomes = outcomes, variants = result.variants, recipe = recipe }
end

local function preview(_, data, uids)
	local result, message = plan(data, uids)
	if not result then
		return false, message
	end
	return true, nil, publicView(data, result)
end

local function fuse(player, data, uids)
	local now = os.time()
	if data.fusionReadyAt > now then
		return false, "Le laboratoire recharge encore " .. (data.fusionReadyAt - now) .. " s."
	end
	local result, message = plan(data, uids)
	if not result then
		return false, message
	end
	if not S.EconomyService.spend(player, result.cost) then
		return false, S.EconomyService.missing(data, result.cost)
	end
	local ingredients = {}
	for i, item in ipairs(result.items) do
		ingredients[i] = { id = item.id, variant = item.variant }
	end
	for _, uid in ipairs(uids) do
		S.CreatureService.take(player, data, uid)
	end
	local outcome = S.LuckService.pick(result.outcomes)
	local variant = S.LuckService.pick(result.variants).variant
	local id = outcome.creature or S.LuckService.creatureOf(outcome.rarity)
	local uid, _, isNew = S.CreatureService.give(player, id, variant, outcome.level)
	data.fusionReadyAt = now + result.cooldown
	S.QuestService.track(player, "fusions", 1)
	local discovered = false
	if result.recipe and not data.recipes[result.recipe.id] then
		data.recipes[result.recipe.id] = true
		discovered = true
		S.StateService.dirty(player, "recipes")
		S.StateService.notifyAll(player.DisplayName .. " a découvert une recette secrète de fusion !", "event")
	end
	S.EconomyService.recalculate(player)
	return true, nil, {
		ingredients = ingredients,
		result = { uid = uid, id = id, variant = variant, isNew = isNew },
		upgraded = outcome.rarity ~= Creatures.ById[ingredients[1].id].rarity,
		discovered = discovered,
	}
end

function FusionService.Init(services)
	S = services
	local Check = S.SecurityService.Check
	local selection = { Check.idList(Fusion.MinCreatures, Fusion.MaxCreatures) }
	S.SecurityService.handle("PreviewFusion", { rate = 6, burst = 12, args = selection }, preview)
	S.SecurityService.handle("Fuse", { rate = 1, burst = 2, args = selection }, fuse)
	S.StateService.register("recipes", function(_, data)
		local list = {}
		for _, recipe in ipairs(Recipes) do
			local known = data.recipes[recipe.id] == true
			-- Les ingrédients ne sont envoyés qu'après la découverte.
			table.insert(list, { hint = recipe.hint, known = known, result = if known then recipe.result else nil, ingredients = if known then recipe.ingredients else nil })
		end
		return list
	end)
end

return FusionService
