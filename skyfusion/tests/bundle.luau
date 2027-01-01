--[[
	Test de la version à coller (tools/bundle) : les 5 scripts seuls, dans un jeu vide avec le sol gris de Roblox.
	Utilisation : lune run tools/bundle && lune run tests/bundle
	Avec « installer » en plus, les scripts sont créés par UN_SEUL_SCRIPT.txt, qui les télécharge vraiment.
]]
local fs = require("@lune/fs")
local roblox = require("@lune/roblox")
local process = require("@lune/process")
local task = require("@lune/task")
local env = require("./env")
local mocks = require("./mocks")
local client = require("./client_mocks")

-- Fabrique le jeu vide comme le ferait quelqu'un dans Studio.
local PLACE = "build/a-coller/test.rbxl"
local place = roblox.Instance.new("DataModel")
local function add(class, name, parent, file)
	local object = roblox.Instance.new(class)
	object.Name = name
	if file then
		object.Source = fs.readFile("build/a-coller/" .. file .. ".txt")
	end
	object.Parent = parent
	return object
end
add("Part", "Baseplate", place:GetService("Workspace"))
add("SpawnLocation", "SpawnLocation", place:GetService("Workspace"))
local storage, server = place:GetService("ReplicatedStorage"), place:GetService("ServerScriptService")
local secret = place:GetService("ServerStorage")
local starter = add("StarterPlayerScripts", "StarterPlayerScripts", place:GetService("StarterPlayer"))
local installer = process.args[1] == "installer"
if installer then
	roblox.implementMethod("HttpService", "GetAsync", function(self, url)
		assert(self.HttpEnabled, "HttpEnabled est faux")
		local answer = process.exec("curl", { "-sf", "--max-time", "20", url })
		assert(answer.ok, "téléchargement impossible : " .. url)
		return answer.stdout
	end)
	roblox.implementMethod("ChangeHistoryService", "SetWaypoint", function() end)
	local line = fs.readFile("build/a-coller/UN_SEUL_SCRIPT.txt")
	assert(not string.find(line, "\n"), "l'installateur doit tenir sur une ligne")
	add("Folder", "SkyFusionMap", place:GetService("Workspace")) -- ancienne carte : doit disparaître
	add("Script", "MonScript", server).Source = "print('à garder')"
	add("LocalScript", "Ancien", starter, "3_Interface")
	for _ = 1, 2 do -- deux fois : rien ne doit être en double
		require("@lune/luau").load(line, { environment = { game = place, workspace = place:GetService("Workspace"), Instance = roblox.Instance, warn = error, print = print }, injectGlobals = true })()
	end
	assert(#storage:GetChildren() == 2 and #secret:GetChildren() == 1 and #server:GetChildren() == 2 and #starter:GetChildren() == 1, "scripts en double")
	assert(not place:GetService("Workspace"):FindFirstChild("SkyFusionMap"), "ancienne carte gardée")
	assert(server:FindFirstChild("MonScript") and not place:GetService("HttpService").HttpEnabled, "le reste du jeu a changé")
else
	add("ModuleScript", "SkyFusion", storage, "1_SkyFusion")
	add("ModuleScript", "SkyFusionMonde", secret, "4_Monde")
	add("ModuleScript", "SkyFusionPanneaux", storage, "5_Panneaux")
	add("Script", "SkyFusionServeur", server, "2_Serveur")
	add("LocalScript", "SkyFusionInterface", starter, "3_Interface")
end
fs.writeFile(PLACE, roblox.serializePlace(place))
local game = env.load(PLACE)
fs.removeFile(PLACE)
mocks.creatorId = 101
mocks.install(game)
mocks.speed = 60
local warnings, failures, checks = {}, 0, 0
env.onWarn = function(...)
	table.insert(warnings, table.concat({ ... }, " "))
end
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

local Workspace = game:GetService("Workspace")
env.run(game:GetService("ServerScriptService").SkyFusionServeur)
check("carte construite", Workspace:FindFirstChild("SkyFusionMap") ~= nil)
check("sol gris retiré", Workspace:FindFirstChild("Baseplate") == nil and Workspace:FindFirstChild("SpawnLocation") == nil)
check("lumière réglée", game:GetService("Lighting"):FindFirstChildOfClass("Atmosphere") ~= nil)
local player = mocks.join(101)
client.install(game, player)
wait(3)
task.spawn(env.guard(function()
	env.run(game:GetService("StarterPlayer").StarterPlayerScripts.SkyFusionInterface)
end))
wait(8)
local gui = client.playerGui:FindFirstChild("SkyFusionUI")
check("interface créée", gui ~= nil, env.errors[1])
assert(gui, "pas d'interface")
if #env.errors > 0 then
	print(env.errors[1])
end
local hud = gui:FindFirstChild("Hud")
check("écran principal", hud ~= nil and gui:FindFirstChild("Loading") == nil)
client.click(gui.Panel_Rewards.Sheet.Header.Close.Face)
wait(1)
for _, id in ipairs({ "Shop", "Creatures", "Index", "Rebirth", "Decoration", "Rewards", "Missions", "Settings", "Admin" }) do
	local button = (hud.Menu:FindFirstChild(id) or hud.Side[id]).Hit
	client.click(button)
	wait(4)
	local panel = gui:FindFirstChild("Panel_" .. id)
	check("panneau " .. id, panel ~= nil and panel.Visible)
	client.click(button)
	wait(1)
end
for _, call in ipairs({
	{ "OpenBlock", "Common", 1 }, { "Admin", "money", { target = 101, amount = 1e6 } }, { "OpenBlock", "Common", 3 }, { "PlaceBest" },
	{ "Admin", "give", { target = 101, id = "pizzarino", variant = "Golden", level = 1, amount = 1 } }, { "RedeemCode", "SKYFUSION" },
	{ "Admin", "event", { id = "money", minutes = 1 } }, { "Admin", "event", { id = "boss", minutes = 1 } }, { "Admin", "event", { id = "invasion", minutes = 1 } },
	{ "Admin", "codes", { rarity = "OG", page = 1 } }, { "GoHome" },
}) do
	wait(3)
	local answer = mocks.request(player, table.unpack(call))
	check("action " .. call[1], answer.ok, answer.message)
end
wait(5)
check("boss sur la place", Workspace:FindFirstChild("Boss") ~= nil and hud.Boss.Visible)
client.running = false
mocks.onClose()
check("sauvegarde écrite", mocks.stores.SkyFusion_Players_v1.player_101 ~= nil)
check("aucune erreur", #env.errors == 0 and #warnings == 0, env.errors[1] or warnings[1])
print(string.format("%d vérifications, %d échec(s)", checks, failures))
process.exit(if failures == 0 then 0 else 1)
