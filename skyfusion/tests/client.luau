--[[
	Test de l'interface : exécute le vrai UIController relié au vrai serveur, puis clique sur les boutons.
	Utilisation : lune run tests/client [dossier d'export des écrans] [pc|phone]
]]
local fs = require("@lune/fs")
local process = require("@lune/process")
local task = require("@lune/task")
local roblox = require("@lune/roblox")
local env = require("./env")
local mocks = require("./mocks")
local client = require("./client_mocks")
local export = require("./ui_export")

local function run()
local game = env.load("build/SKYFUSION.rbxl")
mocks.install(game)
mocks.speed = 80
local warnings = {}
env.onWarn = function(...)
	table.insert(warnings, table.concat({ ... }, " "))
end
local folder, device = process.args[1], process.args[2] or "pc"
if device == "phone" then
	client.viewport = roblox.Vector2.new(844, 390)
	client.touch = true
end

local checks, failures = 0, 0
local function check(name, condition, detail)
	checks += 1
	if not condition then
		failures += 1
		print("  ÉCHEC  " .. name .. (if detail ~= nil then "  -> " .. tostring(detail) else ""))
	end
end
local function wait(seconds)
	task.wait(seconds / mocks.speed)
end
-- Toute erreur de script est rattachée à l'étape qui l'a causée.
local function healthy(step)
	check("sans erreur : " .. step, #env.errors == 0 and #warnings == 0, env.errors[1] or warnings[1])
	table.clear(env.errors)
	table.clear(warnings)
end

local server = game:GetService("ServerScriptService"):FindFirstChild("SkyFusionServer")
local services = server.Services
env.run(server:FindFirstChild("Main"))
local Data = env.require(services.DataService)
local Economy = env.require(services.EconomyService)
local player = mocks.join(101)
local gui = client.install(game, player)
wait(3)
local data = Data.get(player)
healthy("démarrage du serveur")

local Client = gui.Client
task.spawn(env.guard(function()
	env.run(Client.UIController)
end))
wait(8)
healthy("démarrage du client")
local State = env.require(Client.Lib.State)
local App = env.require(Client.Lib.App)
check("état reçu", State.ready and math.abs(State.stats.money - data.money) < 200)
check("écran de chargement retiré", gui:FindFirstChild("Loading") == nil)
local hud = gui:FindFirstChild("Hud")
check("écran principal affiché", hud ~= nil)
check("récompense de connexion proposée", App.current == "Rewards")

local shots = {}
local function shot(name)
	if folder then
		wait(1)
		fs.writeFile(folder .. "/" .. device .. "_" .. name .. ".json", export(gui, client.viewport))
		table.insert(shots, name)
	end
end

-- ===== Outils =====
local function label(button)
	local texts = {}
	for _, item in ipairs(button:GetDescendants()) do
		if item:IsA("TextLabel") and item.Text ~= "" then
			table.insert(texts, item.Text)
		end
	end
	return table.concat(texts, " ")
end
local function visible(item)
	while item and item ~= gui do
		if item:IsA("GuiObject") and not item.Visible then
			return false
		end
		item = item.Parent
	end
	return item == gui
end
local function find(root, text)
	for _, item in ipairs(root:GetDescendants()) do
		if item:IsA("TextButton") and item.Name == "Face" and visible(item) and string.find(label(item), text, 1, true) then
			return item
		end
	end
	return nil
end
local function press(root, text)
	local button = find(root, text)
	check("bouton présent : " .. text, button ~= nil)
	if button then
		client.click(button)
		wait(6) -- respecte la limite de fréquence du serveur
	end
end
local function body(id)
	return gui:FindFirstChild("Panel_" .. id).Sheet.Body
end
local function closeStage()
	for _ = 1, 3 do
		local stage = gui:FindFirstChild("Stage")
		if stage then
			wait(3)
			local button = find(stage, "Continuer") or find(stage, "Voir ma base")
			if button then
				client.click(button)
			end
			wait(1)
		end
	end
	check("animation refermée", gui:FindFirstChild("Stage") == nil)
end

shot("recompenses")
press(body("Rewards"), "Récupérer le jour")
check("récompense de connexion reçue", data.login.claimed == true or State.quests.login.claimed == true)
client.click(gui:FindFirstChild("Panel_Rewards").Sheet.Header.Close.Face)
wait(1)
check("la croix ferme le panneau", App.current == nil)
healthy("récompense de connexion")
local Notifier = env.require(Client.Lib.Notifier)
Notifier.show("Récompense récupérée : 2 x Rare Lucky Block", "reward")
Notifier.show("Il te manque $1.2K pour cet achat.", "error")
shot("accueil")

-- ===== Les dix boutons et le voyage =====
local ids = { "Shop", "Creatures", "Fusion", "Rebirth", "Decoration", "Leaderboards", "Codes", "Missions", "Rewards", "Settings" }
for _, id in ipairs(ids) do
	client.click(hud.Menu[id].Hit)
	wait(3)
	local panel = gui:FindFirstChild("Panel_" .. id)
	check("le bouton ouvre " .. id, App.current == id and panel ~= nil and panel.Visible)
	healthy("ouverture de " .. id)
	client.click(hud.Menu[id].Hit)
	wait(1)
	check("le bouton referme " .. id, App.current == nil)
end

-- ===== Boutique =====
client.click(hud.Stats.Objective.Hit)
wait(2)
check("l'objectif mène à la boutique", App.current == "Shop")
Economy.addMoney(player, 1e6)
wait(2)
local count = State.creatureCount()
press(body("Shop"), "Ouvrir x1")
shot("ouverture")
wait(4)
shot("resultat")
check("créature obtenue", State.creatureCount() == count + 1, State.creatureCount())
press(gui.Stage, "Ouvrir encore x1")
closeStage()
press(body("Shop"), "Ouvrir x3")
wait(4)
shot("resultat3")
closeStage()
check("cinq créatures de plus", State.creatureCount() == count + 5, State.creatureCount())
for _, id in ipairs({ "Rare", "Epic", "OG", "Common" }) do
	client.click(body("Shop").Blocks.Frame[id].Hit)
	wait(1)
end
shot("lucky")
healthy("Lucky Blocks")
press(body("Shop"), "Marché")
wait(2)
shot("marche")
local before = State.creatureCount()
local bought = false
for _, item in ipairs(body("Shop").Market:GetDescendants()) do
	if not bought and item:IsA("TextButton") and item.Name == "Face" and string.find(label(item), "$", 1, true) and item.Parent.BackgroundColor3 ~= env.require(Client.Lib.Theme).button.gray.lip then
		client.click(item)
		wait(6)
		bought = State.creatureCount() == before + 1
	end
end
check("achat au marché", bought)
healthy("marché")
press(body("Shop"), "Power Shop")
shot("power")
press(body("Shop"), "quipement")
shot("equipement")
healthy("Power Shop")

Economy.addMoney(player, 1e15)
wait(2)
-- Achète une fois chaque article affiché dans chaque catégorie.
local PowerShop = env.require(game:GetService("ReplicatedStorage").SkyFusion.Config.PowerShop)
local power = body("Shop").Power
for _, category in ipairs(PowerShop.Categories) do
	press(power, category.name)
	for _, item in ipairs(PowerShop.List) do
		if item.kind == category.id and not item.rebirth then
			local card = power.ScrollingFrame:FindFirstChild(item.id)
			check("carte affichée : " .. item.id, card ~= nil)
			client.click(card.Button.Face)
			wait(4)
			check("achat : " .. item.id, if item.kind == "upgrade" then (State.shop.upgrades[item.id] or 0) == 1 else State.shop.items[item.id] == true, client.answer.message)
		end
	end
end
healthy("achats au Power Shop")
App.close()
wait(1)

-- ===== Créatures =====
client.click(hud.Menu.Creatures.Hit)
wait(2)
local creatures = body("Creatures")
press(creatures, "Placer les meilleures")
local placed = 0
for _ in pairs(State.slots) do
	placed += 1
end
check("places remplies", placed == math.min(6, State.creatureCount()), placed)
shot("creatures")
press(creatures, "+1 · ")
press(creatures, "+10 · ")
check("montée de niveau", (client.calls.LevelUp or 0) == 2 and client.answer.ok, client.answer.message)
client.click(creatures.Slots.Frame.Slot1)
press(creatures, "Retirer de la base")
check("créature retirée", client.last == "UnplaceCreature" and client.answer.ok)
press(creatures, "Placer dans la base")
check("créature replacée", client.last == "PlaceCreature" and client.answer.ok)
press(creatures, "Vendre (")
shot("vente")
client.click(creatures.Inventory:FindFirstChildWhichIsA("TextButton", true))
press(creatures, "Annuler")
press(creatures, "Tri : ")
press(creatures, "Toutes")
for _ = 1, 8 do
	press(creatures, "")
end
healthy("panneau des créatures")
App.close()
wait(1)

-- ===== Fusion =====
for uid in pairs(State.creatures) do
	if State.creatures[uid].locked then
		mocks.request(player, "LockCreature", uid, false)
		wait(3)
	end
end
client.click(hud.Menu.Fusion.Hit)
wait(2)
local fusion = body("Fusion")
-- Trois créatures identiques suffisent pour tester la réaction ordinaire.
local Creature = env.require(services.CreatureService)
local id = nil
for _, def in ipairs(env.require(game:GetService("ReplicatedStorage").SkyFusion.Config.Creatures).List) do
	id = id or (if def.rarity == "Legendary" then def.id else nil)
end
for _ = 1, 3 do
	Creature.give(player, id, "Normal", 1)
end
wait(3)
local cards = {}
for _, item in ipairs(fusion.Lab.Inventory:GetDescendants()) do
	if item.Name == "Hit" and visible(item) then
		table.insert(cards, item)
	end
end
for i = 1, 3 do
	client.click(cards[i])
	wait(5)
end
shot("fusion")
before = State.creatureCount()
press(fusion.Lab.Result, "Fusionner")
wait(3)
shot("fusion_resultat")
closeStage()
check("fusion réalisée", State.creatureCount() == before - 2, State.creatureCount() - before)
press(fusion, "Recettes secrètes")
shot("recettes")
healthy("fusion")
App.close()
wait(1)

-- ===== Rebirth =====
Economy.addTraining(player, 1e9)

wait(2)
client.click(hud.Menu.Rebirth.Hit)
wait(2)
shot("rebirth")
client.click(find(body("Rebirth"), "Lancer le Rebirth 1"))
wait(1)
check("le premier clic ne fait que demander confirmation", State.stats.rebirths == 0)
client.click(find(body("Rebirth"), "Appuie encore"))
wait(4)
check("Rebirth effectué", State.stats.rebirths == 1, client.answer.message)
shot("rebirth_anim")
closeStage()
healthy("Rebirth")

-- ===== Décoration =====
Economy.addMoney(player, 1e12)
-- Une créature OG débloque un thème complet.
for _, def in ipairs(env.require(game:GetService("ReplicatedStorage").SkyFusion.Config.Creatures).List) do
	id = if def.rarity == "OG" then def.id else id
end
Creature.give(player, id, "Normal", 1)
wait(3)
client.click(hud.Menu.Decoration.Hit)
wait(3)
shot("deco")
local deco = body("Decoration")
press(deco, "Appliquer")
check("thème appliqué", client.last == "SetTheme" and client.answer.ok, client.answer.message)
local Decorations = env.require(game:GetService("ReplicatedStorage").SkyFusion.Config.Decorations)
for _, category in ipairs(Decorations.Categories) do
	press(deco, category.name)
	local option = Decorations.Options[category.id][1]
	client.click(deco.ScrollingFrame[option.id].Button.Face)
	wait(5)
	check("décor acheté et posé : " .. category.id, State.decor.current[category.id] == option.id, client.answer.message)
end
shot("deco_options")
healthy("décoration")
App.close()
wait(1)

-- ===== Codes =====
client.click(hud.Menu.Codes.Hit)
wait(2)
local box = body("Codes"):FindFirstChild("CodeBox", true)
box.Text = "mauvais"
press(body("Codes"), "Valider")
check("code faux refusé", not client.answer.ok)
box.Text = "skyfusion"
press(body("Codes"), "Valider")
check("code accepté", client.answer.ok, client.answer.message)
shot("codes")
box.Text = "SKYFUSION"
press(body("Codes"), "Valider")
check("code refusé la deuxième fois", not client.answer.ok)
healthy("codes")
App.close()
wait(1)

-- ===== Missions et récompenses =====
client.click(hud.Menu.Missions.Hit)
wait(2)
shot("missions")
press(body("Missions"), "Succès")
shot("succes")
press(body("Missions"), "Récupérer")
check("succès récupéré", client.last == "ClaimAchievement" and client.answer.ok, client.answer.message)
press(body("Missions"), "De la semaine")
press(body("Missions"), "Du jour")
App.close()
client.click(hud.Menu.Rewards.Hit)
wait(2)
press(body("Rewards"), "Temps de jeu")
shot("temps")
press(body("Rewards"), "Collection")
shot("collection")
press(body("Rewards"), "Légendaire")
healthy("missions et récompenses")
App.close()

-- ===== Classements, paramètres, voyage =====
wait(200)
client.click(hud.Menu.Leaderboards.Hit)
wait(3)
check("classement rempli", #State.boards.income >= 1)
shot("classements")
for _, name in ipairs({ "Force", "Fortune", "Rebirths", "Revenus" }) do
	press(body("Leaderboards"), name)
end
healthy("classements")
client.click(hud.Menu.Settings.Hit)
wait(2)
shot("parametres")
for _, item in ipairs(body("Settings"):GetDescendants()) do
	if item.Name == "Hit" then
		client.click(item)
		wait(4)
		check("réglage enregistré", client.last == "SetSetting" and client.answer.ok)
		client.click(item)
		wait(4)
	end
end
healthy("paramètres")
App.close()
wait(1)
press(hud.Quick, "Îles")
shot("iles")
press(body("Travel"), "Voyager")
check("voyage", client.last == "Travel" and client.answer.ok, client.answer.message)
press(hud.Quick, "Ma base")
check("retour à la base", client.last == "GoHome" and client.answer.ok, client.answer.message)
healthy("voyage")

-- ===== Bornes de la carte =====
local prompts = 0
for _, prompt in ipairs(game:GetService("Workspace").SkyFusionMap:GetDescendants()) do
	if prompt:IsA("ProximityPrompt") and prompt:GetAttribute("Panel") then
		prompts += 1
		App.close()
		env.signalOf(game:GetService("ProximityPromptService"), "PromptTriggered"):Fire(prompt, player)
		wait(0.5)
		check("borne : " .. prompt:GetFullName(), App.current == prompt:GetAttribute("Panel"))
	end
end
check("bornes trouvées", prompts >= 10, prompts)
healthy("bornes")
App.close()
wait(1)

-- ===== Chaque bouton visible de chaque panneau est relié à une action =====
local buttons = 0
for _, item in ipairs(gui:GetDescendants()) do
	if item:IsA("GuiButton") and item.Name ~= "Sheet" then
		buttons += 1
		check("bouton relié : " .. item:GetFullName(), next(env.signalOf(item, "Activated").handlers) ~= nil)
	end
end
check("écrans physiques créés", client.playerGui:FindFirstChild("Classement_income") ~= nil)
client.running = false
mocks.onClose()
print(string.format("%d boutons, %d vérifications, %d échec(s)", buttons, checks, failures))
return failures
end

local ok, result = xpcall(run, function(err)
	return tostring(err) .. "\n" .. debug.traceback()
end)
if not ok then
	print(result)
	for i = 1, math.min(3, #env.errors) do
		print(env.errors[i])
	end
end
process.exit(if ok and result == 0 then 0 else 1)
