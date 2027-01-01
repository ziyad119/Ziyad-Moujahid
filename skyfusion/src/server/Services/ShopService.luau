-- ShopService : Lucky Blocks, marché aux créatures et Power Shop.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local GameConfig = require(Shared.Config.GameConfig)
local LuckyBlocks = require(Shared.Config.LuckyBlocks)
local PowerShop = require(Shared.Config.PowerShop)
local Creatures = require(Shared.Config.Creatures)
local Rarities = require(Shared.Config.Rarities)
local Variants = require(Shared.Config.Variants)

local ShopService = {}
local S

local function openBlock(player, data, blockId, amount)
	local block = LuckyBlocks.ById[blockId]
	if not block then
		return false, "Lucky Block inconnu."
	end
	local free = math.min(data.blocks[blockId] or 0, amount)
	local paid = amount - free
	if paid > 0 and data.rebirths < block.rebirth then
		return false, "Il faut le Rebirth " .. block.rebirth .. " pour acheter ce bloc."
	elseif not S.CreatureService.hasRoom(data, amount) then
		return false, "Inventaire plein : vends ou fusionne des créatures."
	elseif data.money < block.price * paid then
		return false, S.EconomyService.missing(data, block.price * paid)
	end
	if paid > 0 and not S.EconomyService.spend(player, block.price * paid) then
		return false, S.EconomyService.missing(data, block.price * paid)
	end
	if free > 0 then
		local rest = data.blocks[blockId] - free
		data.blocks[blockId] = if rest > 0 then rest else nil
		S.StateService.dirty(player, "blocks")
	end
	local luck = S.EconomyService.values(player).luck
	local results = {}
	for _ = 1, amount do
		local roll = S.LuckService.rollBlock(block, luck)
		local uid, _, isNew = S.CreatureService.give(player, roll.id, roll.variant, 1)
		table.insert(results, { uid = uid, id = roll.id, variant = roll.variant, isNew = isNew })
		if Rarities.Index[roll.rarity] >= Rarities.Index.Secret then
			local name = Creatures.ById[roll.id].name
			task.delay(4, function()
				S.StateService.notifyAll(player.DisplayName .. " a obtenu " .. name .. " (" .. Rarities.ById[roll.rarity].name .. ") !", "event")
			end)
		end
	end
	S.QuestService.track(player, "blocksOpened", amount)
	return true, nil, { block = blockId, results = results }
end

-- ===== Marché =====
local purchases = {} -- [joueur] = { epoch, [position] = true }

local function marketEpoch()
	return math.floor(os.time() / GameConfig.MarketSeconds)
end

local marketWeights = { { rarity = "Common", chance = 30 }, { rarity = "Rare", chance = 32 }, { rarity = "Epic", chance = 22 }, { rarity = "Legendary", chance = 12 }, { rarity = "Mythic", chance = 4 } }

