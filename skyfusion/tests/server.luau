--[[
	Test complet du serveur : exécute le vrai Main.server.luau du fichier .rbxl.
	Utilisation : lune run tests/server
]]
local task = require("@lune/task")
local CFrame_new = require("@lune/roblox").CFrame.new
local env = require("./env")
local mocks = require("./mocks")

local function run()
local game = env.load("build/SKYFUSION.rbxl")
mocks.creatorId = 103
mocks.install(game)
mocks.speed = 40
local warnings = {}
env.onWarn = function(...)
	table.insert(warnings, table.concat({ ... }, " "))
end

local server = game:GetService("ServerScriptService"):FindFirstChild("SkyFusionServer")
local shared = game:GetService("ReplicatedStorage"):FindFirstChild("SkyFusion")
local services = server.Services
local checks, failures = 0, 0
local function check(name, condition, detail)
	checks += 1
	if not condition then
		failures += 1
		print("  ÉCHEC  " .. name .. (if detail ~= nil then "  -> " .. tostring(detail) else ""))
	end
end
local function section(name)
	print("# " .. name)
end
local function wait(seconds)
	task.wait(seconds / mocks.speed)
end

env.run(server:FindFirstChild("Main"))
local Data = env.require(services.DataService)
local Economy = env.require(services.EconomyService)
local Creature = env.require(services.CreatureService)
local Base = env.require(services.BaseService)
local Quest = env.require(services.QuestService)
local Leaderboard = env.require(services.LeaderboardService)
local Luck = env.require(services.LuckService)
local Config = shared.Config
local Creatures = env.require(Config.Creatures)
local Variants = env.require(Config.Variants)
local Rarities = env.require(Config.Rarities)
local LuckyBlocks = env.require(Config.LuckyBlocks)
local PowerShop = env.require(Config.PowerShop)
local Rebirths = env.require(Config.Rebirths)
local Zones = env.require(Config.Zones)
local Mob = env.require(services.MobService)
local Quests = env.require(Config.Quests)
local Decorations = env.require(Config.Decorations)
local Formulas = env.require(shared.Util.Formulas)
local RewardText = env.require(shared.Util.RewardText)

-- Une demande après une pause, pour ne pas toucher la limite de fréquence.
local function ask(player, name, ...)
	wait(2.5)
	return mocks.request(player, name, ...)
end
local function countOf(list)
	local total = 0
	for _ in pairs(list) do
		total += 1
	end
	return total
end

section("Arrivée du premier joueur")
local a = mocks.join(101)
wait(3)
local da = Data.get(a)
check("données chargées", da ~= nil)
check("créature de départ offerte", countOf(da.creatures) == 1 and da.slots["1"] ~= nil)
check("base 1 attribuée", select(2, Base.baseOf(a)) == 1)
local baseA = Base.baseOf(a)
check("nom du propriétaire", baseA.Outside.OwnerSign.Sign.Owner.Text == "Base de Joueur101")
check("créature visible", baseA:FindFirstChild("Creatures") and baseA.Creatures:FindFirstChild("Slot1") ~= nil)
check("6 places ouvertes", Rebirths.slots(0) == 6)
local function slab()
	return baseA.Ground.Slab.Size
end
local startSlab = slab()
check("base de départ", baseA:GetAttribute("Rebirths") == 0 and startSlab.X >= 50, startSlab)
check("aucun collecteur", baseA.Outside:FindFirstChild("Collector") == nil)
check("base libre : en attente d'un joueur", string.find(Base.baseOf(a).Parent.Base2.Outside.OwnerSign.Sign.Income.Text, "En attente", 1, true) ~= nil)
check("la créature se promène", typeof(baseA.Creatures.Slot1:GetAttribute("RoamCenter")) == "CFrame" and baseA.Creatures.Slot1:GetAttribute("RoamSize").X > 20)
check("leaderstats", a:FindFirstChild("leaderstats") ~= nil)
check("position de départ à la base", (a.Character.HumanoidRootPart.CFrame.Position - Base.spawnCFrame(a).Position).Magnitude < 1)
local before = da.money
wait(10)
check("revenus automatiques", da.money > before + 50, da.money - before)
check("argent versé directement dans le compte", da.reserve == 0, da.reserve)
check("revenu de départ 10/s (hors événement)", math.abs(Formulas.creatureIncome({ id = "nuagin", variant = "Normal", level = 1 }) - 10) < 1)

section("État envoyé au client")
local state = ask(a, "GetState")
check("instantané complet", state.ok and state.result.stats and state.result.creatures and state.result.quests and state.result.decor and state.result.shop and state.result.settings and state.result.base.index == 1)

