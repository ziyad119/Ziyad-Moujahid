--[[
	CodeService : codes promo.
	1. Codes écrits à la main (ServerConfig/Codes), pour les annonces.
	2. 1 000 000 de codes à rareté, de la forme SKY-XXXX-XXXX-XXXX. Ils sont calculés avec une clé secrète créée au premier
	   lancement et gardée dans le DataStore : 4 caractères donnent le numéro du code, 8 servent de signature.
]]
local DataStoreService = game:GetService("DataStoreService")
local HttpService = game:GetService("HttpService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local PromoCodes = require(ReplicatedStorage:WaitForChild("SkyFusion").Config.PromoCodes)
local Codes = require(script.Parent.Parent.ServerConfig.Codes)
local sha256 = require(script.Parent.Parent.Lib.Sha256)

local CodeService = {}
local S

local ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789" -- sans I, O, 0 ni 1, faciles à confondre
local SPACE = 2 ^ 20
local valueOf = {}
for i = 1, 32 do
	valueOf[string.sub(ALPHABET, i, i)] = i - 1
end

local key, factor, inverse, shift
CodeService.temporary = false -- vrai si la clé n'a pas pu être sauvegardée (Studio sans accès aux API)

local function setKey(value)
	local words = sha256("melange|" .. value)
	factor, shift = (words[1] % SPACE) // 8 * 8 + 5, words[2] % SPACE
	inverse = 1
	for _ = 1, 5 do -- inverse de `factor` modulo 2^20 (méthode de Newton)
		inverse = inverse * ((2 - factor * inverse % SPACE) % SPACE) % SPACE
	end
	key = value
end

local function encode(value, size)
	local text = ""
	for _ = 1, size do
		text = string.sub(ALPHABET, value % 32 + 1, value % 32 + 1) .. text
		value //= 32
	end
	return text
end

local function signature(number)
	local words = sha256(key .. "|" .. number .. "|" .. key)
	return encode(words[1] % SPACE, 4) .. encode(words[2] % SPACE, 4)
end

-- Code numéro 0 à 999 999.
function CodeService.code(number)
	local sign = signature(number)
	return "SKY-" .. encode((number * factor + shift) % SPACE, 4) .. "-" .. string.sub(sign, 1, 4) .. "-" .. string.sub(sign, 5, 8)
end

-- Numéro d'un code, ou nil s'il est faux.
function CodeService.numberOf(text)
	local clean = string.gsub(string.upper(text), "[^%w]", "")
	if not key or #clean ~= 15 or string.sub(clean, 1, 3) ~= "SKY" then
		return nil
	end
	local value = 0
	for i = 4, 7 do
		local digit = valueOf[string.sub(clean, i, i)]
		if not digit then
			return nil
		end
		value = value * 32 + digit
	end
	local number = (value - shift) % SPACE * inverse % SPACE
	if number < PromoCodes.Total and signature(number) == string.sub(clean, 8) then
		return number
	end
	return nil
end

function CodeService.ready()
	return key ~= nil
end

local function redeemRarity(player, data, number)
	local entry = PromoCodes.rarityOf(number)
	local id = "#" .. number
	if data.codes[id] then
		return false, "Tu as déjà utilisé ce code."
	end
	local today = math.floor(os.time() / 86400)
	if data.codesDay.day ~= today then
		data.codesDay = { day = today, count = 0 }
	end
	if data.codesDay.count >= PromoCodes.PerDay then
		return false, "Maximum " .. PromoCodes.PerDay .. " codes par jour. Reviens demain !"
	end
	data.codes[id] = os.time() -- marqué avant la récompense : impossible de le rejouer
	if entry.uses then
		local ok, count = pcall(function()
			return DataStoreService:GetDataStore("SkyFusion_CodeUses_v1"):UpdateAsync(tostring(number), function(old)
				if (old or 0) >= entry.uses then
					return nil
				end
				return (old or 0) + 1
			end)
		end)
		if not ok or not count then
			data.codes[id] = nil
			return false, if ok then "Trop tard, ce code a déjà été pris !" else "Les codes rares sont en pause. Réessaie dans un instant."
		end
		if S.DataService.get(player) ~= data then
			return false
		end
	end
	data.codesDay.count += 1
	return true, "Gagné : " .. S.RewardService.grant(player, entry.reward), { rarity = entry.id }
end

local function redeem(player, data, text)
	local number = CodeService.numberOf(text)
	if number then
		return redeemRarity(player, data, number)
	end
	local code = string.upper((string.gsub(text, "%s", "")))
	local entry = Codes[code]
	if not entry or (entry.expires and os.time() > entry.expires) then
		return false, "Ce code n'existe pas ou a expiré."
	elseif data.codes[code] then
		return false, "Tu as déjà utilisé ce code."
	elseif entry.rebirth and data.rebirths < entry.rebirth then
		return false, "Ce code demande le Rebirth " .. entry.rebirth .. "."
	end
	data.codes[code] = os.time()
	return true, "Gagné : " .. S.RewardService.grant(player, entry.reward), {}
end

function CodeService.Init(services)
	S = services
	S.SecurityService.handle("RedeemCode", { rate = 0.5, burst = 3, args = { S.SecurityService.Check.text(30) } }, redeem)
end

function CodeService.Start()
	local fresh = HttpService:GenerateGUID(false) .. HttpService:GenerateGUID(false)
	for attempt = 1, 6 do
		local ok, value = pcall(function()
			return DataStoreService:GetDataStore("SkyFusion_Secrets_v1"):UpdateAsync("codes", function(old)
				return old or fresh
			end)
		end)
		if ok and type(value) == "string" then
			setKey(value)
			return
		end
		if game:GetService("RunService"):IsStudio() then
			break
		end
		task.wait(5 * attempt)
	end
	if game:GetService("RunService"):IsStudio() then
		-- Studio sans accès aux API : codes valables seulement pour cet essai.
		CodeService.temporary = true
		setKey(fresh)
	end
end

return CodeService
