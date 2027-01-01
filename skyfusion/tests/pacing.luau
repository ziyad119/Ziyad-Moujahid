--[[
	Simule un joueur actif avec les vraies configurations, pour régler le rythme des Rebirths.
	Utilisation : lune run tests/pacing
]]
local env = require("./env")
local game = env.load("build/SKYFUSION.rbxl")
local shared = game:GetService("ReplicatedStorage"):FindFirstChild("SkyFusion")
local C = shared.Config
local Creatures, LuckyBlocks, PowerShop = env.require(C.Creatures), env.require(C.LuckyBlocks), env.require(C.PowerShop)
local Rebirths, Zones = env.require(C.Rebirths), env.require(C.Zones)
local F = env.require(shared.Util.Formulas)
local NF = env.require(shared.Util.NumberFormat)
local rng = env.globals.Random.new(tonumber(require("@lune/process").args[1]) or 7)

local function pick(list)
	local roll = rng:NextNumber() * 100
	for _, entry in ipairs(list) do
		roll -= entry.chance
		if roll < 0 then
			return entry
		end
	end
	return list[#list]
end
local function roll(block)
	local pool = Creatures.ByRarity[pick(F.blockOdds(block, 1)).rarity]
	return { id = pool[rng:NextInteger(1, #pool)].id, variant = pick(F.variantOdds(1)).variant, level = 1 }
end

local money, train, rebirths, t = 100, 0, 0, 0
local team = { { id = "nuagin", variant = "Normal", level = 1 } }
local up = {}
local opened, last = 0, 0
local free = {}
while rebirths < 12 and t < 400 * 3600 do
	local incomeMult = Rebirths.incomeMult(rebirths) * (1 + 0.08 * (up.incomeMult or 0))
	local powerMult = Rebirths.powerMult(rebirths) * (1 + 0.1 * (up.forceMult or 0))
	local income, power = 0, 0
	for _, item in ipairs(team) do
		income += F.creatureIncome(item)
		power += F.creaturePower(item)
	end
	income *= incomeMult
	power = (power + train) * powerMult
	local dt = if t < 7200 then 5 else 30
	t += dt
	money += income * dt * 1.25 -- combats et cristaux compris
	-- la moitié du temps sur la meilleure machine accessible
	local gain = 0
	for _, machine in ipairs(Zones.Machines) do
		if power >= machine.power then
			gain = math.max(gain, machine.gain)
		end
	end
	train += (gain * 0.5 + PowerShop.extractorPower(up.extractor or 0)) * dt
	for _, id in ipairs({ "incomeMult", "extractor", "forceMult" }) do
		local item = PowerShop.ById[id]
		local price = PowerShop.price(item, up[id] or 0)
		if price < money * 0.25 and (up[id] or 0) < item.max then
			money -= price
			up[id] = (up[id] or 0) + 1
		end
	end
	local target = rebirths + 1
	local saving = income * 240 > Rebirths.cost(target)
	if money >= Rebirths.cost(target) and power >= Rebirths.powerRequired(target) then
		money = (money - Rebirths.cost(target)) * 0.1
		rebirths = target
		for _, reward in ipairs(Rebirths.reward(target)) do
			if reward.type == "block" then
				for _ = 1, reward.amount do
					table.insert(free, reward.id)
				end
			end
		end
		print(string.format("Rebirth %2d à %6.1f min (+%.1f)  revenus %s/s  force %s  blocs %d", rebirths, t / 60, (t - last) / 60, NF.short(income), NF.short(power), opened))
		last = t
	elseif not saving or power < Rebirths.powerRequired(target) then
		local best
		for _, block in ipairs(LuckyBlocks.List) do
			if block.rebirth <= rebirths and block.price <= money then
				best = block
			end
		end
		-- améliorer la créature la plus faible coûte parfois moins cher
		if best and money > best.price * 2 then
			for _, item in ipairs(team) do
				if item.level < 50 and F.levelCost(item) < money * 0.02 then
					money -= F.levelCost(item)
					item.level += 1
				end
			end
		end
		if best then
			money -= best.price
			table.insert(free, best.id)
		end
	end
	while #free > 0 do
		table.insert(team, roll(LuckyBlocks.ById[table.remove(free)]))
		opened += 1
	end
	table.sort(team, function(a, b)
		return F.creatureIncome(a) > F.creatureIncome(b)
	end)
	while #team > Rebirths.slots(rebirths) do
		table.remove(team)
	end
end
require("@lune/process").exit(0)