section("Lucky Blocks")
da.money = 1e6
local open = ask(a, "OpenBlock", "Common", 3)
check("ouverture de 3 blocs", open.ok and #open.result.results == 3, open.message)
check("argent débité", da.money < 1e6 - 750 + 5000)
check("créatures ajoutées", countOf(da.creatures) == 4, countOf(da.creatures))
check("bloc bloqué par le Rebirth", not ask(a, "OpenBlock", "Legendary", 1).ok)
da.blocks.Legendary = 1
open = ask(a, "OpenBlock", "Legendary", 1)
check("bloc offert utilisable sans Rebirth", open.ok and da.blocks.Legendary == nil, open.message)
da.money = 0
wait(0.1)
check("refus sans argent", not ask(a, "OpenBlock", "Epic", 1).ok)
for _, bad in ipairs({ { "Common", 4 }, { "Common", 0 }, { "Common", -1 }, { "Common", 1.5 }, { "Common", 0 / 0 }, { "Common", math.huge }, { "Nope", 1 }, { 5, 1 }, { "Common" }, { "Common", 1, "extra" } }) do
	check("argument refusé " .. tostring(bad[1]) .. " " .. tostring(bad[2]), not ask(a, "OpenBlock", table.unpack(bad)).ok)
end

section("Placement, niveaux, vente")
local uid = Creature.give(a, "aurorion", "Golden", 1)
check("placement", ask(a, "PlaceCreature", uid, 2).ok and da.slots["2"] == uid)
check("modèle posé", baseA.Creatures:FindFirstChild("Slot2"):GetAttribute("Variant") == "Golden")
check("place verrouillée", not ask(a, "PlaceCreature", uid, 7).ok)
local first = da.slots["1"]
check("échange de places", ask(a, "PlaceCreature", uid, 1).ok and da.slots["1"] == uid and da.slots["2"] == first)
check("uid inconnu", not ask(a, "PlaceCreature", "inconnu", 1).ok)
da.money = 1e7
local result = ask(a, "LevelUp", uid, 10)
check("niveau +10", da.creatures[uid].level == 11, result.message)
check("retirer", ask(a, "UnplaceCreature", uid).ok and da.slots["1"] == nil)
check("meilleures placées", ask(a, "PlaceBest").ok)
local placed, seen = 0, {}
for _, id in pairs(da.slots) do
	placed += 1
	check("pas de doublon", not seen[id])
	seen[id] = true
end
check("toutes placées", placed == math.min(6, countOf(da.creatures)), placed)
check("verrouiller", ask(a, "LockCreature", uid, true).ok)
check("vente refusée si verrouillée", not ask(a, "SellCreatures", { uid }).ok)
ask(a, "LockCreature", uid, false)
check("liste en double refusée", not ask(a, "SellCreatures", { uid, uid }).ok)
local count = countOf(da.creatures)
check("vente", ask(a, "SellCreatures", { uid }).ok and countOf(da.creatures) == count - 1 and da.creatures[uid] == nil)
for _, slot in pairs(da.slots) do
	check("place cohérente", da.creatures[slot] ~= nil)
end
local all = {}
for id in pairs(da.creatures) do
	table.insert(all, id)
end
check("garde une créature", not ask(a, "SellCreatures", all).ok)

section("Revente jamais rentable")
for _, block in ipairs(LuckyBlocks.List) do
	local expected = 0
	local variantMult = 0
	for _, entry in ipairs(Formulas.variantOdds(LuckyBlocks.MaxLuck)) do
		variantMult += entry.chance / 100 * Variants.ById[entry.variant].mult
	end
	local sum = 0
	for _, entry in ipairs(Formulas.blockOdds(block, LuckyBlocks.MaxLuck)) do
		sum += entry.chance
		local pool, average = Creatures.ByRarity[entry.rarity], 0
		for _, creature in ipairs(pool) do
			average += creature.income / #pool
		end
		expected += entry.chance / 100 * average * variantMult * Rarities.ById[entry.rarity].sell
	end
	check("somme des chances " .. block.id, math.abs(sum - 100) < 1e-6)
	check("revente " .. block.id .. " < 80 % du prix", expected < block.price * 0.8, expected / block.price)
end

section("Probabilités tirées = probabilités affichées")
local tally, draws = {}, 60000
for _ = 1, draws do
	local roll = Luck.rollBlock(LuckyBlocks.ById.Epic, 1)
	tally[roll.rarity] = (tally[roll.rarity] or 0) + 1
end
for rarity, chance in pairs(LuckyBlocks.ById.Epic.odds) do
	local got = (tally[rarity] or 0) / draws * 100
	check("Epic -> " .. rarity, math.abs(got - chance) < math.max(0.25, chance * 0.05), got)
end

section("Power Shop et marché")
da.money = 1e13
for _, item in ipairs(PowerShop.List) do
	local answer = ask(a, "BuyItem", item.id)
	if item.rebirth then
		check(item.id .. " demande un Rebirth", not answer.ok)
	else
		check("achat " .. item.id, answer.ok, answer.message)
	end
end
check("achat unique", not ask(a, "BuyItem", "turbine").ok)
check("équipement porté", a.Character:FindFirstChild("SkyFusionGear") ~= nil)
check("bottes", math.abs(a.Character.Humanoid.WalkSpeed - env.require(Config.GameConfig).BaseWalkSpeed * 1.4) < 0.01, a.Character.Humanoid.WalkSpeed)
check("retirer un équipement", ask(a, "ToggleEquip", "gloves2").ok and da.equipment.hands == nil)
check("équipement non possédé", not ask(a, "ToggleEquip", "wings3").ok)
local market = ask(a, "GetMarket")
check("marché", market.ok and #market.result.stock == 6)
local buy = ask(a, "BuyMarket", market.result.epoch, 1)
if not buy.ok then -- le marché a pu changer pendant le test
	market = ask(a, "GetMarket")
	buy = ask(a, "BuyMarket", market.result.epoch, 1)
end
check("achat au marché", buy.ok and buy.result.stock[1].sold, buy.message)
check("une seule fois", not ask(a, "BuyMarket", market.result.epoch, 1).ok)

section("Fusion")
local function giveMany(id, n)
	local list = {}
	for i = 1, n do
		list[i] = Creature.give(a, id, "Normal", 3)
	end
	return list
end
da.money = 1e12
local four = giveMany("pouflon", 4)
local preview = ask(a, "PreviewFusion", four)
check("aperçu", preview.ok and preview.result.outcomes[1].rarity == "Rare" and preview.result.outcomes[1].chance >= 75, preview.message)
local sum = 0
for _, outcome in ipairs(preview.result.outcomes) do
	sum += outcome.chance
end
check("total 100 %", math.abs(sum - 100) < 1e-6)
count = countOf(da.creatures)
local fused = ask(a, "Fuse", four)
check("fusion", fused.ok and countOf(da.creatures) == count - 3, fused.message)
check("ingrédients consommés", da.creatures[four[1]] == nil)
check("recharge active", not ask(a, "Fuse", giveMany("pouflon", 2)).ok)
check("raretés différentes refusées", not ask(a, "PreviewFusion", { giveMany("pouflon", 1)[1], giveMany("braisille", 1)[1] }).ok)
da.fusionReadyAt = 0
local secret = { giveMany("gouttalo", 1)[1], giveMany("lanternin", 1)[1] }
preview = ask(a, "PreviewFusion", secret)
check("recette secrète non révélée", preview.ok and preview.result.outcomes[1].secret and preview.result.outcomes[1].creature == nil)
fused = ask(a, "Fuse", secret)
check("recette secrète", fused.ok and fused.result.result.id == "vaporion" and fused.result.discovered, fused.message)
da.fusionReadyAt = 0
local cover = { giveMany("nuagin", 1)[1], giveMany("foudralion", 1)[1] }
fused = ask(a, "Fuse", cover)
check("recette du Lapilion", fused.ok and fused.result.result.id == "lapilion" and fused.result.discovered, fused.message)
check("Lapilion absent des Lucky Blocks", Creatures.ById.lapilion.source == "fusion" and not table.find(Creatures.ByRarity.Mythic, Creatures.ById.lapilion))
da.fusionReadyAt = 0
check("fusion avec créature volée impossible", not ask(a, "Fuse", { secret[1], secret[2] }).ok)

section("Rebirths et taille de la base")
local requirement = ask(a, "Rebirth", 1)
check("force insuffisante ou accepté", requirement.ok == (da.rebirths == 1))
for target = da.rebirths + 1, 13 do
	da.money = Rebirths.cost(target) * 2
	da.trainPower = Rebirths.powerRequired(target) * 2
	Economy.recalculate(a)
	local kept = countOf(da.creatures)
	local previousSlab = slab()
	local answer = ask(a, "Rebirth", target)
	check("Rebirth " .. target, answer.ok and da.rebirths == target, answer.message)
	check("créatures conservées", countOf(da.creatures) >= kept)
	if target <= 12 then
		check("base agrandie au Rebirth " .. target, slab().X > previousSlab.X and slab().Z > previousSlab.Z, slab())
	else
		check("taille maximale", slab() == previousSlab)
	end
	if target == 1 then
		check("10 % de l'argent conservé", da.money < Rebirths.cost(1) * 0.2, da.money)
		check("même numéro refusé", not ask(a, "Rebirth", 1).ok)
	end
end
check("18 places maximum", Rebirths.slots(13) == 18)
check("les bases ne se touchent pas", slab().X + 4 < Zones.Bases.spacing, slab().X)
for _ = 1, 18 do
	Creature.give(a, "solarion", "Normal", 1)
end
ask(a, "PlaceBest")
check("18 créatures placées", countOf(da.slots) == 18, countOf(da.slots))
check("18 modèles", #baseA.Creatures:GetChildren() == 18, #baseA.Creatures:GetChildren())

section("Décoration")
da.money = 1e15
check("thème verrouillé", not ask(a, "SetTheme", "og_" .. Creatures.ByRarity.OG[1].id).ok)
Creature.give(a, Creatures.ByRarity.OG[1].id, "Normal", 1)
check("thème OG débloqué par la créature", ask(a, "SetTheme", "og_" .. Creatures.ByRarity.OG[1].id).ok)
for _, category in ipairs(Decorations.Categories) do
	for _, option in ipairs(Decorations.Options[category.id]) do
		local answer = ask(a, "SetDecor", category.id, option.id)
		check("option " .. option.id, answer.ok and da.decor[category.id] == option.id, answer.message)
	end
	check("retour au thème " .. category.id, ask(a, "SetDecor", category.id, "theme").ok and da.decor[category.id] == nil)
end
check("mauvaise catégorie", not ask(a, "SetDecor", "floor", "statue_star").ok)
for _, theme in ipairs(Decorations.Themes) do
	da.themes[theme.id] = true
	check("thème " .. theme.id, ask(a, "SetTheme", theme.id).ok)
end

section("Codes")
for _, code in ipairs({ "SKYFUSION", "release", " WELCOME ", "FIRSTREBIRTH", "LUCKYDAY", "OGSECRET" }) do
	local answer = ask(a, "RedeemCode", code)
	check("code " .. code, answer.ok, answer.message)
	check("code réutilisé " .. code, not ask(a, "RedeemCode", code).ok)
end
check("code inconnu", not ask(a, "RedeemCode", "GRATUIT").ok)

section("Missions, connexion, temps de jeu, collection")
check("3 missions du jour", countOf(da.quests.daily) == 3 and countOf(da.quests.weekly) == 3)
for id, entry in pairs(table.clone(da.quests.daily)) do
	check("mission non finie", entry.progress >= 1 or not ask(a, "ClaimQuest", id).ok)
	entry.progress = 1e9
	local answer = ask(a, "ClaimQuest", id)
	check("mission " .. id, answer.ok, answer.message)
	check("mission déjà prise", not ask(a, "ClaimQuest", id).ok)
end
check("connexion", ask(a, "ClaimLogin").ok)
check("connexion une fois par jour", not ask(a, "ClaimLogin").ok)
check("succès", ask(a, "ClaimAchievement", "a_rebirth").ok)
da.playtime.seconds = 400
check("temps de jeu", ask(a, "ClaimPlaytime", 1).ok and not ask(a, "ClaimPlaytime", 1).ok)
check("collection incomplète", not ask(a, "ClaimCollection", "Divine").ok)
for _, creature in ipairs(Creatures.ByRarity.Common) do
	da.index[creature.id] = { Normal = true }
end
local multBefore = Economy.values(a).incomeMult
check("collection complète", ask(a, "ClaimCollection", "Common").ok and da.indexClaimed.Common)
check("bonus permanent", Economy.values(a).incomeMult > multBefore or Economy.values(a).incomeMult > 1)
for _, list in ipairs({ Quests.Login, Quests.AchievementRewards, { Rebirths.DefaultReward } }) do
	for _, rewards in ipairs(list) do
		check("texte de récompense", #RewardText.list(rewards, 10) > 0)
	end
end

section("Monde : machines, cristaux, coffres, niveaux")
local tags = game:GetService("CollectionService")
local root = a.Character.HumanoidRootPart
local promptService = game:GetService("ProximityPromptService")
local function prompts(attribute)
	local list = {}
	for _, object in game:GetService("Workspace"):GetDescendants() do
		if object:IsA("ProximityPrompt") and object:GetAttribute(attribute) ~= nil then
			table.insert(list, object)
		end
	end
	return list
end
local trainable = tags:GetTagged("TrainMachine")
check("une machine par base et par niveau", #trainable == 10, #trainable)
for _, model in ipairs(trainable) do
	local machine = Zones.MachineById[model:GetAttribute("MachineId")]
	da.trainPower = math.max(da.trainPower, machine.power)
	Economy.recalculate(a)
	root.CFrame = env.globals.CFrame.new(model.PrimaryPart.CFrame.Position + env.globals.Vector3.new(0, 4, 0))
	wait(3)
	local training = da.trainPower
	local seconds = da.stats.machineSeconds
	wait(4)
	check("entraînement " .. machine.id, da.trainPower > training and da.stats.machineSeconds > seconds)
end
local chests = prompts("Chest")
check("5 coffres", #chests == 5, #chests)
for _, prompt in ipairs(chests) do
	local id = prompt:GetAttribute("Chest")
	root.CFrame = env.globals.CFrame.new(prompt.Parent.CFrame.Position + env.globals.Vector3.new(0, 0, 500))
	env.signalOf(promptService, "PromptTriggered"):Fire(prompt, a)
	wait(0.5)
	check("coffre trop loin " .. id, da.chests[id] == nil)
	root.CFrame = env.globals.CFrame.new(prompt.Parent.CFrame.Position + env.globals.Vector3.new(0, 2, 5))
	local stat = da.stats.chests
	env.signalOf(promptService, "PromptTriggered"):Fire(prompt, a)
	env.signalOf(promptService, "PromptTriggered"):Fire(prompt, a)
	wait(1)
	check("coffre " .. id, da.chests[id] ~= nil and da.stats.chests == stat + 1)
end
local crystals = prompts("Crystal")
check("cristaux présents", #crystals >= 10, #crystals)
root.CFrame = env.globals.CFrame.new(crystals[1].Parent.CFrame.Position)
local harvested = da.stats.crystals
env.signalOf(promptService, "PromptTriggered"):Fire(crystals[1], a)
env.signalOf(promptService, "PromptTriggered"):Fire(crystals[1], a)
wait(1)
check("cristal récolté une fois", da.stats.crystals == harvested + 1, da.stats.crystals - harvested)
check("plus aucun portail", #prompts("Portal") == 0)
check("créatures dans les niveaux", countOf(Mob.list()) == #Zones.List * Zones.Mob.count, countOf(Mob.list()))
for number, mob in pairs(Mob.list()) do
	local allowed = false
	for _, entry in ipairs(mob.zone.mobs) do
		allowed = allowed or entry[1] == mob.id
	end
	check("créature " .. number .. " à sa place", allowed and Zones.at(mob.home) == mob.zone and Creatures.ById[mob.id] ~= nil)
end
local function mobOf(zoneId)
	for number, mob in pairs(Mob.list()) do
		if mob.zone.id == zoneId then
			return number, mob
		end
	end
	return nil
end
for _, zone in ipairs(Zones.List) do
	local number, mob = mobOf(zone.id)
	root.CFrame = env.globals.CFrame.new(mob.home + env.globals.Vector3.new(0, 500, 0))
	check("trop loin pour frapper " .. zone.id, not ask(a, "HitMob", number).ok and mob.hp == mob.max)
	root.CFrame = env.globals.CFrame.new(mob.home + env.globals.Vector3.new(3, 3, 0))
	wait(2)
	check("assez fort pour rester " .. zone.id, Zones.at(root.CFrame.Position) == zone)
	local beaten, money, hits = da.stats.mobs or 0, da.money, 0
	while Mob.list()[number] and hits < 60 do
		hits += 1
		ask(a, "HitMob", number)
	end
	check("trois coups au minimum " .. zone.id, hits >= Zones.Mob.minHits and Mob.list()[number] == nil, hits)
	check("récompense " .. zone.id, da.stats.mobs == beaten + 1 and da.money > money)
	check("battue une seule fois " .. zone.id, not ask(a, "HitMob", number).ok)
end
wait(Zones.Mob.respawn + 2)
check("les créatures reviennent", countOf(Mob.list()) == #Zones.List * Zones.Mob.count, countOf(Mob.list()))
check("numéro invalide", not ask(a, "HitMob", -1).ok and not ask(a, "HitMob", "1").ok)
check("dégâts bornés", Mob.damage(0, 400) == 10 and Mob.damage(1e12, 300) == 100)
check("retour à la base", ask(a, "GoHome").ok)
check("tous les panneaux", #prompts("Panel") >= 4, #prompts("Panel"))

section("Deuxième joueur et isolation")
local b = mocks.join(102)
wait(3)
local db = Data.get(b)
check("base 2", select(2, Base.baseOf(b)) == 2)
local mine = next(da.creatures)
check("B ne peut pas placer la créature de A", not ask(b, "PlaceCreature", mine, 1).ok)
check("B ne peut pas vendre la créature de A", not ask(b, "SellCreatures", { mine }).ok)
local lavaNumber, lava = mobOf("volcan")
local rootB = b.Character.HumanoidRootPart
rootB.CFrame = env.globals.CFrame.new(lava.home)
check("B n'est pas assez fort pour frapper", not mocks.request(b, "HitMob", lavaNumber).ok and lava.hp == lava.max)
wait(2)
check("B est ramené devant la porte", Zones.at(rootB.CFrame.Position) == nil, rootB.CFrame.Position)
check("action inconnue", not mocks.request(b, "GiveMoney", 1e9).ok)
local refused = 0
for _ = 1, 80 do
	if not mocks.request(b, "GetState").ok then
		refused += 1
	end
end
check("limite de fréquence", refused > 60, refused)
check("abus : déconnexion", mocks.kicked[#mocks.kicked] and mocks.kicked[#mocks.kicked].player == b)

section("Serveur complet")
local others = {}
for i = 103, 105 do
	table.insert(others, mocks.join(i))
end
wait(3)
check("5 bases occupées", select(2, Base.baseOf(others[3])) == 5)
local extra = mocks.join(106)
wait(2)
check("6e joueur refusé", mocks.kicked[#mocks.kicked].player == extra and Data.get(extra) == nil)
mocks.leave(extra)

section("Un million de codes promo")
local Codes = env.require(services.CodeService)
local PromoCodes = env.require(Config.PromoCodes)
check("exactement 1 000 000 de codes", PromoCodes.Total == 1000000, PromoCodes.Total)
check("les 8 raretés ont des codes", #PromoCodes.List == #Rarities.List)
check("codes prêts", Codes.ready())
local seenCodes, wrong, doubles = {}, 0, 0
for i = 0, 999999, 487 do
	local code = Codes.code(i)
	wrong += if Codes.numberOf(code) == i and #code == 18 then 0 else 1
	doubles += if seenCodes[code] then 1 else 0
	seenCodes[code] = true
end
check("codes valides et relus", wrong == 0, wrong)
check("codes tous différents", doubles == 0, doubles)
check("code inventé refusé", Codes.numberOf("SKY-AAAA-AAAA-AAAA") == nil)
local common = Codes.code(12)
check("code modifié refusé", Codes.numberOf(string.sub(common, 1, 17) .. (if string.sub(common, 18) == "A" then "B" else "A")) == nil)
local codeBlocks = da.blocks.Legendary or 0
local legendary = PromoCodes.ById.Legendary.first + 5
local redeemed = ask(a, "RedeemCode", string.lower(Codes.code(legendary)))
check("code légendaire accepté", redeemed.ok and redeemed.result.rarity == "Legendary" and da.blocks.Legendary == codeBlocks + 1, redeemed.message)
check("même code refusé", not ask(a, "RedeemCode", Codes.code(legendary)).ok)
local unique = Codes.code(PromoCodes.ById.OG.first)
local otherPlayer = others[3]
check("code OG : premier joueur servi", ask(a, "RedeemCode", unique).ok)
local late = ask(otherPlayer, "RedeemCode", unique)
check("code OG : le deuxième arrive trop tard", not late.ok and string.find(late.message, "Trop tard") ~= nil, late.message)
check("code raté non décompté", (Data.get(otherPlayer).codesDay.count or 0) == 0 and countOf(Data.get(otherPlayer).codes) == 0)
for i = 1, PromoCodes.PerDay - 2 do
	check("code du jour " .. i, ask(a, "RedeemCode", Codes.code(100 + i)).ok)
end
local tooMany = ask(a, "RedeemCode", Codes.code(200))
check("limite par jour", not tooMany.ok and string.find(tooMany.message, "par jour") ~= nil, tooMany.message)
mocks.timeOffset += 86400
check("nouveau jour, nouveaux codes", ask(a, "RedeemCode", Codes.code(200)).ok)

section("Panneau admin")
local Events = env.require(services.EventService)
local Boss = env.require(services.BossService)
local BossConfig = env.require(Config.Boss)
local Wild = env.require(services.WildService)
local AdminEvents = env.require(Config.AdminEvents)
local owner, pal = others[1], others[2]
local dp, downer = Data.get(pal), Data.get(owner)
local function admin(command, payload)
	return ask(owner, "Admin", command, payload or {})
end
check("état admin envoyé au propriétaire", ask(owner, "GetState").result.admin == true)
check("les autres ne sont pas admin", ask(pal, "GetState").result.admin == false)
local palMoney = dp.money
for _, command in ipairs({ "info", "money", "give", "ban", "event", "codes", "say" }) do
	check("refusé sans être admin : " .. command, not ask(pal, "Admin", command, { target = 104, amount = 1e9, id = "money", minutes = 5, rarity = "OG", page = 1, text = "x" }).ok)
end
check("rien gagné en trichant", dp.money < palMoney + 1e8 and next(mocks.banned) == nil)
local info = admin("info")
check("liste des joueurs", info.ok and #info.result.players >= 4, info.message)
check("commande inconnue", not admin("nimporte").ok)
check("argument invalide", not ask(owner, "Admin", "money", "texte").ok)
check("donner un brainrot", admin("give", { target = 104, id = "pizzarino", variant = "Diamond", level = 7, amount = 2 }).ok)
local gifts = 0
for _, item in pairs(dp.creatures) do
	gifts += if item.id == "pizzarino" and item.variant == "Diamond" and item.level == 7 then 1 else 0
end
check("brainrots reçus", gifts == 2, gifts)
for _, bad in ipairs({ { target = 104, id = "nexistepas", variant = "Normal", level = 1, amount = 1 }, { target = 104, id = "tostino", variant = "Faux", level = 1, amount = 1 }, { target = 104, id = "tostino", variant = "Normal", level = 99, amount = 1 }, { target = 104, id = "tostino", variant = "Normal", level = 1, amount = 1e6 }, { target = 42, id = "tostino", variant = "Normal", level = 1, amount = 1 }, {} }) do
	check("don invalide refusé", not admin("give", bad).ok)
end
check("mettre l'argent", admin("money", { target = 104, amount = 12345, set = true }).ok and dp.money >= 12345 and dp.money < 1e8, dp.money)
palMoney = dp.money
check("donner de l'argent", admin("money", { target = 104, amount = 5e9 }).ok and dp.money >= palMoney + 5e9)
for _, bad in ipairs({ -5, 0 / 0, math.huge, "10" }) do
	check("montant refusé " .. tostring(bad), not admin("money", { target = 104, amount = bad }).ok)
end
local rares = dp.blocks.Rare or 0
check("offrir des blocs", admin("blocks", { target = 104, id = "Rare", amount = 3 }).ok and dp.blocks.Rare == rares + 3)
check("offrir à tout le monde", admin("blocks", { target = 0, id = "Rare", amount = 1 }).ok and dp.blocks.Rare == rares + 4 and (downer.blocks.Rare or 0) >= 1)
check("mettre les Rebirths", admin("rebirths", { target = 104, amount = 12 }).ok and dp.rebirths == 12 and Base.baseOf(pal):GetAttribute("Rebirths") == 12)
check("redescendre les Rebirths", admin("rebirths", { target = 104, amount = 0 }).ok and dp.rebirths == 0 and Base.baseOf(pal):GetAttribute("Rebirths") == 0)
for slot in pairs(dp.slots) do
	check("aucune créature sur une place fermée", tonumber(slot) <= Rebirths.slots(0), slot)
end
check("bonus", admin("boost", { target = 104, kind = "income", minutes = 5 }).ok)
check("bonus invalide", not admin("boost", { target = 104, kind = "vol", minutes = 5 }).ok)
check("faire venir", admin("move", { target = 104, bring = true }).ok and (pal.Character:GetPivot().Position - owner.Character:GetPivot().Position).Magnitude < 15)
check("aller voir", admin("move", { target = 104, bring = false }).ok)
check("geler", admin("freeze", { target = 104 }).ok and pal.Character.HumanoidRootPart.Anchored)
check("dégeler", admin("freeze", { target = 104 }).ok and not pal.Character.HumanoidRootPart.Anchored)
check("impossible de geler un admin", not admin("freeze", { target = 103 }).ok)
check("impossible de bannir un admin", not admin("ban", { target = 103, days = 1 }).ok)
check("impossible de bannir tout le monde", not admin("ban", { target = 0, days = 1 }).ok)
mocks.outbox = {}
check("annonce", admin("say", { text = "Salut, pas méchant", all = true }).ok)
local heard
for _, message in ipairs(mocks.outbox) do
	if message.event == "Effect" and message.args[1] == "Announce" then
		heard = message.args[2].text
	end
end
check("annonce filtrée par Roblox", heard == "Salut, pas #######", heard)
check("annonce envoyée aux autres serveurs", #mocks.published == 1)
mocks.onMessage({ Data = { job = "autre-serveur", action = "event", payload = { id = "money", seconds = 60 } } })
check("événement reçu d'un autre serveur", Events.mult("income") >= 5)
mocks.onMessage({ Data = { job = mocks.jobId, action = "stop", payload = {} } })
check("son propre message est ignoré", Events.mult("income") >= 5)
check("tout arrêter", admin("stop").ok and Events.mult("income") < 5)
local incomeBefore = Economy.values(pal).income
for _, event in ipairs(AdminEvents.List) do
	check("admin abuse : " .. event.name, admin("event", { id = event.id, minutes = 5 }).ok)
end
check("argent x5 appliqué", Economy.values(pal).income >= incomeBefore * 2, Economy.values(pal).income / incomeBefore)
check("lune : gravité", game:GetService("Workspace").Gravity < 100)
check("géants", pal.Character:GetScale() > 2)
check("événements envoyés", #ask(pal, "GetState").result.live.events == #AdminEvents.List)
check("événement inconnu", not admin("event", { id = "rien", minutes = 5 }).ok)
admin("stop")
wait(2)
check("gravité normale", game:GetService("Workspace").Gravity > 100)
check("taille normale", math.abs(pal.Character:GetScale() - 1) < 0.01)
check("pluie de blocs", admin("event", { id = "blocks", minutes = 1 }).ok)
check("invasion", admin("event", { id = "invasion", minutes = 1 }).ok and Wild.count() == 12, Wild.count())
check("lâcher un brainrot", admin("wild", { id = "lavatrico", variant = "Golden", amount = 1 }).ok and Wild.count() == 13)
local target
for _, model in ipairs(game:GetService("Workspace").SkyFusionWild:GetChildren()) do
	if model:GetAttribute("Creature") == "lavatrico" or string.find(model:GetFullName(), "lavatrico") or (model:FindFirstChild("Label") and string.find(model.Label.TextLabel.Text, Creatures.ById.lavatrico.name)) then
		target = model
	end
end
check("brainrot visible sur la place", target ~= nil)
local wildPrompt = target:FindFirstChildWhichIsA("ProximityPrompt", true)
pal.Character.HumanoidRootPart.CFrame = target:GetPivot()
a.Character.HumanoidRootPart.CFrame = target:GetPivot()
local held = countOf(dp.creatures)
env.signalOf(game:GetService("ProximityPromptService"), "PromptTriggered"):Fire(wildPrompt, pal)
env.signalOf(game:GetService("ProximityPromptService"), "PromptTriggered"):Fire(wildPrompt, a)
check("le premier l'attrape, une seule fois", countOf(dp.creatures) == held + 1 and Wild.count() == 12)
check("maximum 30 sur la place", admin("wild", { id = "tostino", variant = "Normal", amount = 20 }).ok and Wild.count() == 30, Wild.count())
check("place pleine refusée", not admin("wild", { id = "tostino", variant = "Normal", amount = 1 }).ok)
local listing = admin("codes", { rarity = "OG", page = 13 })
check("liste des codes", listing.ok and #listing.result.codes == 4 and listing.result.pages == 13, listing.message)
check("le code montré marche", listing.ok and Codes.numberOf(listing.result.codes[1].code) == listing.result.codes[1].number - 1)
check("page inexistante", not admin("codes", { rarity = "OG", page = 14 }).ok)

section("Boss")
local function bossDrops()
	return ask(pal, "GetState").result.live.boss
end
check("boss lancé", admin("event", { id = "boss", minutes = 1 }).ok and Boss.view().hp ~= nil)
check("vie envoyée au client", bossDrops().max == Boss.view().max)
pal.Character.HumanoidRootPart.CFrame = Base.spawnCFrame(pal)
check("trop loin pour frapper", not ask(pal, "HitBoss").ok)
pal.Character.HumanoidRootPart.CFrame = CFrame_new(BossConfig.position)
local fullHp, hitCount = Boss.view().hp, 0
check("frapper", ask(pal, "HitBoss").ok and Boss.view().hp < fullHp)
local palBlocks, rewardMoney = countOf(dp.blocks), dp.money
while Boss.view().hp and hitCount < 900 do
	hitCount += 1
	if not mocks.request(pal, "HitBoss").ok then
		wait(0.3)
	end
end
check("boss vaincu", Boss.view().hp == nil, hitCount)
check("récompense du boss", dp.money > rewardMoney and countOf(dp.blocks) >= palBlocks)
check("boss absent : rien à frapper", not ask(pal, "HitBoss").ok)
check("boss relançable", Boss.spawn() and not Boss.spawn())
wait(BossConfig.duration + 5)
check("le boss s'enfuit", Boss.view().hp == nil)
check("bannir", admin("ban", { target = 104, days = 1 }).ok and mocks.banned[104] == 86400)
check("débannir", admin("unban", { id = 104 }).ok and mocks.banned[104] == nil)
check("exclure", admin("kick", { target = 104 }).ok and mocks.kicked[#mocks.kicked].player == pal)
check("journal rempli", #admin("info").result.journal > 15)

section("Sauvegarde et rechargement")
local snapshotMoney, rebirthsA, creaturesA = da.money, da.rebirths, countOf(da.creatures)
mocks.leave(a)
wait(4)
check("base libérée", baseA:GetAttribute("OwnerId") == nil and baseA:GetAttribute("Rebirths") == 0 and slab() == startSlab and baseA:FindFirstChild("Creatures") == nil)
local saved = mocks.stores.SkyFusion_Players_v1.player_101
check("profil écrit et verrou libéré", saved ~= nil and saved.session == nil)
a = mocks.join(101)
wait(4)
da = Data.get(a)
check("argent retrouvé", da.money >= snapshotMoney, da.money)
check("Rebirths retrouvés", da.rebirths == rebirthsA)
check("créatures retrouvées", countOf(da.creatures) == creaturesA, countOf(da.creatures))
check("code toujours utilisé", not ask(a, "RedeemCode", "SKYFUSION").ok)
check("créature de départ non redonnée", countOf(da.creatures) == creaturesA)
check("grande base reconstruite", Base.baseOf(a):GetAttribute("Rebirths") == 12)

section("Gains hors ligne")
da.reserve = 5000 -- ancienne sauvegarde avec un collecteur
local held = da.money
mocks.leave(a)
wait(3)
mocks.timeOffset += 3600
a = mocks.join(101)
wait(4)
da = Data.get(a)
check("ancien collecteur vidé dans le compte", da.reserve == 0)
local gained = da.money - held
check("gains pendant l'absence", gained > Economy.values(a).income * 600, gained)

section("Verrou de session et pannes")
mocks.stores.SkyFusion_Players_v1.player_200 = { data = { money = 77 }, session = { job = "autre-serveur", time = mocks.os.time() + 600 } }
mocks.leave(others[1])
wait(2)
local locked = mocks.join(200)
wait(20)
check("profil verrouillé non chargé", Data.get(locked) == nil)
wait(40)
check("joueur prévenu", mocks.kicked[#mocks.kicked].player == locked)
check("données de l'autre serveur intactes", mocks.stores.SkyFusion_Players_v1.player_200.data.money == 77)
mocks.leave(locked)
mocks.stores.SkyFusion_Players_v1.player_201 = { data = { money = 5, creatures = { x = { id = "nexistepas" }, y = { id = "nuagin", variant = "???", level = 999 } }, slots = { ["1"] = "x", ["2"] = "y", ["3"] = "y" } } }
local damaged = mocks.join(201)
wait(4)
local dd = Data.get(damaged)
check("profil abîmé réparé", dd ~= nil and dd.creatures.x == nil and dd.creatures.y.level == 50 and dd.creatures.y.variant == "Normal" and countOf(dd.slots) <= 2)
mocks.leave(damaged)
wait(2)
mocks.failStores = true
local unlucky = mocks.join(202)
wait(40)
check("panne : joueur déconnecté, rien d'écrasé", Data.get(unlucky) == nil and mocks.stores.SkyFusion_Players_v1.player_202 == nil)
mocks.failStores = false
mocks.leave(unlucky)

section("Classements")
wait(260)
for _, board in ipairs({ "income", "power", "fortune", "rebirths" }) do
	local content = mocks.stores["SkyFusion_Top_" .. board .. "_v1"]
	check("classement " .. board, content ~= nil and countOf(content) >= 1)
end
local boards = ask(a, "GetLeaderboards")
check("liste triée avec noms", boards.ok and boards.result.power[1].name == "Joueur101", boards.ok and boards.result.power[1] and boards.result.power[1].name)
local value = 1.234e33
check("encodage réversible", math.abs(Leaderboard.decode(Leaderboard.encode(value)) / value - 1) < 1e-6)

section("Arrêt du serveur")
mocks.onClose()
check("tous les profils libérés", #Data.loaded() == 0)
for key, entry in pairs(mocks.stores.SkyFusion_Players_v1) do
	check("verrou libéré " .. key, entry.session == nil or key == "player_200")
end

local unexpected = {}
for _, text in ipairs(warnings) do
	if not string.find(text, "panne %(test%)") then
		table.insert(unexpected, text)
	end
end
check("aucun avertissement inattendu", #unexpected == 0, unexpected[1])
check("aucune erreur de script", #env.errors == 0, env.errors[1])
print(string.format("%d vérifications, %d échec(s)", checks, failures))
return failures
end

local ok, result = xpcall(run, function(err)
	return tostring(err) .. "\n" .. debug.traceback()
end)
if not ok then
	print(result)
end
require("@lune/process").exit(if ok and result == 0 then 0 else 1)