-- Stock identique sur tous les serveurs pendant cinq minutes.
function ShopService.marketStock(epoch)
	local rng = Random.new(epoch)
	local stock = {}
	for position = 1, GameConfig.MarketSize do
		local roll, rarity = rng:NextNumber() * 100, "Common"
		for _, entry in ipairs(marketWeights) do
			rarity = entry.rarity
			roll -= entry.chance
			if roll < 0 then
				break
			end
		end
		local pool = Creatures.ByRarity[rarity]
		local creature = pool[rng:NextInteger(1, #pool)]
		local variant = if rng:NextNumber() < 0.15 then "Golden" else "Normal"
		stock[position] = { id = creature.id, variant = variant, price = math.floor(creature.income * Variants.ById[variant].mult * Rarities.ById[rarity].market) }
	end
	return stock
end

local function playerPurchases(player)
	local epoch = marketEpoch()
	if not purchases[player] or purchases[player].epoch ~= epoch then
		purchases[player] = { epoch = epoch, sold = {} }
	end
	return purchases[player]
end

local function getMarket(player)
	local epoch = marketEpoch()
	local record = playerPurchases(player)
	local stock = ShopService.marketStock(epoch)
	for position, offer in ipairs(stock) do
		offer.sold = record.sold[position] == true
	end
	return true, nil, { epoch = epoch, stock = stock, endsAt = (epoch + 1) * GameConfig.MarketSeconds }
end

local function buyMarket(player, data, epoch, position)
	if epoch ~= marketEpoch() then
		return false, "Le marché vient de changer."
	end
	local record = playerPurchases(player)
	local offer = ShopService.marketStock(epoch)[position]
	if not offer then
		return false, "Offre inconnue."
	elseif record.sold[position] then
		return false, "Déjà acheté."
	elseif not S.CreatureService.hasRoom(data, 1) then
		return false, "Inventaire plein."
	elseif not S.EconomyService.spend(player, offer.price) then
		return false, S.EconomyService.missing(data, offer.price)
	end
	record.sold[position] = true
	S.CreatureService.give(player, offer.id, offer.variant, 1)
	local _, _, market = getMarket(player)
	return true, Creatures.ById[offer.id].name .. " rejoint ton équipe !", market
end

-- ===== Power Shop =====
local function buyItem(player, data, itemId)
	local item = PowerShop.ById[itemId]
	if not item then
		return false, "Objet inconnu."
	elseif item.rebirth and data.rebirths < item.rebirth then
		return false, "Il faut le Rebirth " .. item.rebirth .. "."
	end
	if item.kind == "upgrade" then
		local level = data.upgrades[itemId] or 0
		if level >= item.max then
			return false, "Niveau maximum atteint."
		end
		local price = PowerShop.price(item, level)
		if not S.EconomyService.spend(player, price) then
			return false, S.EconomyService.missing(data, price)
		end
		data.upgrades[itemId] = level + 1
		S.QuestService.track(player, "upgrades", 1)
	else
		if data.items[itemId] then
			return false, "Tu possèdes déjà cet objet."
		elseif not S.EconomyService.spend(player, item.price) then
			return false, S.EconomyService.missing(data, item.price)
		end
		data.items[itemId] = true
		if item.kind == "equipment" then
			data.equipment[item.slot] = itemId
			S.WorldService.applyCharacter(player)
		elseif itemId == "boots" then
			S.WorldService.applyCharacter(player)
		end
	end
	S.StateService.dirty(player, "shop")
	S.EconomyService.recalculate(player)
	if item.kind == "upgrade" then
		return true, item.name .. " niveau " .. data.upgrades[itemId] .. " !"
	end
	return true, item.name .. " acheté !"
end

local function toggleEquip(player, data, itemId)
	local item = PowerShop.ById[itemId]
	if not item or item.kind ~= "equipment" or not data.items[itemId] then
		return false, "Tu ne possèdes pas cet équipement."
	end
	local equipped = data.equipment[item.slot] ~= itemId
	data.equipment[item.slot] = if equipped then itemId else nil
	S.WorldService.applyCharacter(player)
	S.StateService.dirty(player, "shop")
	S.EconomyService.recalculate(player)
	return true, item.name .. (if equipped then " équipé." else " retiré.")
end

function ShopService.Init(services)
	S = services
	local Check = S.SecurityService.Check
	S.SecurityService.handle("OpenBlock", { rate = 2, burst = 4, args = { Check.text(20), Check.integer(1, LuckyBlocks.MaxOpen) } }, openBlock)
	S.SecurityService.handle("GetMarket", { rate = 2, burst = 4 }, getMarket)
	S.SecurityService.handle("BuyMarket", { rate = 2, burst = 4, args = { Check.integer(0, 2 ^ 40), Check.integer(1, GameConfig.MarketSize) } }, buyMarket)
	S.SecurityService.handle("BuyItem", { rate = 8, burst = 12, args = { Check.text(30) } }, buyItem)
	S.SecurityService.handle("ToggleEquip", { rate = 3, burst = 6, args = { Check.text(30) } }, toggleEquip)
	S.StateService.register("shop", function(_, data)
		return { upgrades = data.upgrades, items = data.items, equipment = data.equipment }
	end)
end

function ShopService.PlayerLeaving(player)
	purchases[player] = nil
end

return ShopService
